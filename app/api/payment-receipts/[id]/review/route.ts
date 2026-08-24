import { NextRequest, NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/db";
import { bookings, paymentReceipts, payments, vehicles } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { syncVehicleOperationalStatus } from "@/lib/booking-lifecycle";
import { createNotification, notifyRoles, notifyVehicleOwner } from "@/lib/notifications";

const schema = z.object({ status: z.enum(["approved", "rejected"]), notes: z.string().trim().min(5).max(1000) });

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user || !["admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Authorized payment reviewer access required." }, { status: 403 });
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Choose a decision and provide review notes of at least 5 characters." }, { status: 400 });

  const { id } = await params;
  const db = getDb();
  const [row] = await db.select({ receipt: paymentReceipts, payment: payments, booking: bookings }).from(paymentReceipts).innerJoin(payments, eq(payments.id, paymentReceipts.paymentId)).innerJoin(bookings, eq(bookings.id, payments.bookingId)).where(eq(paymentReceipts.id, id)).limit(1);
  if (!row) return NextResponse.json({ error: "Payment receipt not found." }, { status: 404 });
  if (row.receipt.status !== "submitted") return NextResponse.json({ error: "This receipt has already been reviewed." }, { status: 409 });

  const now = new Date();
  if (input.data.status === "rejected") {
    const [rejected] = await db.update(paymentReceipts).set({ status: "rejected", reviewNotes: input.data.notes, reviewedBy: user.id, reviewedAt: now, updatedAt: now }).where(and(eq(paymentReceipts.id, id), eq(paymentReceipts.status, "submitted"))).returning({ id: paymentReceipts.id });
    if (!rejected) return NextResponse.json({ error: "This receipt changed while it was being reviewed." }, { status: 409 });
    await writeAudit(request, { actorUserId: user.id, action: "payment.receipt_rejected", entityType: "payment_receipt", entityId: id, before: { status: "submitted" }, after: { status: "rejected", notes: input.data.notes } });
    await createNotification({ userId: row.booking.renterId, category: "payment", title: "GCash receipt needs replacement", message: input.data.notes, href: `/dashboard/renter/bookings/${row.booking.id}`, entityType: "payment_receipt", entityId: id, dedupeKey: `payment-receipt:${id}:rejected` });
    return NextResponse.json({ receipt: { id, status: "rejected" } });
  }

  if (row.payment.provider !== "gcash_manual" || row.payment.method !== "gcash_qr" || row.payment.status !== "pending") return NextResponse.json({ error: "The linked GCash payment is not awaiting review." }, { status: 409 });
  if (row.booking.status !== "payment_pending") return NextResponse.json({ error: "The booking is not awaiting payment." }, { status: 409 });
  const [vehicle] = row.booking.vehicleId ? await db.select({ ownerId: vehicles.ownerId, commissionBasisPoints: vehicles.commissionBasisPoints }).from(vehicles).where(eq(vehicles.id, row.booking.vehicleId)).limit(1) : [];
  const ownerId = vehicle?.ownerId || null;
  const earning = vehicle?.ownerId ? Math.round(row.booking.baseAmountCents * (10_000 - vehicle.commissionBasisPoints) / 10_000) : 0;
  const externalReference = `gcash-proof:${id}`;
  const rawEvent = JSON.stringify({ source: "manual_gcash_receipt_review", receiptId: id, transactionReference: row.receipt.transactionReference, paymentDate: row.receipt.paymentDate, reviewedByUserId: user.id, reviewedAt: now.toISOString() });
  let result;
  try {
    result = await db.execute<{ receipt_id: string | null; payment_id: string | null; booking_id: string | null; committed: number }>(sql`
    with approved_receipt as (
      update payment_receipts
      set status = 'approved'::payment_receipt_status, review_notes = ${input.data.notes}, reviewed_by = ${user.id}::uuid, reviewed_at = ${now}, updated_at = ${now}
      where id = ${id}::uuid and status = 'submitted'::payment_receipt_status
      returning id
    ), paid_payment as (
      update payments
      set status = 'paid'::payment_status, provider_payment_id = ${externalReference}, paid_at = ${now}, raw_event = ${rawEvent}::jsonb, failure_code = null, failure_message = null, updated_at = ${now}
      where id = ${row.payment.id}::uuid and provider = 'gcash_manual' and method = 'gcash_qr' and status = 'pending'::payment_status
        and exists (select 1 from approved_receipt)
        and exists (select 1 from bookings where id = ${row.booking.id}::uuid and status = 'payment_pending'::booking_status)
      returning id
    ), confirmed_booking as (
      update bookings
      set status = 'confirmed'::booking_status, updated_at = ${now}
      where id = ${row.booking.id}::uuid and status = 'payment_pending'::booking_status and exists (select 1 from paid_payment)
      returning id
    ), rental_charge as (
      insert into ledger_entries (booking_id, vehicle_id, type, amount_cents, description, external_reference, created_by)
      select ${row.booking.id}::uuid, ${row.booking.vehicleId}::uuid, 'rental_charge'::ledger_entry_type, ${row.payment.amountCents}, ${`Approved GCash receipt for ${row.booking.reference}`}, ${externalReference}, ${user.id}::uuid
      from paid_payment, confirmed_booking
      returning id
    ), cosigner_earning as (
      insert into ledger_entries (booking_id, vehicle_id, user_id, type, amount_cents, description, external_reference, created_by)
      select ${row.booking.id}::uuid, ${row.booking.vehicleId}::uuid, ${ownerId}::uuid, 'cosigner_earning'::ledger_entry_type, ${earning}, ${`Cosigner share for ${row.booking.reference}`}, ${externalReference}, ${user.id}::uuid
      from paid_payment, confirmed_booking where ${ownerId}::uuid is not null
      returning id
    ), agency_commission as (
      insert into ledger_entries (booking_id, vehicle_id, user_id, type, amount_cents, description, external_reference, created_by)
      select ${row.booking.id}::uuid, ${row.booking.vehicleId}::uuid, ${ownerId}::uuid, 'agency_commission'::ledger_entry_type, ${row.booking.baseAmountCents - earning}, ${`Agency commission for ${row.booking.reference}`}, ${externalReference}, ${user.id}::uuid
      from paid_payment, confirmed_booking where ${ownerId}::uuid is not null
      returning id
    )
    select (select id from approved_receipt) as receipt_id,
           (select id from paid_payment) as payment_id,
           (select id from confirmed_booking) as booking_id,
           1 / case when (select id from approved_receipt) is not null and (select id from paid_payment) is not null and (select id from confirmed_booking) is not null
             then 1 else 0 end as committed
  `);
  } catch (error) {
    console.error("Unable to approve the GCash receipt atomically.", error);
    return NextResponse.json({ error: "The receipt, payment, or booking changed while approval was being recorded. Refresh and review the current state." }, { status: 409 });
  }
  if (!result.rows[0]?.receipt_id || !result.rows[0]?.payment_id || !result.rows[0]?.booking_id) return NextResponse.json({ error: "The receipt, payment, or booking changed while approval was being recorded. Refresh and review the current state." }, { status: 409 });

  await syncVehicleOperationalStatus(row.booking.vehicleId);
  await writeAudit(request, { actorUserId: user.id, action: "payment.receipt_approved", entityType: "payment_receipt", entityId: id, before: { status: "submitted" }, after: { status: "approved", paymentId: row.payment.id, bookingId: row.booking.id, transactionReference: row.receipt.transactionReference, amountCents: row.payment.amountCents } });
  await Promise.all([
    createNotification({ userId: row.booking.renterId, category: "payment", title: "GCash payment confirmed", message: `${row.booking.reference} is paid and confirmed after receipt review.`, href: `/dashboard/renter/bookings/${row.booking.id}`, entityType: "payment_receipt", entityId: id, dedupeKey: `payment-receipt:${id}:approved` }),
    notifyRoles(["admin", "super_admin"], { category: "payment", title: "GCash payment approved", message: `${row.booking.reference} was confirmed against receipt reference ${row.receipt.transactionReference}.`, href: `/dashboard/admin/bookings/${row.booking.id}`, entityType: "payment_receipt", entityId: id, dedupeKey: `payment-receipt:${id}:admin-approved` }),
    notifyVehicleOwner(row.booking.vehicleId, { category: "payment", title: "Assigned booking confirmed", message: `${row.booking.reference} is paid and confirmed.`, href: `/dashboard/cosigner/bookings/${row.booking.id}`, entityType: "payment_receipt", entityId: id, dedupeKey: `payment-receipt:${id}:owner-approved` }),
  ]);
  return NextResponse.json({ receipt: { id, status: "approved" }, payment: { id: row.payment.id, status: "paid" }, booking: { id: row.booking.id, status: "confirmed" } });
}

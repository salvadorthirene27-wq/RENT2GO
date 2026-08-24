import { NextRequest, NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/db";
import { bookings, payments, vehicles } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { syncVehicleOperationalStatus } from "@/lib/booking-lifecycle";
import { createNotification, notifyRoles, notifyVehicleOwner } from "@/lib/notifications";

const schema = z.object({
  receiptReference: z.string().trim().min(3).max(120),
  notes: z.string().trim().max(1000).optional(),
});

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user || !["admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Enter a valid official receipt or transaction reference." }, { status: 400 });

  const { id } = await params;
  const db = getDb();
  const [row] = await db.select({ payment: payments, booking: bookings }).from(payments).innerJoin(bookings, eq(bookings.id, payments.bookingId)).where(eq(payments.id, id)).limit(1);
  if (!row) return NextResponse.json({ error: "Payment not found." }, { status: 404 });
  if (row.payment.provider !== "cash" || row.payment.method !== "cash_on_hand") return NextResponse.json({ error: "Only cash-on-hand payments can be confirmed here." }, { status: 409 });
  if (row.payment.status !== "pending") return NextResponse.json({ error: "This cash payment is no longer awaiting confirmation." }, { status: 409 });
  if (row.booking.status !== "payment_pending") return NextResponse.json({ error: "The booking is not awaiting payment." }, { status: 409 });

  const [vehicle] = row.booking.vehicleId
    ? await db.select({ ownerId: vehicles.ownerId, commissionBasisPoints: vehicles.commissionBasisPoints }).from(vehicles).where(eq(vehicles.id, row.booking.vehicleId)).limit(1)
    : [];
  const confirmedAt = new Date();
  const receiptReference = input.data.receiptReference;
  const externalReference = `cash:${row.payment.id}`;

  const rawEvent = JSON.stringify({ source: "manual_cash_confirmation", receiptReference, notes: input.data.notes || null, confirmedByUserId: user.id, confirmedAt: confirmedAt.toISOString() });
  const ownerId = vehicle?.ownerId || null;
  const earning = vehicle?.ownerId ? Math.round(row.booking.baseAmountCents * (10_000 - vehicle.commissionBasisPoints) / 10_000) : 0;
  const result = await db.execute<{ payment_id: string | null; booking_id: string | null }>(sql`
    with claimed_payment as (
      update payments
      set status = 'paid'::payment_status,
          provider_payment_id = ${externalReference},
          paid_at = ${confirmedAt},
          raw_event = ${rawEvent}::jsonb,
          failure_code = null,
          failure_message = null,
          updated_at = ${confirmedAt}
      where id = ${id}::uuid
        and status = 'pending'::payment_status
        and exists (select 1 from bookings where id = ${row.booking.id}::uuid and status = 'payment_pending'::booking_status)
      returning id
    ), confirmed_booking as (
      update bookings
      set status = 'confirmed'::booking_status, updated_at = ${confirmedAt}
      where id = ${row.booking.id}::uuid
        and status = 'payment_pending'::booking_status
        and exists (select 1 from claimed_payment)
      returning id
    ), rental_charge as (
      insert into ledger_entries (booking_id, vehicle_id, type, amount_cents, description, external_reference, created_by)
      select ${row.booking.id}::uuid, ${row.booking.vehicleId}::uuid, 'rental_charge'::ledger_entry_type, ${row.payment.amountCents}, ${`Cash payment for ${row.booking.reference}`}, ${externalReference}, ${user.id}::uuid
      from claimed_payment, confirmed_booking
      returning id
    ), cosigner_earning as (
      insert into ledger_entries (booking_id, vehicle_id, user_id, type, amount_cents, description, external_reference, created_by)
      select ${row.booking.id}::uuid, ${row.booking.vehicleId}::uuid, ${ownerId}::uuid, 'cosigner_earning'::ledger_entry_type, ${earning}, ${`Cosigner share for ${row.booking.reference}`}, ${externalReference}, ${user.id}::uuid
      from claimed_payment, confirmed_booking
      where ${ownerId}::uuid is not null
      returning id
    ), agency_commission as (
      insert into ledger_entries (booking_id, vehicle_id, user_id, type, amount_cents, description, external_reference, created_by)
      select ${row.booking.id}::uuid, ${row.booking.vehicleId}::uuid, ${ownerId}::uuid, 'agency_commission'::ledger_entry_type, ${row.booking.baseAmountCents - earning}, ${`Agency commission for ${row.booking.reference}`}, ${externalReference}, ${user.id}::uuid
      from claimed_payment, confirmed_booking
      where ${ownerId}::uuid is not null
      returning id
    )
    select (select id from claimed_payment) as payment_id, (select id from confirmed_booking) as booking_id
  `);
  if (!result.rows[0]?.payment_id || !result.rows[0]?.booking_id) return NextResponse.json({ error: "The payment or booking changed while it was being confirmed. Refresh and review the current record." }, { status: 409 });

  await syncVehicleOperationalStatus(row.booking.vehicleId);
  await writeAudit(request, { actorUserId: user.id, action: "payment.cash_confirmed", entityType: "payment", entityId: id, after: { bookingId: row.booking.id, amountCents: row.payment.amountCents, receiptReference, status: "paid" } });
  await Promise.all([
    createNotification({ userId: row.booking.renterId, category: "payment", title: "Cash payment confirmed", message: `${row.booking.reference} is paid and confirmed. VSME recorded receipt ${receiptReference}.`, href: `/dashboard/renter/bookings/${row.booking.id}`, entityType: "payment", entityId: id, dedupeKey: `payment:${id}:cash-paid` }),
    notifyRoles(["admin", "super_admin"], { category: "payment", title: "Cash payment recorded", message: `${row.booking.reference} was confirmed against receipt ${receiptReference}.`, href: `/dashboard/admin/bookings/${row.booking.id}`, entityType: "payment", entityId: id, dedupeKey: `payment:${id}:cash-admin-paid` }),
    notifyVehicleOwner(row.booking.vehicleId, { category: "payment", title: "Assigned booking confirmed", message: `${row.booking.reference} is paid and confirmed.`, href: `/dashboard/cosigner/bookings/${row.booking.id}`, entityType: "payment", entityId: id, dedupeKey: `payment:${id}:cash-owner-paid` }),
  ]);
  return NextResponse.json({ payment: { id, status: "paid", method: "cash_on_hand" }, booking: { id: row.booking.id, status: "confirmed" } });
}

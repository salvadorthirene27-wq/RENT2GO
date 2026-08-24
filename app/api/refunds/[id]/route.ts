import { NextRequest, NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/db";
import { bookings, payments, refunds } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";

const inputSchema = z.object({ manualReference: z.string().trim().min(3).max(120) });

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user || !["admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const input = inputSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Record the official refund receipt or transaction reference." }, { status: 400 });
  const { id } = await params; const db = getDb();
  const [row] = await db.select({ refund: refunds, payment: payments, booking: bookings }).from(refunds).innerJoin(payments, eq(payments.id, refunds.paymentId)).innerJoin(bookings, eq(bookings.id, refunds.bookingId)).where(eq(refunds.id, id)).limit(1);
  if (!row) return NextResponse.json({ error: "Refund not found." }, { status: 404 });
  if (!["pending", "failed"].includes(row.refund.status)) return NextResponse.json({ error: "This refund has already been processed." }, { status: 409 });

  const now = new Date();
  const refundReference = `manual-refund:${id}`;
  const rawEvent = JSON.stringify({ source: "manual_refund_confirmation", originalPaymentMethod: row.payment.method || row.payment.provider, receiptReference: input.data.manualReference, processedByUserId: user.id, processedAt: now.toISOString() });
  const result = await db.execute<{ refund_id: string | null; payment_id: string | null }>(sql`
    with claimed_refund as (
      update refunds
      set provider_refund_id = ${refundReference}, status = 'succeeded'::refund_status, raw_event = ${rawEvent}::jsonb, failure_reason = null, processed_at = ${now}, updated_at = ${now}
      where id = ${id}::uuid and status in ('pending'::refund_status, 'failed'::refund_status)
      returning id
    ), updated_payment as (
      update payments
      set refunded_amount_cents = least(amount_cents, refunded_amount_cents + ${row.refund.amountCents}),
          status = case when refunded_amount_cents + ${row.refund.amountCents} >= amount_cents then 'refunded'::payment_status else 'partially_refunded'::payment_status end,
          updated_at = ${now}
      where id = ${row.payment.id}::uuid and exists (select 1 from claimed_refund)
      returning id
    ), refund_ledger as (
      insert into ledger_entries (booking_id, vehicle_id, type, amount_cents, description, external_reference, created_by)
      select ${row.booking.id}::uuid, ${row.booking.vehicleId}::uuid, 'refund'::ledger_entry_type, ${-row.refund.amountCents}, ${`Recorded refund for ${row.booking.reference}`}, ${refundReference}, ${user.id}::uuid
      from claimed_refund, updated_payment
      returning id
    )
    select (select id from claimed_refund) as refund_id, (select id from updated_payment) as payment_id
  `);
  if (!result.rows[0]?.refund_id || !result.rows[0]?.payment_id) return NextResponse.json({ error: "This refund was already handled. Refresh the record." }, { status: 409 });
  await writeAudit(request, { actorUserId: user.id, action: "refund.manual_completed", entityType: "refund", entityId: id, after: { amountCents: row.refund.amountCents, receiptReference: input.data.manualReference, originalPaymentMethod: row.payment.method || row.payment.provider, status: "succeeded" } });
  await createNotification({ userId: row.booking.renterId, category: "payment", title: "Refund confirmed", message: `VSME recorded a refund of PHP ${(row.refund.amountCents / 100).toLocaleString("en-PH")} for ${row.booking.reference}. Reference: ${input.data.manualReference}.`, href: `/dashboard/renter/bookings/${row.booking.id}`, entityType: "refund", entityId: id, dedupeKey: `refund:${id}:manual-succeeded` });
  return NextResponse.json({ refund: { id, status: "succeeded", providerRefundId: refundReference } });
}

import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/db";
import { bookings, cancellationRequests, payments, refunds } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { syncVehicleOperationalStatus } from "@/lib/booking-lifecycle";
import { createNotification } from "@/lib/notifications";

const schema = z.object({ status: z.enum(["approved", "rejected"]), notes: z.string().trim().min(3).max(2000) });

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user || !["admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const input = schema.safeParse(await request.json());
  if (!input.success) return NextResponse.json({ error: input.error.issues[0]?.message || "Record the decision notes." }, { status: 400 });
  const { id } = await params; const db = getDb();
  const [row] = await db.select({ cancellation: cancellationRequests, booking: bookings }).from(cancellationRequests).innerJoin(bookings, eq(bookings.id, cancellationRequests.bookingId)).where(eq(cancellationRequests.id, id)).limit(1);
  if (!row) return NextResponse.json({ error: "Cancellation request not found." }, { status: 404 });
  if (row.cancellation.status !== "requested") return NextResponse.json({ error: "This cancellation request was already decided." }, { status: 409 });
  const now = new Date();
  const [decided] = await db.update(cancellationRequests).set({ status: input.data.status, decisionNotes: input.data.notes, decidedBy: user.id, decidedAt: now, updatedAt: now }).where(and(eq(cancellationRequests.id, id), eq(cancellationRequests.status, "requested"))).returning();
  if (!decided) return NextResponse.json({ error: "The cancellation changed while it was being reviewed." }, { status: 409 });
  let refundId: string | null = null;
  if (input.data.status === "approved") {
    await db.update(bookings).set({ status: "cancelled", cancelledAt: now, cancellationReason: row.cancellation.reason, updatedAt: now }).where(eq(bookings.id, row.booking.id));
    if (row.cancellation.refundableAmountCents > 0) {
      const [payment] = await db.select().from(payments).where(and(eq(payments.bookingId, row.booking.id), eq(payments.status, "paid"))).orderBy(desc(payments.paidAt)).limit(1);
      if (payment?.providerPaymentId) {
        const [refund] = await db.insert(refunds).values({ bookingId: row.booking.id, paymentId: payment.id, cancellationRequestId: id, amountCents: Math.min(row.cancellation.refundableAmountCents, payment.amountCents - payment.refundedAmountCents), reason: row.cancellation.reason, requestedBy: user.id }).returning();
        refundId = refund.id;
      }
    }
    await syncVehicleOperationalStatus(row.booking.vehicleId);
  }
  await writeAudit(request, { actorUserId: user.id, action: `booking.cancellation_${input.data.status}`, entityType: "cancellation_request", entityId: id, before: { status: "requested" }, after: { status: input.data.status, refundId, notes: input.data.notes } });
  await createNotification({ userId: row.booking.renterId, category: input.data.status === "approved" && refundId ? "payment" : "booking", title: `Cancellation ${input.data.status}`, message: input.data.status === "approved" ? `${row.booking.reference} was cancelled.${refundId ? " The approved refund is ready for provider submission." : " No provider refund is due."}` : `The cancellation request for ${row.booking.reference} was not approved: ${input.data.notes}`, href: `/dashboard/renter/bookings/${row.booking.id}`, entityType: "cancellation_request", entityId: id, dedupeKey: `cancellation:${id}:${input.data.status}` });
  return NextResponse.json({ cancellation: { id, status: decided.status, refundId } });
}

\n
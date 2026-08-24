import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/db";
import { bookings, cancellationRequests, payments } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { calculateCancellationRefund, getCancellationPolicy } from "@/lib/cancellation";
import { notifyRoles } from "@/lib/notifications";

const schema = z.object({ reason: z.string().trim().min(10).max(2000) });

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const input = schema.safeParse(await request.json());
  if (!input.success) return NextResponse.json({ error: input.error.issues[0]?.message || "Explain why this booking should be cancelled." }, { status: 400 });
  const { id } = await params; const db = getDb();
  const [booking] = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
  if (!booking) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  const isAdmin = ["admin", "super_admin"].includes(user.role);
  if (!isAdmin && booking.renterId !== user.id) return NextResponse.json({ error: "You can request cancellation only for your own booking." }, { status: 403 });
  if (!inArrayValue(booking.status, ["pending_documents", "pending_approval", "payment_pending", "confirmed", "ready_for_release"])) return NextResponse.json({ error: "This booking can no longer use the standard cancellation process." }, { status: 409 });
  const [open] = await db.select({ id: cancellationRequests.id }).from(cancellationRequests).where(and(eq(cancellationRequests.bookingId, id), eq(cancellationRequests.status, "requested"))).limit(1);
  if (open) return NextResponse.json({ error: "A cancellation request is already awaiting review." }, { status: 409 });
  const paidRows = await db.select({ amountCents: payments.amountCents, refundedAmountCents: payments.refundedAmountCents }).from(payments).where(and(eq(payments.bookingId, id), eq(payments.status, "paid")));
  const paidAmountCents = paidRows.reduce((sum, payment) => sum + payment.amountCents - payment.refundedAmountCents, 0);
  const policy = await getCancellationPolicy();
  const outcome = calculateCancellationRefund({ policy, startDate: booking.startDate, now: new Date(), paidAmountCents, serviceAmountCents: booking.baseAmountCents + booking.deliveryFeeCents - booking.discountCents, securityDepositCents: booking.securityDepositCents, released: Boolean(booking.actualReleasedAt) });
  const policySnapshot = { ...policy, evaluatedAt: new Date().toISOString(), noticeHours: outcome.noticeHours, serviceRefundBasisPoints: outcome.serviceRefundBasisPoints, depositRefundCents: outcome.depositRefundCents };
  try {
    const [created] = await db.insert(cancellationRequests).values({ bookingId: id, requestedBy: user.id, reason: input.data.reason, policySnapshot, refundableAmountCents: outcome.refundableAmountCents }).returning();
    await writeAudit(request, { actorUserId: user.id, action: "booking.cancellation_requested", entityType: "booking", entityId: id, after: { cancellationRequestId: created.id, refundableAmountCents: created.refundableAmountCents, policyVersion: policy.version } });
    await notifyRoles(["admin", "super_admin"], { category: "booking", title: "Cancellation review required", message: `${booking.reference} has a cancellation request with a calculated refund of PHP ${(created.refundableAmountCents / 100).toLocaleString("en-PH")}.`, href: `/dashboard/admin/bookings/${id}`, entityType: "cancellation_request", entityId: created.id, dedupeKey: `cancellation:${created.id}:requested` });
    return NextResponse.json({ cancellation: { id: created.id, refundableAmountCents: created.refundableAmountCents } }, { status: 201 });
  } catch { return NextResponse.json({ error: "A cancellation request is already awaiting review." }, { status: 409 }); }
}

function inArrayValue<T extends string>(value: string, values: readonly T[]): value is T { return values.includes(value as T); }

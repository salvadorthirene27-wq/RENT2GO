import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { agreements, bookings, conditionReports, documents, payments } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { requirementsForBooking } from "@/lib/booking-rules";
import { createNotification, notifyVehicleOwner } from "@/lib/notifications";
import { recordHandoverEvent, syncVehicleOperationalStatus } from "@/lib/booking-lifecycle";

const schema = z.object({ status: z.enum(["pending_approval", "payment_pending", "confirmed", "ready_for_release", "active", "return_review", "completed", "rejected"]), reason: z.string().trim().max(1000).optional() });
const transitions: Record<string, string[]> = { pending_documents: ["pending_approval", "rejected"], pending_approval: ["payment_pending", "rejected"], active: ["return_review"], confirmed: ["ready_for_release"], ready_for_release: ["active"], return_review: ["completed"] };

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user || !["admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const input = schema.safeParse(await request.json());
  if (!input.success) return NextResponse.json({ error: "Invalid booking status." }, { status: 400 });
  const { id } = await params;
  const [current] = await getDb().select().from(bookings).where(eq(bookings.id, id)).limit(1);
  if (!current) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  if (!transitions[current.status]?.includes(input.data.status)) return NextResponse.json({ error: `A ${current.status.replaceAll("_", " ")} booking cannot move directly to ${input.data.status.replaceAll("_", " ")}.` }, { status: 409 });
  if (current.status === "pending_documents" && input.data.status === "pending_approval") {
    const submitted = await getDb().select({ type: documents.type, status: documents.status }).from(documents).where(eq(documents.bookingId, current.id));
    const requirements = requirementsForBooking({ kind: current.kind, rentalTerm: current.rentalTerm as "short_term" | "long_term", selfDrive: current.serviceMode === "self_drive" });
    const missing = requirements.filter((requirement) => submitted.filter((document) => document.type === requirement.type && document.status === "verified").length < requirement.quantity);
    if (missing.length) return NextResponse.json({ error: `Verify required documents first: ${missing.map((item) => item.label).join(", ")}.` }, { status: 409 });
  }
  if (current.status === "pending_approval" && input.data.status === "payment_pending" && current.totalAmountCents <= 0) return NextResponse.json({ error: "Record a positive approved quotation before requesting payment." }, { status: 409 });
  if (current.status === "confirmed" && input.data.status === "ready_for_release") {
    const [[agreement], [payment], [preReport]] = await Promise.all([
      getDb().select({ status: agreements.status }).from(agreements).where(eq(agreements.bookingId, current.id)).limit(1),
      getDb().select({ status: payments.status }).from(payments).where(and(eq(payments.bookingId, current.id), eq(payments.status, "paid"))).limit(1),
      getDb().select({ id: conditionReports.id }).from(conditionReports).where(and(eq(conditionReports.bookingId, current.id), eq(conditionReports.phase, "pre_rental"))).limit(1),
    ]);
    if (agreement?.status !== "signed") return NextResponse.json({ error: "The renter must sign the agreement before release preparation." }, { status: 409 });
    if (!payment) return NextResponse.json({ error: "A verified provider payment is required before release." }, { status: 409 });
    if (!preReport) return NextResponse.json({ error: "Complete the pre-rental inspection before marking the vehicle ready." }, { status: 409 });
    if (current.serviceMode === "with_driver" && !current.driverId) return NextResponse.json({ error: "Assign an available driver before release preparation." }, { status: 409 });
  }
  if (current.status === "ready_for_release" && input.data.status === "active" && current.serviceMode === "with_driver" && !current.driverId) return NextResponse.json({ error: "Assign a driver before releasing this booking." }, { status: 409 });
  if (current.status === "return_review" && input.data.status === "completed") {
    const [postReport] = await getDb().select({ id: conditionReports.id }).from(conditionReports).where(and(eq(conditionReports.bookingId, current.id), eq(conditionReports.phase, "post_rental"))).limit(1);
    if (!postReport) return NextResponse.json({ error: "Complete the post-rental inspection before closing the booking." }, { status: 409 });
  }
  if (input.data.status === "rejected" && !input.data.reason) return NextResponse.json({ error: "A rejection reason is required." }, { status: 400 });
  const now = new Date();
  const [updated] = await getDb().update(bookings).set({ status: input.data.status, approvedBy: input.data.status === "payment_pending" ? user.id : current.approvedBy, approvedAt: input.data.status === "payment_pending" ? now : current.approvedAt, rejectionReason: input.data.status === "rejected" ? input.data.reason : current.rejectionReason, actualReleasedAt: input.data.status === "active" ? now : current.actualReleasedAt, actualReturnedAt: input.data.status === "return_review" ? now : current.actualReturnedAt, completedAt: input.data.status === "completed" ? now : current.completedAt, updatedAt: now }).where(and(eq(bookings.id, id), eq(bookings.status, current.status))).returning();
  if (!updated) return NextResponse.json({ error: "The booking changed while you were reviewing it. Refresh and try again." }, { status: 409 });
  await writeAudit(request, { actorUserId: user.id, action: "booking.status_changed", entityType: "booking", entityId: id, before: { status: current.status }, after: { status: updated.status, reason: input.data.reason } });
  const handoverType: Record<string, string> = { ready_for_release: "release_ready", active: "vehicle_released", return_review: "vehicle_returned", completed: "return_closed" };
  if (handoverType[updated.status]) await recordHandoverEvent({ bookingId: id, eventType: handoverType[updated.status], actorUserId: user.id, occurredAt: now, notes: input.data.reason });
  await syncVehicleOperationalStatus(updated.vehicleId);
  const statusMessage = input.data.reason ? `${current.reference} is now ${updated.status.replaceAll("_", " ")}: ${input.data.reason}` : `${current.reference} is now ${updated.status.replaceAll("_", " ")}.`;
  await Promise.all([
    createNotification({ userId: current.renterId, category: "booking", title: "Booking status updated", message: statusMessage, href: `/dashboard/renter/bookings/${id}`, entityType: "booking", entityId: id, dedupeKey: `booking:${id}:status:${updated.status}` }),
    notifyVehicleOwner(current.vehicleId, { category: "booking", title: "Assigned booking updated", message: statusMessage, href: `/dashboard/cosigner/bookings/${id}`, entityType: "booking", entityId: id, dedupeKey: `booking:${id}:owner-status:${updated.status}` }),
  ]);
  return NextResponse.json({ booking: { id: updated.id, status: updated.status } });
}

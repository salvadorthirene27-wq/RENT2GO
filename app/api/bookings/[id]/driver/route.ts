import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray, ne } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/db";
import { bookings, drivers } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";

const schema = z.object({ driverId: z.uuid().nullable(), notes: z.string().trim().max(1000).optional() });

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user || !["admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const input = schema.safeParse(await request.json());
  if (!input.success) return NextResponse.json({ error: "Choose a valid driver." }, { status: 400 });
  const { id } = await params; const db = getDb();
  const [booking] = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
  if (!booking) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  if (booking.serviceMode !== "with_driver") return NextResponse.json({ error: "Drivers can be assigned only to with-driver bookings." }, { status: 409 });
  if (["active", "return_review", "completed", "cancelled", "rejected"].includes(booking.status)) return NextResponse.json({ error: "Driver assignment is locked at this booking stage." }, { status: 409 });
  if (input.data.driverId) {
    const [driver] = await db.select().from(drivers).where(eq(drivers.id, input.data.driverId)).limit(1);
    if (!driver || driver.status === "inactive") return NextResponse.json({ error: "The selected driver is not available for assignment." }, { status: 409 });
    const [conflict] = await db.select({ reference: bookings.reference, startDate: bookings.startDate, endDate: bookings.endDate }).from(bookings).where(and(eq(bookings.driverId, input.data.driverId), ne(bookings.id, booking.id), inArray(bookings.status, ["pending_approval", "payment_pending", "confirmed", "ready_for_release", "active", "return_review"]), sqlOverlap(booking.startDate, booking.endDate))).limit(1);
    if (conflict) return NextResponse.json({ error: `Driver is already scheduled for ${conflict.reference} (${conflict.startDate} to ${conflict.endDate}).` }, { status: 409 });
  }
  const now = new Date();
  await db.update(bookings).set({ driverId: input.data.driverId, driverAssignedBy: input.data.driverId ? user.id : null, driverAssignedAt: input.data.driverId ? now : null, updatedAt: now }).where(eq(bookings.id, id));
  await writeAudit(request, { actorUserId: user.id, action: input.data.driverId ? "booking.driver_assigned" : "booking.driver_unassigned", entityType: "booking", entityId: id, before: { driverId: booking.driverId }, after: { driverId: input.data.driverId, notes: input.data.notes } });
  return NextResponse.json({ saved: true });
}

function sqlOverlap(startDate: string, endDate: string) {
  return and(lteDate(startDate), gteDate(endDate));
}

import { gte, lte } from "drizzle-orm";
function lteDate(endDate: string) { return lte(bookings.startDate, endDate); }
function gteDate(startDate: string) { return gte(bookings.endDate, startDate); }

\n
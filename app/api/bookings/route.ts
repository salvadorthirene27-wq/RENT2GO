import { NextRequest, NextResponse } from "next/server";
import { and, eq, gte, inArray, lte, or } from "drizzle-orm";

import { getDb } from "@/db";
import { bookings, tourPackages, vehicles } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { rentalDays } from "@/lib/booking-rules";
import { randomToken } from "@/lib/security";
import { bookingRequestSchema, issueMessage } from "@/lib/validation";
import { createNotification, notifyRoles } from "@/lib/notifications";

const blockingStatuses = ["pending_documents", "pending_approval", "payment_pending", "confirmed", "ready_for_release", "active", "return_review"] as const;

export async function GET(request: NextRequest) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    const rows = user.role === "renter"
      ? await getDb().select().from(bookings).where(eq(bookings.renterId, user.id)).orderBy(bookings.createdAt)
      : user.role === "cosigner"
        ? (await getDb().select({ booking: bookings }).from(bookings).innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId)).where(eq(vehicles.ownerId, user.id)).orderBy(bookings.createdAt)).map((row) => row.booking)
        : await getDb().select().from(bookings).orderBy(bookings.createdAt);
    return NextResponse.json({ bookings: rows });
  } catch { return NextResponse.json({ error: "Bookings are temporarily unavailable." }, { status: 503 }); }
}

export async function POST(request: NextRequest) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Log in before sending a booking request." }, { status: 401 });
  try {
    const parsed = bookingRequestSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: issueMessage(parsed.error) }, { status: 400 });
    const input = parsed.data;
    const db = getDb();
    let vehicleId: string | null = null;
    let tourPackageId: string | null = null;
    let baseAmountCents = 0;
    let securityDepositCents = 0;

    if (input.kind === "vehicle") {
      const [vehicle] = await db.select().from(vehicles).where(and(eq(vehicles.slug, input.itemId!), inArray(vehicles.status, ["available", "reserved"]))).limit(1);
      if (!vehicle) return NextResponse.json({ error: "That vehicle is not currently listed as available." }, { status: 404 });
      if (vehicle.passengerCapacity < input.guestCount) return NextResponse.json({ error: "Choose a vehicle with enough passenger capacity." }, { status: 400 });
      const overlap = await db.select({ id: bookings.id }).from(bookings).where(and(
        eq(bookings.vehicleId, vehicle.id),
        inArray(bookings.status, [...blockingStatuses]),
        or(and(lte(bookings.startDate, input.endDate), gte(bookings.endDate, input.startDate))),
      )).limit(1);
      if (overlap.length) return NextResponse.json({ error: "This unit already has a request or confirmed booking within those dates. Choose different dates or another vehicle." }, { status: 409 });
      vehicleId = vehicle.id;
      baseAmountCents = vehicle.dailyRateCents * rentalDays(input.startDate, input.endDate);
      securityDepositCents = vehicle.securityDepositCents;
    } else if (input.kind === "tour") {
      const [tour] = await db.select().from(tourPackages).where(and(eq(tourPackages.slug, input.itemId!), eq(tourPackages.isActive, true))).limit(1);
      if (!tour) return NextResponse.json({ error: "That tour package is not currently available." }, { status: 404 });
      if (input.guestCount < tour.minimumGuests || (tour.maximumGuests && input.guestCount > tour.maximumGuests)) return NextResponse.json({ error: "The guest count is outside this package’s supported range." }, { status: 400 });
      tourPackageId = tour.id;
      baseAmountCents = tour.pricePerPersonCents * input.guestCount;
    }

    const totalAmountCents = baseAmountCents + securityDepositCents;
    const reference = `R2G-${new Date().toISOString().slice(2, 10).replaceAll("-", "")}-${randomToken(4).toUpperCase()}`;
    const [booking] = await db.insert(bookings).values({
      reference, kind: input.kind, renterId: user.id, vehicleId, tourPackageId,
      startDate: input.startDate, endDate: input.endDate, guestCount: input.guestCount,
      serviceMode: input.kind === "tour" ? "with_driver" : input.serviceMode,
      pickupMode: input.pickupMode, pickupAddress: input.pickupAddress || null, returnAddress: input.returnAddress || null,
      rentalTerm: input.rentalTerm, status: "pending_documents", baseAmountCents, securityDepositCents, totalAmountCents,
      specialRequests: input.specialRequests || null,
    }).returning();
    await writeAudit(request, { actorUserId: user.id, action: "booking.requested", entityType: "booking", entityId: booking.id, after: { reference, kind: booking.kind, startDate: booking.startDate, endDate: booking.endDate, totalAmountCents } });
    await Promise.all([
      createNotification({ userId: user.id, category: "booking", title: "Booking request received", message: `${reference} is saved and awaiting requirements review.`, href: `/dashboard/renter/bookings/${booking.id}`, entityType: "booking", entityId: booking.id, dedupeKey: `booking:${booking.id}:requested` }),
      notifyRoles(["admin", "super_admin"], { category: "booking", title: "New booking request", message: `${reference} requires agency review.`, href: `/dashboard/admin/bookings/${booking.id}`, entityType: "booking", entityId: booking.id, dedupeKey: `booking:${booking.id}:admin-requested` }),
    ]);
    return NextResponse.json({ booking: { id: booking.id, reference: booking.reference, status: booking.status, totalAmountCents } }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("bookings_vehicle_no_overlap") || message.includes("conflicting key value")) return NextResponse.json({ error: "That vehicle became unavailable for the selected dates. Choose another schedule." }, { status: 409 });
    return NextResponse.json({ error: message.includes("DATABASE_URL") ? "The database is not configured yet. See System setup." : "The booking request could not be saved." }, { status: 503 });
  }
}

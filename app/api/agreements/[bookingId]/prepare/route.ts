import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { agreements, bookings, tourPackages, users, vehicles } from "@/db/schema";
import { createAgreementPdf, AGREEMENT_VERSION } from "@/lib/agreement";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { sha256 } from "@/lib/security";
import { putPrivateObject } from "@/lib/storage";
import { createNotification } from "@/lib/notifications";

export async function POST(request: NextRequest, { params }: { params: Promise<{ bookingId: string }> }) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { bookingId } = await params; const db = getDb();
  const [row] = await db.select({ booking: bookings, renter: users, vehicleName: vehicles.name, vehicleBrand: vehicles.brand, tourName: tourPackages.name }).from(bookings).innerJoin(users, eq(users.id, bookings.renterId)).leftJoin(vehicles, eq(vehicles.id, bookings.vehicleId)).leftJoin(tourPackages, eq(tourPackages.id, bookings.tourPackageId)).where(and(eq(bookings.id, bookingId), eq(bookings.renterId, user.id))).limit(1);
  if (!row) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  if (!["payment_pending", "confirmed"].includes(row.booking.status)) return NextResponse.json({ error: "VSME must approve the booking before generating the agreement." }, { status: 409 });
  const [existing] = await db.select().from(agreements).where(eq(agreements.bookingId, bookingId)).limit(1);
  if (existing?.status === "signed") return NextResponse.json({ error: "This agreement is already signed." }, { status: 409 });
  try {
    const item = row.vehicleName ? `${row.vehicleBrand} ${row.vehicleName}` : row.tourName || "Custom travel service";
    const bytes = await createAgreementPdf({ reference: row.booking.reference, renterName: row.renter.fullName, renterEmail: row.renter.email, kind: row.booking.kind, startDate: row.booking.startDate, endDate: row.booking.endDate, totalAmountCents: row.booking.totalAmountCents, itemDescription: item, pickup: row.booking.pickupAddress || row.booking.returnAddress || "VSME branch" });
    const key = `agreements/${row.renter.id}/${bookingId}/${AGREEMENT_VERSION}-unsigned.pdf`; const hash = sha256(bytes);
    await putPrivateObject(key, bytes, "application/pdf", { booking: bookingId, version: AGREEMENT_VERSION });
    const [agreement] = await db.insert(agreements).values({ bookingId, templateVersion: AGREEMENT_VERSION, status: "sent", unsignedObjectKey: key, documentSha256: hash }).onConflictDoUpdate({ target: agreements.bookingId, set: { templateVersion: AGREEMENT_VERSION, status: "sent", unsignedObjectKey: key, documentSha256: hash } }).returning();
    await writeAudit(request, { actorUserId: user.id, action: "agreement.prepared", entityType: "agreement", entityId: agreement.id, after: { bookingId, version: AGREEMENT_VERSION, documentSha256: hash } });
    await createNotification({ userId: user.id, category: "agreement", title: "Agreement ready to sign", message: `The agreement for ${row.booking.reference} is ready for review and signature.`, href: `/dashboard/renter/bookings/${bookingId}`, entityType: "agreement", entityId: agreement.id, dedupeKey: `agreement:${agreement.id}:prepared:${AGREEMENT_VERSION}` });
    return NextResponse.json({ agreement: { id: agreement.id, status: agreement.status, version: agreement.templateVersion } });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Agreement preparation failed." }, { status: 503 }); }
}

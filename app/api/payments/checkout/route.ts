import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/db";
import { agreements, bookings, payments } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { notifyRoles } from "@/lib/notifications";

const schema = z.object({ bookingId: z.uuid(), method: z.enum(["gcash_qr", "cash_on_hand"]) });

export async function POST(request: NextRequest) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user || user.role !== "renter") return NextResponse.json({ error: "Renter access required." }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose GCash QR or cash on hand." }, { status: 400 });

  const db = getDb();
  const [booking] = await db.select().from(bookings).where(and(eq(bookings.id, parsed.data.bookingId), eq(bookings.renterId, user.id))).limit(1);
  if (!booking) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  if (booking.status !== "payment_pending") return NextResponse.json({ error: "Payment opens only after VSME approves the booking quotation." }, { status: 409 });
  const [agreement] = await db.select({ status: agreements.status }).from(agreements).where(eq(agreements.bookingId, booking.id)).limit(1);
  if (!agreement || agreement.status !== "signed") return NextResponse.json({ error: "Sign the approved rental agreement before selecting payment." }, { status: 409 });

  const [existing] = await db.select().from(payments).where(and(eq(payments.bookingId, booking.id), eq(payments.status, "pending"))).limit(1);
  if (existing) {
    if (existing.method === parsed.data.method) return NextResponse.json({ payment: { id: existing.id, method: existing.method, status: existing.status }, message: existing.method === "gcash_qr" ? "Upload the GCash receipt for administrator review." : "Cash on hand is awaiting VSME receipt confirmation." });
    return NextResponse.json({ error: `A pending ${existing.method?.replaceAll("_", " ") || existing.provider} payment already exists. Ask VSME to resolve it before changing methods.` }, { status: 409 });
  }

  const isGcash = parsed.data.method === "gcash_qr";
  const [payment] = await db.insert(payments).values({ bookingId: booking.id, provider: isGcash ? "gcash_manual" : "cash", method: parsed.data.method, amountCents: booking.totalAmountCents, status: "pending" }).returning();
  await writeAudit(request, { actorUserId: user.id, action: isGcash ? "payment.gcash_selected" : "payment.cash_selected", entityType: "payment", entityId: payment.id, after: { bookingId: booking.id, amountCents: payment.amountCents, method: payment.method } });
  if (!isGcash) await notifyRoles(["admin", "super_admin"], { category: "payment", title: "Cash payment selected", message: `${booking.reference} will be paid in cash on hand. Confirm only after receiving the full approved amount.`, href: `/dashboard/admin/bookings/${booking.id}`, entityType: "payment", entityId: payment.id, dedupeKey: `payment:${payment.id}:cash-selected` });
  return NextResponse.json({ payment: { id: payment.id, method: payment.method, status: payment.status }, message: isGcash ? "GCash selected. Scan the displayed QR and upload the receipt for review." : "Cash on hand selected. The booking remains awaiting payment until VSME records the receipt." }, { status: 201 });
}

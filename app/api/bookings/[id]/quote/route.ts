import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { bookings } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";

const schema = z.object({ baseAmountCents: z.number().int().min(0).max(100_000_000), deliveryFeeCents: z.number().int().min(0).max(20_000_000), securityDepositCents: z.number().int().min(0).max(50_000_000), discountCents: z.number().int().min(0).max(50_000_000) });
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value); if (!user || !["admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const input = schema.safeParse(await request.json()); if (!input.success) return NextResponse.json({ error: "Quotation amounts are invalid." }, { status: 400 });
  const { id } = await params; const [current] = await getDb().select().from(bookings).where(eq(bookings.id, id)).limit(1); if (!current) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  if (!["pending_documents", "pending_approval"].includes(current.status)) return NextResponse.json({ error: "This quotation can no longer be edited." }, { status: 409 });
  const totalAmountCents = input.data.baseAmountCents + input.data.deliveryFeeCents + input.data.securityDepositCents - input.data.discountCents;
  if (totalAmountCents <= 0) return NextResponse.json({ error: "The final quotation must be greater than zero." }, { status: 400 });
  const [booking] = await getDb().update(bookings).set({ ...input.data, totalAmountCents, updatedAt: new Date() }).where(eq(bookings.id, id)).returning();
  await writeAudit(request, { actorUserId: user.id, action: "booking.quote_updated", entityType: "booking", entityId: id, before: { baseAmountCents: current.baseAmountCents, deliveryFeeCents: current.deliveryFeeCents, securityDepositCents: current.securityDepositCents, discountCents: current.discountCents, totalAmountCents: current.totalAmountCents }, after: { ...input.data, totalAmountCents } });
  await createNotification({ userId: current.renterId, category: "booking", title: "Booking quotation updated", message: `${current.reference} now has a revised quotation of PHP ${(totalAmountCents / 100).toLocaleString("en-PH")}.`, href: `/dashboard/renter/bookings/${id}`, entityType: "booking", entityId: id, dedupeKey: `booking:${id}:quote:${totalAmountCents}` });
  return NextResponse.json({ booking: { id, totalAmountCents: booking.totalAmountCents } });
}

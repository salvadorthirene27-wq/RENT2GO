import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/db";
import { bookings, paymentReceipts, payments } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { createNotification, notifyRoles } from "@/lib/notifications";
import { verifyStoredObject } from "@/lib/storage";

const allowedContentTypes = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const schema = z.object({
  paymentId: z.uuid(),
  objectKey: z.string().min(20).max(1000),
  originalFileName: z.string().trim().min(1).max(240),
  contentType: z.string().max(100),
  transactionReference: z.string().trim().min(4).max(120),
  paymentDate: z.iso.date(),
});

export async function POST(request: NextRequest) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user || user.role !== "renter") return NextResponse.json({ error: "Renter access required." }, { status: 403 });
  const input = schema.safeParse(await request.json().catch(() => null));
  if (!input.success || !allowedContentTypes.has(input.data?.contentType || "")) return NextResponse.json({ error: "Complete the receipt details and use a JPG, PNG, WebP, or PDF file." }, { status: 400 });
  if (input.data.paymentDate > new Date().toISOString().slice(0, 10)) return NextResponse.json({ error: "Payment date cannot be in the future." }, { status: 400 });
  if (!input.data.objectKey.startsWith(`payment-receipt/${user.id}/`)) return NextResponse.json({ error: "The uploaded receipt is outside your private storage path." }, { status: 403 });

  const db = getDb();
  const [row] = await db.select({ payment: payments, booking: bookings }).from(payments).innerJoin(bookings, eq(bookings.id, payments.bookingId)).where(and(eq(payments.id, input.data.paymentId), eq(bookings.renterId, user.id))).limit(1);
  if (!row) return NextResponse.json({ error: "Payment not found." }, { status: 404 });
  if (row.payment.provider !== "gcash_manual" || row.payment.method !== "gcash_qr" || row.payment.status !== "pending") return NextResponse.json({ error: "This payment is not awaiting a GCash receipt." }, { status: 409 });

  try {
    const stored = await verifyStoredObject(input.data.objectKey);
    if (stored.ContentLength && stored.ContentLength > 10 * 1024 * 1024) return NextResponse.json({ error: "The stored receipt exceeds 10 MB." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "The uploaded receipt could not be verified in private storage." }, { status: 503 });
  }

  try {
    const [receipt] = await db.insert(paymentReceipts).values({ paymentId: row.payment.id, uploadedBy: user.id, objectKey: input.data.objectKey, originalFileName: input.data.originalFileName, contentType: input.data.contentType, transactionReference: input.data.transactionReference, paymentDate: input.data.paymentDate }).returning();
    await writeAudit(request, { actorUserId: user.id, action: "payment.receipt_submitted", entityType: "payment_receipt", entityId: receipt.id, after: { bookingId: row.booking.id, paymentId: row.payment.id, transactionReference: receipt.transactionReference, paymentDate: receipt.paymentDate } });
    await Promise.all([
      createNotification({ userId: user.id, category: "payment", title: "GCash receipt submitted", message: `${row.booking.reference} is awaiting VSME payment verification.`, href: `/dashboard/renter/bookings/${row.booking.id}`, entityType: "payment_receipt", entityId: receipt.id, dedupeKey: `payment-receipt:${receipt.id}:submitted` }),
      notifyRoles(["admin", "super_admin"], { category: "payment", title: "GCash receipt ready for review", message: `${row.booking.reference} has a new GCash receipt and transaction reference.`, href: `/dashboard/admin/bookings/${row.booking.id}`, entityType: "payment_receipt", entityId: receipt.id, dedupeKey: `payment-receipt:${receipt.id}:admin-review` }),
    ]);
    return NextResponse.json({ receipt: { id: receipt.id, status: receipt.status, originalFileName: receipt.originalFileName } }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "A GCash receipt is already waiting for review for this payment." }, { status: 409 });
  }
}

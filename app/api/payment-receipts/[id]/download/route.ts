import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";

import { getDb } from "@/db";
import { bookings, paymentReceipts, payments } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { presignPrivateDownload } from "@/lib/storage";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  if (!["renter", "admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Receipt access denied." }, { status: 403 });
  const scope = user.role === "renter" ? and(eq(paymentReceipts.id, id), eq(bookings.renterId, user.id)) : eq(paymentReceipts.id, id);
  const [receipt] = await getDb().select({ objectKey: paymentReceipts.objectKey, originalFileName: paymentReceipts.originalFileName }).from(paymentReceipts).innerJoin(payments, eq(payments.id, paymentReceipts.paymentId)).innerJoin(bookings, eq(bookings.id, payments.bookingId)).where(scope).limit(1);
  if (!receipt) return NextResponse.json({ error: "Receipt not found." }, { status: 404 });
  return NextResponse.redirect(await presignPrivateDownload(receipt.objectKey, receipt.originalFileName));
}

import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { agreements, bookings } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { presignPrivateDownload } from "@/lib/storage";

export async function GET(request: NextRequest, { params }: { params: Promise<{ bookingId: string }> }) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value); if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { bookingId } = await params; const scope = ["admin", "super_admin"].includes(user.role) ? eq(agreements.bookingId, bookingId) : and(eq(agreements.bookingId, bookingId), eq(bookings.renterId, user.id));
  const [row] = await getDb().select({ agreement: agreements, reference: bookings.reference }).from(agreements).innerJoin(bookings, eq(bookings.id, agreements.bookingId)).where(scope).limit(1);
  const key = row?.agreement.signedObjectKey || row?.agreement.unsignedObjectKey; if (!key) return NextResponse.json({ error: "Agreement not found." }, { status: 404 });
  return NextResponse.redirect(await presignPrivateDownload(key, `${row.reference}-${row.agreement.status}.pdf`));
}

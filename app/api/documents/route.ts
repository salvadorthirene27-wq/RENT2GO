import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { bookings, documents } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { verifyStoredObject } from "@/lib/storage";
import { createNotification, notifyRoles } from "@/lib/notifications";

const schema = z.object({ bookingId: z.uuid(), type: z.enum(["drivers_license", "valid_id", "or_cr", "barangay_clearance", "pnp_clearance", "nbi_clearance", "insurance", "other"]), objectKey: z.string().min(10).max(1000), originalFileName: z.string().min(1).max(240), contentType: z.string().max(100) });

export async function GET(request: NextRequest) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const rows = ["admin", "super_admin"].includes(user.role) ? await getDb().select().from(documents).orderBy(desc(documents.createdAt)) : await getDb().select().from(documents).where(eq(documents.userId, user.id)).orderBy(desc(documents.createdAt));
  return NextResponse.json({ documents: rows.map((item) => ({ ...item, objectKey: undefined })) });
}

export async function POST(request: NextRequest) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Document information is incomplete." }, { status: 400 });
  if (!parsed.data.objectKey.startsWith(`document/${user.id}/`)) return NextResponse.json({ error: "The uploaded file does not belong to this account." }, { status: 403 });
  const [booking] = await getDb().select({ id: bookings.id }).from(bookings).where(and(eq(bookings.id, parsed.data.bookingId), eq(bookings.renterId, user.id))).limit(1);
  if (!booking) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  try {
    const head = await verifyStoredObject(parsed.data.objectKey);
    if (head.ContentLength && head.ContentLength > 10 * 1024 * 1024) return NextResponse.json({ error: "The stored file exceeds 10 MB." }, { status: 400 });
    const [document] = await getDb().insert(documents).values({ userId: user.id, bookingId: booking.id, type: parsed.data.type, objectKey: parsed.data.objectKey, originalFileName: parsed.data.originalFileName, contentType: parsed.data.contentType }).returning();
    await writeAudit(request, { actorUserId: user.id, action: "document.uploaded", entityType: "document", entityId: document.id, after: { bookingId: booking.id, type: document.type, contentType: document.contentType } });
    await Promise.all([createNotification({ userId: user.id, category: "document", title: "Requirement uploaded", message: `${document.originalFileName} is queued for VSME review.`, href: "/dashboard/renter/documents", entityType: "document", entityId: document.id, dedupeKey: `document:${document.id}:uploaded` }), notifyRoles(["admin", "super_admin"], { category: "document", title: "Document ready for review", message: `${document.type.replaceAll("_", " ")} was uploaded for a booking.`, href: "/dashboard/admin/documents", entityType: "document", entityId: document.id, dedupeKey: `document:${document.id}:admin-review` })]);
    return NextResponse.json({ document: { id: document.id, type: document.type, status: document.status, originalFileName: document.originalFileName } }, { status: 201 });
  } catch { return NextResponse.json({ error: "The uploaded file could not be verified in private storage." }, { status: 503 }); }
}

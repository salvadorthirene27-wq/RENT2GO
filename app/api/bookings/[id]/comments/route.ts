import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/db";
import { bookingComments, bookings } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";

const schema = z.object({ body: z.string().trim().min(2).max(3000) });

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user || !["admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const input = schema.safeParse(await request.json());
  if (!input.success) return NextResponse.json({ error: input.error.issues[0]?.message || "Enter a booking note." }, { status: 400 });
  const { id } = await params;
  const [booking] = await getDb().select({ id: bookings.id }).from(bookings).where(eq(bookings.id, id)).limit(1);
  if (!booking) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  const [comment] = await getDb().insert(bookingComments).values({ bookingId: id, authorId: user.id, body: input.data.body, isInternal: true }).returning();
  await writeAudit(request, { actorUserId: user.id, action: "booking.internal_note_added", entityType: "booking", entityId: id, after: { commentId: comment.id } });
  return NextResponse.json({ comment: { id: comment.id, createdAt: comment.createdAt } }, { status: 201 });
}

\n
import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { getDb } from "@/db";
import { drivers } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { driverSchema } from "@/lib/validation";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user || !["admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const input = driverSchema.safeParse(await request.json());
  if (!input.success) return NextResponse.json({ error: input.error.issues[0]?.message || "Driver details are invalid." }, { status: 400 });
  const { id } = await params; const db = getDb(); const [before] = await db.select().from(drivers).where(eq(drivers.id, id)).limit(1);
  if (!before) return NextResponse.json({ error: "Driver not found." }, { status: 404 });
  const [driver] = await db.update(drivers).set({ ...input.data, licenseNumber: input.data.licenseNumber || null, notes: input.data.notes || null, updatedAt: new Date() }).where(eq(drivers.id, id)).returning();
  await writeAudit(request, { actorUserId: user.id, action: "driver.updated", entityType: "driver", entityId: id, before: { status: before.status }, after: { status: driver.status } });
  return NextResponse.json({ driver: { id: driver.id, status: driver.status } });
}

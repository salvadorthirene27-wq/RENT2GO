import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { vehicles } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";

const schema = z.object({ status: z.enum(["available", "maintenance", "inactive"]) });
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value); if (!user || !["admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const input = schema.safeParse(await request.json()); if (!input.success) return NextResponse.json({ error: "Invalid vehicle status." }, { status: 400 });
  const { id } = await params; const [current] = await getDb().select().from(vehicles).where(eq(vehicles.id, id)).limit(1); if (!current) return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
  const [vehicle] = await getDb().update(vehicles).set({ status: input.data.status, approvedBy: input.data.status === "available" ? user.id : current.approvedBy, approvedAt: input.data.status === "available" ? new Date() : current.approvedAt, updatedAt: new Date() }).where(eq(vehicles.id, id)).returning();
  await writeAudit(request, { actorUserId: user.id, action: "vehicle.status_changed", entityType: "vehicle", entityId: id, before: { status: current.status }, after: { status: vehicle.status } });
  return NextResponse.json({ vehicle: { id, status: vehicle.status } });
}

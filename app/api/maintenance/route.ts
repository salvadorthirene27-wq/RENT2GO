import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { vehicleMaintenanceRecords, vehicles } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { maintenanceSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user || !["admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const input = maintenanceSchema.safeParse(await request.json());
  if (!input.success) return NextResponse.json({ error: input.error.issues[0]?.message || "Maintenance details are invalid." }, { status: 400 });
  const db = getDb(); const [vehicle] = await db.select({ id: vehicles.id }).from(vehicles).where(eq(vehicles.id, input.data.vehicleId)).limit(1);
  if (!vehicle) return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
  const now = new Date(); const [record] = await db.insert(vehicleMaintenanceRecords).values({ ...input.data, providerName: input.data.providerName || null, notes: input.data.notes || null, completedAt: input.data.status === "completed" ? now : null, createdBy: user.id }).returning();
  if (input.data.status === "in_progress") await db.update(vehicles).set({ status: "maintenance", updatedAt: now }).where(eq(vehicles.id, input.data.vehicleId));
  await writeAudit(request, { actorUserId: user.id, action: "maintenance.created", entityType: "maintenance", entityId: record.id, after: { vehicleId: record.vehicleId, status: record.status, scheduledFor: record.scheduledFor } });
  return NextResponse.json({ record: { id: record.id } }, { status: 201 });
}

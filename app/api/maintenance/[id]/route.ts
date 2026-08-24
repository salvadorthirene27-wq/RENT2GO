import { NextRequest, NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";

import { getDb } from "@/db";
import { vehicleMaintenanceRecords, vehicles } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { syncVehicleOperationalStatus } from "@/lib/booking-lifecycle";
import { maintenanceSchema } from "@/lib/validation";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user || !["admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const input = maintenanceSchema.safeParse(await request.json());
  if (!input.success) return NextResponse.json({ error: input.error.issues[0]?.message || "Maintenance details are invalid." }, { status: 400 });
  const { id } = await params; const db = getDb(); const [before] = await db.select().from(vehicleMaintenanceRecords).where(eq(vehicleMaintenanceRecords.id, id)).limit(1);
  if (!before) return NextResponse.json({ error: "Maintenance record not found." }, { status: 404 });
  if (before.vehicleId !== input.data.vehicleId) return NextResponse.json({ error: "A maintenance record cannot be moved to another vehicle." }, { status: 409 });
  const now = new Date(); const [record] = await db.update(vehicleMaintenanceRecords).set({ ...input.data, providerName: input.data.providerName || null, notes: input.data.notes || null, completedAt: input.data.status === "completed" ? before.completedAt || now : null, updatedAt: now }).where(eq(vehicleMaintenanceRecords.id, id)).returning();
  if (record.status === "in_progress") await db.update(vehicles).set({ status: "maintenance", updatedAt: now }).where(eq(vehicles.id, record.vehicleId));
  if (["completed", "cancelled"].includes(record.status)) {
    const [otherOpen] = await db.select({ id: vehicleMaintenanceRecords.id }).from(vehicleMaintenanceRecords).where(and(eq(vehicleMaintenanceRecords.vehicleId, record.vehicleId), eq(vehicleMaintenanceRecords.status, "in_progress"), ne(vehicleMaintenanceRecords.id, record.id))).limit(1);
    if (!otherOpen) { await db.update(vehicles).set({ status: "available", updatedAt: now }).where(and(eq(vehicles.id, record.vehicleId), eq(vehicles.status, "maintenance"))); await syncVehicleOperationalStatus(record.vehicleId); }
  }
  await writeAudit(request, { actorUserId: user.id, action: "maintenance.updated", entityType: "maintenance", entityId: id, before: { status: before.status }, after: { status: record.status } });
  return NextResponse.json({ record: { id: record.id, status: record.status } });
}

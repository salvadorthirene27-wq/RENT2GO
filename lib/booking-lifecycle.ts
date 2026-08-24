import "server-only";

import { and, eq, inArray, ne } from "drizzle-orm";

import { getDb } from "@/db";
import { bookingHandoverEvents, bookings, vehicles } from "@/db/schema";

const protectedVehicleStatuses = new Set(["maintenance", "inactive", "pending_approval"]);

export async function syncVehicleOperationalStatus(vehicleId: string | null) {
  if (!vehicleId) return null;
  const db = getDb();
  const [vehicle] = await db.select({ status: vehicles.status }).from(vehicles).where(eq(vehicles.id, vehicleId)).limit(1);
  if (!vehicle || protectedVehicleStatuses.has(vehicle.status)) return vehicle?.status || null;
  const active = await db.select({ status: bookings.status }).from(bookings).where(and(eq(bookings.vehicleId, vehicleId), inArray(bookings.status, ["confirmed", "ready_for_release", "active", "return_review"]))).limit(20);
  const nextStatus = active.some((item) => ["active", "return_review"].includes(item.status))
    ? "rented" as const
    : active.length
      ? "reserved" as const
      : "available" as const;
  if (nextStatus !== vehicle.status) await db.update(vehicles).set({ status: nextStatus, updatedAt: new Date() }).where(and(eq(vehicles.id, vehicleId), ne(vehicles.status, nextStatus)));
  return nextStatus;
}

export async function recordHandoverEvent(input: {
  bookingId: string;
  eventType: string;
  actorUserId?: string;
  conditionReportId?: string;
  location?: string;
  mileageKm?: number;
  fuelLevelPercent?: number;
  notes?: string;
  occurredAt?: Date;
}) {
  const [event] = await getDb().insert(bookingHandoverEvents).values({ ...input, actorUserId: input.actorUserId || null, conditionReportId: input.conditionReportId || null, occurredAt: input.occurredAt || new Date() }).returning();
  return event;
}

\n
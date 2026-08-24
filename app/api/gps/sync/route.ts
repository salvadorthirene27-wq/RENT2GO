import { eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";

import { getDb } from "@/db";
import { gpsDevices, gpsGeofenceEvents, gpsPositions } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { fetchDeviceEvents, fetchGeofences, fetchLatestPositions, fetchRoutePositions, type TraccarPosition } from "@/lib/traccar";

function validPosition(position: TraccarPosition) {
  const recordedAt = new Date(position.fixTime || position.deviceTime || "");
  return position.valid !== false
    && Number.isFinite(position.latitude)
    && Number.isFinite(position.longitude)
    && Math.abs(position.latitude) <= 90
    && Math.abs(position.longitude) <= 180
    && !(position.latitude === 0 && position.longitude === 0)
    && !Number.isNaN(recordedAt.getTime())
    && recordedAt.getUTCFullYear() >= 2000;
}

export async function POST(request: NextRequest) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user || !["admin", "super_admin"].includes(user.role)) {
    return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  }

  try {
    const positions = await fetchLatestPositions();
    const db = getDb();
    const devices = await db.select().from(gpsDevices);
    let savedPositions = 0;
    let matchedDevices = 0;
    let geofenceEvents = 0;
    const now = new Date();
    const from = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const geofences = await fetchGeofences().catch(() => []);
    const geofenceNames = new Map(geofences.map((item) => [item.id, item.name]));

    for (const device of devices) {
      const providerDeviceId = Number(device.providerDeviceId);
      const latest = positions.find((item) => String(item.deviceId) === device.providerDeviceId);
      const route = Number.isInteger(providerDeviceId)
        ? await fetchRoutePositions(providerDeviceId, from, now).catch(() => [])
        : [];
      const devicePositions = Array.from(
        new Map([...route, ...(latest ? [latest] : [])].map((position) => [position.id, position])).values(),
      ).filter(validPosition);

      if (devicePositions.length) matchedDevices += 1;

      for (const position of devicePositions) {
        const inserted = await db.insert(gpsPositions).values({
          gpsDeviceId: device.id,
          providerPositionId: String(position.id),
          latitudeE7: Math.round(position.latitude * 10_000_000),
          longitudeE7: Math.round(position.longitude * 10_000_000),
          speedKph: position.speed == null ? null : Math.round(position.speed * 1.852),
          courseDegrees: position.course == null ? null : Math.round(position.course),
          ignition: typeof position.attributes?.ignition === "boolean" ? position.attributes.ignition : null,
          recordedAt: new Date(position.fixTime || position.deviceTime!),
          rawPayload: position as unknown as Record<string, unknown>,
        }).onConflictDoNothing().returning({ id: gpsPositions.id });
        savedPositions += inserted.length;
      }

      if (latest) {
        await db.update(gpsDevices).set({
          lastSyncedAt: now,
          protocol: latest.protocol || device.protocol,
        }).where(eq(gpsDevices.id, device.id));
      }

      if (Number.isInteger(providerDeviceId)) {
        const events = await fetchDeviceEvents(providerDeviceId, from, now).catch(() => []);
        for (const event of events.filter((item) => ["geofenceEnter", "geofenceExit"].includes(item.type))) {
          const relatedPosition = devicePositions.find((item) => item.id === event.positionId);
          const inserted = await db.insert(gpsGeofenceEvents).values({
            gpsDeviceId: device.id,
            providerEventId: String(event.id),
            eventType: event.type,
            geofenceName: event.geofenceId ? geofenceNames.get(event.geofenceId) || `Geofence ${event.geofenceId}` : null,
            latitudeE7: relatedPosition ? Math.round(relatedPosition.latitude * 1e7) : null,
            longitudeE7: relatedPosition ? Math.round(relatedPosition.longitude * 1e7) : null,
            recordedAt: new Date(event.eventTime || now),
            rawPayload: event as unknown as Record<string, unknown>,
          }).onConflictDoNothing().returning({ id: gpsGeofenceEvents.id });
          geofenceEvents += inserted.length;
        }
      }
    }

    await writeAudit(request, {
      actorUserId: user.id,
      action: "gps.positions_synced",
      entityType: "gps",
      after: { providerPositions: positions.length, savedPositions, matchedDevices, geofenceEvents },
    });
    return NextResponse.json({ providerPositions: positions.length, savedPositions, matchedDevices, geofenceEvents });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "GPS synchronization failed." }, { status: 502 });
  }
}

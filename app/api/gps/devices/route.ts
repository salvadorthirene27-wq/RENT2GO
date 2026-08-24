import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { gpsDevices, vehicles } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { fetchDevices } from "@/lib/traccar";
const schema = z.object({ vehicleId: z.uuid(), providerDeviceId: z.string().trim().min(1).max(120), label: z.string().trim().max(120).optional(), commandsEnabled: z.boolean().default(false) });
export async function POST(request: NextRequest) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user || !["admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const input = schema.safeParse(await request.json());
  if (!input.success) return NextResponse.json({ error: "GPS mapping information is invalid." }, { status: 400 });
  if (input.data.commandsEnabled && user.role !== "super_admin") return NextResponse.json({ error: "Only a super administrator can enable device commands." }, { status: 403 });
  const [vehicle] = await getDb().select({ id: vehicles.id }).from(vehicles).where(eq(vehicles.id, input.data.vehicleId)).limit(1);
  if (!vehicle) return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });

  let providerDevice;
  try {
    const providerDevices = await fetchDevices();
    providerDevice = providerDevices.find((device) => String(device.id) === input.data.providerDeviceId);
  } catch {
    return NextResponse.json({ error: "Traccar could not be reached to verify this device." }, { status: 502 });
  }
  if (!providerDevice) return NextResponse.json({ error: "Choose a device that currently exists in Traccar." }, { status: 400 });

  try {
    const [device] = await getDb().insert(gpsDevices).values({
      ...input.data,
      providerDeviceId: String(providerDevice.id),
      label: input.data.label || providerDevice.name,
    }).returning();
    await writeAudit(request, { actorUserId: user.id, action: "gps.device_mapped", entityType: "gps_device", entityId: device.id, after: { vehicleId: device.vehicleId, providerDeviceId: device.providerDeviceId, commandsEnabled: device.commandsEnabled } });
    return NextResponse.json({ device: { id: device.id } }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "That vehicle or Traccar device is already mapped." }, { status: 409 });
  }
}

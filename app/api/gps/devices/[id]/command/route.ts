import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { gpsDevices } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { sendDeviceCommand } from "@/lib/traccar";
const schema = z.object({ confirmation: z.literal("I CONFIRM THE VEHICLE IS SAFELY PARKED") });
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) { const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value); if (!user || user.role !== "super_admin") return NextResponse.json({ error: "Super administrator access required." }, { status: 403 }); const input = schema.safeParse(await request.json()); if (!input.success) return NextResponse.json({ error: "Explicit parked-vehicle confirmation is required." }, { status: 400 }); const commandType = process.env.TRACCAR_ENGINE_DISABLE_COMMAND; if (!commandType) return NextResponse.json({ error: "No client-approved engine disable command is configured." }, { status: 503 }); const { id } = await params; const [device] = await getDb().select().from(gpsDevices).where(eq(gpsDevices.id, id)).limit(1); if (!device?.commandsEnabled) return NextResponse.json({ error: "Remote commands are disabled for this device." }, { status: 409 }); const response = await sendDeviceCommand(Number(device.providerDeviceId), commandType); await writeAudit(request, { actorUserId: user.id, action: "gps.engine_disable_sent", entityType: "gps_device", entityId: device.id, after: { providerDeviceId: device.providerDeviceId, commandType } }); return NextResponse.json({ command: response }); }

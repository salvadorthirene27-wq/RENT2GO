import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { drivers } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { driverSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user || !["admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const input = driverSchema.safeParse(await request.json());
  if (!input.success) return NextResponse.json({ error: input.error.issues[0]?.message || "Driver details are invalid." }, { status: 400 });
  const [driver] = await getDb().insert(drivers).values({ ...input.data, licenseNumber: input.data.licenseNumber || null, notes: input.data.notes || null }).returning();
  await writeAudit(request, { actorUserId: user.id, action: "driver.created", entityType: "driver", entityId: driver.id, after: { fullName: driver.fullName, status: driver.status } });
  return NextResponse.json({ driver: { id: driver.id } }, { status: 201 });
}

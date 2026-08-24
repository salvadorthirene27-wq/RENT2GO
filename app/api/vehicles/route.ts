import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { catalogRateHistory, vehicles } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { randomToken } from "@/lib/security";
import { issueMessage, vehicleCatalogSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value); if (!user || !["cosigner", "admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Cosigner access required." }, { status: 403 });
  const input = vehicleCatalogSchema.safeParse(await request.json()); if (!input.success) return NextResponse.json({ error: issueMessage(input.error) }, { status: 400 });
  const slugBase = `${input.data.year}-${input.data.brand}-${input.data.model}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 145);
  try {
    const [vehicle] = await getDb().insert(vehicles).values({
      ...input.data,
      coverImage: input.data.coverImage || null,
      slug: `${slugBase}-${randomToken(3).toLowerCase()}`,
      plateNumber: input.data.plateNumber.toUpperCase(),
      ownerId: user.role === "cosigner" ? user.id : null,
      ownership: user.role === "cosigner" ? "consigned" : "agency",
      status: user.role === "cosigner" ? "pending_approval" : input.data.status || "available",
      approvedBy: user.role === "cosigner" ? null : user.id,
      approvedAt: user.role === "cosigner" ? null : new Date(),
    }).returning();
    await getDb().insert(catalogRateHistory).values({ entityType: "vehicle", entityId: vehicle.id, rateCents: vehicle.dailyRateCents, depositCents: vehicle.securityDepositCents, commissionBasisPoints: vehicle.commissionBasisPoints, reason: "Initial catalog rate", changedBy: user.id });
    await writeAudit(request, { actorUserId: user.id, action: "vehicle.submitted", entityType: "vehicle", entityId: vehicle.id, after: { ownership: vehicle.ownership, status: vehicle.status, plateNumber: vehicle.plateNumber } });
    return NextResponse.json({ vehicle: { id: vehicle.id, status: vehicle.status } }, { status: 201 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error && error.message.includes("vehicles_plate_unique") ? "A vehicle with that plate number already exists." : "Vehicle submission failed." }, { status: 409 }); }
}

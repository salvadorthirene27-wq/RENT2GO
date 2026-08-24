import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { getDb } from "@/db";
import { catalogRateHistory, vehicles } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { issueMessage, vehicleCatalogSchema } from "@/lib/validation";

const updateSchema = vehicleCatalogSchema.partial().refine((value) => Object.keys(value).length > 0, "Provide at least one vehicle change.");

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user || !["cosigner", "admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Vehicle management access required." }, { status: 403 });
  const body = await request.json() as Record<string, unknown>; const input = updateSchema.safeParse(body);
  if (!input.success) return NextResponse.json({ error: issueMessage(input.error) }, { status: 400 });
  const { id } = await params;
  const [current] = await getDb().select().from(vehicles).where(eq(vehicles.id, id)).limit(1);
  if (!current) return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
  const isAdmin = ["admin", "super_admin"].includes(user.role);
  if (!isAdmin && current.ownerId !== user.id) return NextResponse.json({ error: "You can edit only vehicles registered to your account." }, { status: 403 });
  if (!isAdmin && input.data.status && !["maintenance", "inactive"].includes(input.data.status)) return NextResponse.json({ error: "VSME must approve a vehicle before it becomes available." }, { status: 403 });
  const rateChanged = input.data.dailyRateCents !== undefined && input.data.dailyRateCents !== current.dailyRateCents || input.data.securityDepositCents !== undefined && input.data.securityDepositCents !== current.securityDepositCents || input.data.commissionBasisPoints !== undefined && input.data.commissionBasisPoints !== current.commissionBasisPoints;
  const rateChangeReason = typeof body.rateChangeReason === "string" ? body.rateChangeReason.trim() : "";
  if (rateChanged && rateChangeReason.length < 5) return NextResponse.json({ error: "Record a rate-change reason of at least 5 characters." }, { status: 400 });

  const requestedStatus = input.data.status;
  const listingFieldsChanged = Object.keys(input.data).some((key) => key !== "status");
  const status = isAdmin
    ? requestedStatus || current.status
    : requestedStatus || (listingFieldsChanged ? "pending_approval" : current.status);
  const changes = {
    ...input.data,
    plateNumber: input.data.plateNumber?.toUpperCase(),
    coverImage: input.data.coverImage === "" ? null : input.data.coverImage,
    status,
    approvedBy: isAdmin && status === "available" ? user.id : status === "pending_approval" ? null : current.approvedBy,
    approvedAt: isAdmin && status === "available" ? new Date() : status === "pending_approval" ? null : current.approvedAt,
    updatedAt: new Date(),
  };
  try {
    const [vehicle] = await getDb().update(vehicles).set(changes).where(eq(vehicles.id, id)).returning();
    if (rateChanged) await getDb().insert(catalogRateHistory).values({ entityType: "vehicle", entityId: id, rateCents: vehicle.dailyRateCents, depositCents: vehicle.securityDepositCents, commissionBasisPoints: vehicle.commissionBasisPoints, reason: rateChangeReason, changedBy: user.id });
    await writeAudit(request, { actorUserId: user.id, action: isAdmin ? "vehicle.catalog_updated" : "vehicle.owner_updated", entityType: "vehicle", entityId: id, before: { status: current.status, dailyRateCents: current.dailyRateCents, securityDepositCents: current.securityDepositCents, plateNumber: current.plateNumber }, after: { status: vehicle.status, dailyRateCents: vehicle.dailyRateCents, securityDepositCents: vehicle.securityDepositCents, plateNumber: vehicle.plateNumber } });
    return NextResponse.json({ vehicle: { id: vehicle.id, status: vehicle.status } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error && error.message.includes("vehicles_plate_unique") ? "A vehicle with that plate number already exists." : "Vehicle update failed." }, { status: 409 });
  }
}

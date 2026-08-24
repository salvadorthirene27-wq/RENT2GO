import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { getDb } from "@/db";
import { catalogRateHistory, tourPackages } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { issueMessage, tourCatalogSchema } from "@/lib/validation";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user || !["admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const body = await request.json() as Record<string, unknown>; const input = tourCatalogSchema.partial().safeParse(body);
  if (!input.success) return NextResponse.json({ error: issueMessage(input.error) }, { status: 400 });
  const { id } = await params;
  const [current] = await getDb().select().from(tourPackages).where(eq(tourPackages.id, id)).limit(1);
  if (!current) return NextResponse.json({ error: "Tour package not found." }, { status: 404 });
  const rateChanged = input.data.pricePerPersonCents !== undefined && input.data.pricePerPersonCents !== current.pricePerPersonCents;
  const rateChangeReason = typeof body.rateChangeReason === "string" ? body.rateChangeReason.trim() : "";
  if (rateChanged && rateChangeReason.length < 5) return NextResponse.json({ error: "Record a rate-change reason of at least 5 characters." }, { status: 400 });
  try {
    const [tour] = await getDb().update(tourPackages).set({ ...input.data, coverImage: input.data.coverImage === "" ? null : input.data.coverImage, updatedAt: new Date() }).where(eq(tourPackages.id, id)).returning();
    if (rateChanged) await getDb().insert(catalogRateHistory).values({ entityType: "tour", entityId: id, rateCents: tour.pricePerPersonCents, reason: rateChangeReason, changedBy: user.id });
    await writeAudit(request, { actorUserId: user.id, action: "tour.updated", entityType: "tour_package", entityId: id, before: { pricePerPersonCents: current.pricePerPersonCents, isActive: current.isActive }, after: { pricePerPersonCents: tour.pricePerPersonCents, isActive: tour.isActive } });
    return NextResponse.json({ tour: { id: tour.id, slug: tour.slug, isActive: tour.isActive } });
  } catch {
    return NextResponse.json({ error: "The tour URL slug must be unique." }, { status: 409 });
  }
}

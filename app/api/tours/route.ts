import { NextRequest, NextResponse } from "next/server";

import { getDb } from "@/db";
import { catalogRateHistory, tourPackages } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { issueMessage, tourCatalogSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user || !["admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
  const input = tourCatalogSchema.safeParse(await request.json());
  if (!input.success) return NextResponse.json({ error: issueMessage(input.error) }, { status: 400 });
  try {
    const [tour] = await getDb().insert(tourPackages).values({ ...input.data, coverImage: input.data.coverImage || null }).returning();
    await getDb().insert(catalogRateHistory).values({ entityType: "tour", entityId: tour.id, rateCents: tour.pricePerPersonCents, reason: "Initial catalog rate", changedBy: user.id });
    await writeAudit(request, { actorUserId: user.id, action: "tour.created", entityType: "tour_package", entityId: tour.id, after: { slug: tour.slug, pricePerPersonCents: tour.pricePerPersonCents, isActive: tour.isActive } });
    return NextResponse.json({ tour: { id: tour.id, slug: tour.slug } }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "A tour with that URL slug may already exist." }, { status: 409 });
  }
}

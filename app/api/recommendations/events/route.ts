import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { recommendationEvents } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { FEATURED_TOURS, FEATURED_VEHICLES } from "@/lib/catalog";
import { recommendTours, recommendVehicles } from "@/lib/recommendations";

const schema = z.object({ guests: z.number().int().min(1).max(60), budgetCents: z.number().int().min(100_000).max(100_000_000), tripType: z.enum(["city", "road_trip", "group", "tour"]), durationDays: z.number().int().min(1).max(30) });
export async function POST(request: NextRequest) {
  const parsed = schema.safeParse(await request.json()); if (!parsed.success) return NextResponse.json({ error: "Invalid recommendation inputs." }, { status: 400 });
  const results = parsed.data.tripType === "tour" ? recommendTours(parsed.data, FEATURED_TOURS) : recommendVehicles(parsed.data, FEATURED_VEHICLES);
  let eventId: string | undefined;
  if (isDatabaseConfigured()) {
    const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
    const [created] = await getDb().insert(recommendationEvents).values({ userId: user?.id || null, inputs: parsed.data, results: results.map((result) => ({ catalogId: result.item.id, score: result.score, reasons: result.reasons })) }).returning({ id: recommendationEvents.id }).catch(() => []);
    eventId = created?.id;
  }
  return NextResponse.json({ eventId, results: results.map((result) => ({ id: result.item.id, score: result.score, reasons: result.reasons })) });
}

const selectionSchema = z.object({ eventId: z.uuid(), kind: z.enum(["vehicle", "tour"]), catalogId: z.uuid() });
export async function PATCH(request: NextRequest) {
  const input = selectionSchema.safeParse(await request.json()); if (!input.success || !isDatabaseConfigured()) return NextResponse.json({ error: "Invalid recommendation selection." }, { status: 400 });
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value); const db = getDb();
  const [event] = await db.select().from(recommendationEvents).where(eq(recommendationEvents.id, input.data.eventId)).limit(1); if (!event || (event.userId && event.userId !== user?.id)) return NextResponse.json({ error: "Recommendation session not found." }, { status: 404 });
  const resultIds = event.results.map((item) => String(item.catalogId)); if (!resultIds.includes(input.data.catalogId)) return NextResponse.json({ error: "Selection was not part of this recommendation result." }, { status: 409 });
  await db.update(recommendationEvents).set(input.data.kind === "vehicle" ? { selectedVehicleId: input.data.catalogId } : { selectedTourId: input.data.catalogId }).where(eq(recommendationEvents.id, event.id)); return NextResponse.json({ recorded: true });
}

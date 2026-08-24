import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/db";
import { tourPackages, vehicles } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { verifyStoredObject } from "@/lib/storage";

const schema = z.object({ entityType: z.enum(["vehicle", "tour"]), entityId: z.uuid(), objectKey: z.string().min(10).max(500), useAsCover: z.boolean().default(true) });

export async function POST(request: NextRequest) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const input = schema.safeParse(await request.json());
  if (!input.success) return NextResponse.json({ error: "Catalog image details are invalid." }, { status: 400 });
  if (!input.data.objectKey.startsWith(`${input.data.entityType}/${user.id}/`)) return NextResponse.json({ error: "The uploaded image is outside your authorized storage path." }, { status: 403 });
  const db = getDb();
  if (input.data.entityType === "tour") {
    if (!["admin", "super_admin"].includes(user.role)) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });
    const [tour] = await db.select().from(tourPackages).where(eq(tourPackages.id, input.data.entityId)).limit(1);
    if (!tour) return NextResponse.json({ error: "Tour package not found." }, { status: 404 });
    await verifyStoredObject(input.data.objectKey);
    const imageKeys = Array.from(new Set([...tour.imageKeys, input.data.objectKey])); const publicPath = mediaPath(input.data.objectKey);
    await db.update(tourPackages).set({ imageKeys, coverImage: input.data.useAsCover ? publicPath : tour.coverImage, updatedAt: new Date() }).where(eq(tourPackages.id, tour.id));
  } else {
    const [vehicle] = await db.select().from(vehicles).where(eq(vehicles.id, input.data.entityId)).limit(1);
    if (!vehicle) return NextResponse.json({ error: "Vehicle not found." }, { status: 404 });
    const isAdmin = ["admin", "super_admin"].includes(user.role); if (!isAdmin && vehicle.ownerId !== user.id) return NextResponse.json({ error: "You can upload images only for your own vehicle." }, { status: 403 });
    await verifyStoredObject(input.data.objectKey);
    const imageKeys = Array.from(new Set([...vehicle.imageKeys, input.data.objectKey])); const publicPath = mediaPath(input.data.objectKey);
    await db.update(vehicles).set({ imageKeys, coverImage: input.data.useAsCover ? publicPath : vehicle.coverImage, updatedAt: new Date() }).where(eq(vehicles.id, vehicle.id));
  }
  await writeAudit(request, { actorUserId: user.id, action: "catalog.image_uploaded", entityType: input.data.entityType, entityId: input.data.entityId, after: { objectKey: input.data.objectKey, useAsCover: input.data.useAsCover } });
  return NextResponse.json({ saved: true, publicPath: mediaPath(input.data.objectKey) });
}

function mediaPath(key: string) { return `/api/media/catalog/${key.split("/").map(encodeURIComponent).join("/")}`; }

\n
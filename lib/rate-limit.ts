import "server-only";

import { eq } from "drizzle-orm";

import { getDb } from "@/db";
import { rateLimitBuckets } from "@/db/schema";
import { tokenHash } from "@/lib/security";

export class RateLimitError extends Error {
  constructor(public retryAfterSeconds: number) { super("Too many requests. Try again later."); this.name = "RateLimitError"; }
}

export async function enforceRateLimit(request: Request, action: string, limit: number, windowSeconds: number, subject = "") {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const keyHash = tokenHash(`${action}:${forwarded}:${subject.toLowerCase()}`); const db = getDb(); const now = new Date(); const [bucket] = await db.select().from(rateLimitBuckets).where(eq(rateLimitBuckets.keyHash, keyHash)).limit(1);
  if (!bucket || bucket.expiresAt <= now) { await db.insert(rateLimitBuckets).values({ keyHash, action, hits: 1, expiresAt: new Date(now.getTime() + windowSeconds * 1000), updatedAt: now }).onConflictDoUpdate({ target: rateLimitBuckets.keyHash, set: { action, hits: 1, expiresAt: new Date(now.getTime() + windowSeconds * 1000), updatedAt: now } }); return; }
  if (bucket.hits >= limit) throw new RateLimitError(Math.max(1, Math.ceil((bucket.expiresAt.getTime() - now.getTime()) / 1000)));
  await db.update(rateLimitBuckets).set({ hits: bucket.hits + 1, updatedAt: now }).where(eq(rateLimitBuckets.keyHash, keyHash));
}

import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { and, eq, gt, isNull } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/db";
import { authTokens, sessions, users } from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";
import { enforceRateLimit, RateLimitError } from "@/lib/rate-limit";
import { tokenHash } from "@/lib/security";

const schema = z.object({ token: z.string().min(32).max(300), password: z.string().min(10).max(128) });
export async function POST(request: Request) {
  try {
    await enforceRateLimit(request, "auth.password_reset", 8, 60 * 60);
    const input = schema.safeParse(await request.json()); if (!input.success) return NextResponse.json({ error: "Use a password of at least 10 characters and a valid reset link." }, { status: 400 });
    const [record] = await getDb().select().from(authTokens).where(and(eq(authTokens.tokenHash, tokenHash(input.data.token)), eq(authTokens.purpose, "password_reset"), isNull(authTokens.consumedAt), gt(authTokens.expiresAt, new Date()))).limit(1); if (!record) return NextResponse.json({ error: "This reset link is invalid or expired." }, { status: 400 });
    const now = new Date(); await getDb().update(users).set({ passwordHash: await hash(input.data.password, 12), updatedAt: now }).where(eq(users.id, record.userId)); await getDb().update(authTokens).set({ consumedAt: now }).where(eq(authTokens.id, record.id)); await getDb().delete(sessions).where(eq(sessions.userId, record.userId));
    await writeAudit(request, { actorUserId: record.userId, action: "account.password_reset", entityType: "user", entityId: record.userId }); await createNotification({ userId: record.userId, category: "security", title: "Password changed", message: "Your password was reset and all existing sessions were signed out.", href: "/dashboard/account-security", entityType: "user", entityId: record.userId, dedupeKey: `security:password-reset:${record.id}` });
    return NextResponse.json({ reset: true });
  } catch (error) { if (error instanceof RateLimitError) return NextResponse.json({ error: error.message }, { status: 429, headers: { "Retry-After": String(error.retryAfterSeconds) } }); return NextResponse.json({ error: "The password could not be reset." }, { status: 503 }); }
}

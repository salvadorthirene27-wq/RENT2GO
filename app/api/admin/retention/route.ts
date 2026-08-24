import { NextRequest, NextResponse } from "next/server";
import { lt, sql } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/db";
import { authTokens, rateLimitBuckets, retentionPolicyVersions, sessions, systemSettings } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";

const policySchema = z.object({ documentRetentionDays: z.number().int().min(30).max(3650), auditRetentionDays: z.number().int().min(90).max(3650), clientApproved: z.boolean(), approvalReference: z.string().trim().max(240).optional() }).refine((value) => !value.clientApproved || Boolean(value.approvalReference), { message: "Record the approval reference before activating the policy." });
async function admin(request: NextRequest) { const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value); return user?.role === "super_admin" ? user : null; }

export async function PATCH(request: NextRequest) {
  const user = await admin(request); if (!user) return NextResponse.json({ error: "Super administrator access required." }, { status: 403 }); const input = policySchema.safeParse(await request.json()); if (!input.success) return NextResponse.json({ error: input.error.issues[0]?.message || "Invalid retention policy." }, { status: 400 });
  const db = getDb(); let version: number | undefined;
  await db.transaction(async (transaction) => {
    await transaction.execute(sql`select pg_advisory_xact_lock(821026)`);
    await transaction.insert(systemSettings).values({ key: "privacy_retention", value: input.data, description: "Client-approved retention controls for private documents and audit evidence.", updatedBy: user.id }).onConflictDoUpdate({ target: systemSettings.key, set: { value: input.data, updatedBy: user.id, updatedAt: new Date() } });
    if (input.data.clientApproved) { const [latest] = await transaction.select({ value: sql<number>`coalesce(max(${retentionPolicyVersions.version}), 0)::int` }).from(retentionPolicyVersions); version = latest.value + 1; await transaction.insert(retentionPolicyVersions).values({ version, policy: input.data, approvalReference: input.data.approvalReference!, createdBy: user.id }); }
  });
  await writeAudit(request, { actorUserId: user.id, action: "retention.policy_updated", entityType: "system_setting", entityId: "privacy_retention", after: { ...input.data, version } }); return NextResponse.json({ saved: true, version });
}

export async function POST(request: NextRequest) { const user = await admin(request); if (!user) return NextResponse.json({ error: "Super administrator access required." }, { status: 403 }); const input = z.object({ confirm: z.literal("CLEAN_EXPIRED_SECURITY_RECORDS") }).safeParse(await request.json()); if (!input.success) return NextResponse.json({ error: "Cleanup confirmation is required." }, { status: 400 }); const now = new Date(); const db = getDb(); const removedSessions = await db.delete(sessions).where(lt(sessions.expiresAt, now)).returning({ id: sessions.id }); const removedTokens = await db.delete(authTokens).where(lt(authTokens.expiresAt, now)).returning({ id: authTokens.id }); const removedBuckets = await db.delete(rateLimitBuckets).where(lt(rateLimitBuckets.expiresAt, now)).returning({ key: rateLimitBuckets.keyHash }); await writeAudit(request, { actorUserId: user.id, action: "retention.security_cleanup", entityType: "system", after: { sessions: removedSessions.length, tokens: removedTokens.length, rateLimits: removedBuckets.length } }); return NextResponse.json({ removed: { sessions: removedSessions.length, tokens: removedTokens.length, rateLimits: removedBuckets.length } }); }

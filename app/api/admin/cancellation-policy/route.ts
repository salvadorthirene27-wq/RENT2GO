import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { getDb } from "@/db";
import { systemSettings } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";

const schema = z.object({ version: z.string().trim().min(3).max(40), fullRefundNoticeHours: z.number().int().min(1).max(2160), partialRefundNoticeHours: z.number().int().min(0).max(2160), partialRefundBasisPoints: z.number().int().min(0).max(10000), lateRefundBasisPoints: z.number().int().min(0).max(10000), refundSecurityDepositBeforeRelease: z.boolean(), approvalReference: z.string().trim().min(3).max(240) }).refine((value) => value.fullRefundNoticeHours > value.partialRefundNoticeHours, "Full-refund notice must be longer than partial-refund notice.");
export async function PATCH(request: NextRequest) { const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value); if (user?.role !== "super_admin") return NextResponse.json({ error: "Super administrator approval is required." }, { status: 403 }); const input = schema.safeParse(await request.json()); if (!input.success) return NextResponse.json({ error: input.error.issues[0]?.message || "Invalid cancellation policy." }, { status: 400 }); const before = await getDb().select().from(systemSettings).where((await import("drizzle-orm")).eq(systemSettings.key, "cancellation_policy")).limit(1); await getDb().insert(systemSettings).values({ key: "cancellation_policy", value: input.data, description: "Approved cancellation and refund calculation policy.", updatedBy: user.id }).onConflictDoUpdate({ target: systemSettings.key, set: { value: input.data, updatedBy: user.id, updatedAt: new Date() } }); await writeAudit(request, { actorUserId: user.id, action: "cancellation.policy_updated", entityType: "system_setting", entityId: "cancellation_policy", before: before[0]?.value, after: input.data }); return NextResponse.json({ saved: true }); }

\n
import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";

import { getDb } from "@/db";
import { privacyRequests } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { notifyRoles } from "@/lib/notifications";
import { enforceRateLimit, RateLimitError } from "@/lib/rate-limit";

const schema = z.object({ requestType: z.enum(["access", "correction", "deletion"]), details: z.string().trim().min(5).max(2000) });
export async function POST(request: NextRequest) { const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value); if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 }); try { await enforceRateLimit(request, "privacy.request", 5, 86400, user.id); const input = schema.safeParse(await request.json()); if (!input.success) return NextResponse.json({ error: "Privacy request details are invalid." }, { status: 400 }); const db = getDb(); const [open] = await db.select().from(privacyRequests).where(and(eq(privacyRequests.userId, user.id), eq(privacyRequests.requestType, input.data.requestType), inArray(privacyRequests.status, ["submitted", "verified", "in_review", "approved"]))).limit(1); if (open) return NextResponse.json({ error: "An open request of this type already exists." }, { status: 409 }); const [created] = await db.insert(privacyRequests).values({ userId: user.id, ...input.data }).returning(); await writeAudit(request, { actorUserId: user.id, action: "privacy.request_submitted", entityType: "privacy_request", entityId: created.id, after: { requestType: created.requestType } }); await notifyRoles(["super_admin"], { category: "security", title: "Privacy request received", message: `${user.fullName} submitted a ${created.requestType} request.`, href: "/dashboard/super-admin/privacy", entityType: "privacy_request", entityId: created.id, dedupeKey: `privacy:${created.id}:submitted` }); return NextResponse.json({ request: { id: created.id, status: created.status } }, { status: 201 }); } catch (error) { if (error instanceof RateLimitError) return NextResponse.json({ error: error.message }, { status: 429 }); return NextResponse.json({ error: "Privacy request could not be created." }, { status: 503 }); } }

\n
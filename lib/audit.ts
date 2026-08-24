import "server-only";

import { getDb, isDatabaseConfigured } from "@/db";
import { auditLogs } from "@/db/schema";
import { privacyHash } from "@/lib/security";

export async function writeAudit(request: Request, entry: { actorUserId?: string; action: string; entityType: string; entityId?: string; before?: Record<string, unknown>; after?: Record<string, unknown> }) {
  if (!isDatabaseConfigured()) return;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  await getDb().insert(auditLogs).values({ ...entry, actorUserId: entry.actorUserId || null, entityId: entry.entityId || null, before: entry.before, after: entry.after, ipHash: privacyHash(ip), userAgent: request.headers.get("user-agent")?.slice(0, 1000) });
}

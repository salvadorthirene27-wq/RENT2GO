import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq, gte, ilike, lte, or } from "drizzle-orm";

import { getDb } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";

function csv(value: unknown) { const text = typeof value === "object" && value ? JSON.stringify(value) : String(value ?? ""); return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text; }
export async function GET(request: NextRequest) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value); if (user?.role !== "super_admin") return NextResponse.json({ error: "Super administrator access required." }, { status: 403 }); const search = request.nextUrl.searchParams;
  const conditions = [search.get("q") ? or(ilike(auditLogs.action, `%${search.get("q")}%`), ilike(auditLogs.entityType, `%${search.get("q")}%`), ilike(auditLogs.entityId, `%${search.get("q")}%`)) : undefined, search.get("action") ? eq(auditLogs.action, search.get("action")!) : undefined, search.get("from") ? gte(auditLogs.createdAt, new Date(`${search.get("from")}T00:00:00+08:00`)) : undefined, search.get("to") ? lte(auditLogs.createdAt, new Date(`${search.get("to")}T23:59:59+08:00`)) : undefined].filter(Boolean);
  const rows = await getDb().select({ audit: auditLogs, actor: users.fullName, actorEmail: users.email }).from(auditLogs).leftJoin(users, eq(users.id, auditLogs.actorUserId)).where(conditions.length ? and(...conditions) : undefined).orderBy(asc(auditLogs.createdAt)).limit(10000);
  const lines = [["Timestamp", "Action", "Entity type", "Entity ID", "Actor", "Actor email", "Before", "After", "IP hash", "User agent"].join(","), ...rows.map(({ audit, actor, actorEmail }) => [audit.createdAt.toISOString(), audit.action, audit.entityType, audit.entityId, actor || "System", actorEmail, audit.before, audit.after, audit.ipHash, audit.userAgent].map(csv).join(","))]; return new NextResponse(lines.join("\r\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="rent2go-audit-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "private, no-store" } });
}

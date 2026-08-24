import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";

import { getDb } from "@/db";
import { sessions } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { tokenHash } from "@/lib/security";

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const rawToken = request.cookies.get(SESSION_COOKIE)?.value; const user = await getUserForToken(rawToken); if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 }); const { id } = await params;
  const [session] = await getDb().select().from(sessions).where(and(eq(sessions.id, id), eq(sessions.userId, user.id))).limit(1); if (!session) return NextResponse.json({ error: "Session not found." }, { status: 404 });
  await getDb().delete(sessions).where(eq(sessions.id, id)); await writeAudit(request, { actorUserId: user.id, action: "account.session_revoked", entityType: "session", entityId: id });
  const response = NextResponse.json({ revoked: true, current: session.tokenHash === tokenHash(rawToken || "") }); if (session.tokenHash === tokenHash(rawToken || "")) response.cookies.delete(SESSION_COOKIE); return response;
}

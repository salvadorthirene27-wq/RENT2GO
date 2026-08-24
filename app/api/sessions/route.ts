import { NextRequest, NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";

import { getDb } from "@/db";
import { sessions } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { tokenHash } from "@/lib/security";

export async function DELETE(request: NextRequest) { const rawToken = request.cookies.get(SESSION_COOKIE)?.value; const user = await getUserForToken(rawToken); if (!user || !rawToken) return NextResponse.json({ error: "Authentication required." }, { status: 401 }); await getDb().delete(sessions).where(and(eq(sessions.userId, user.id), ne(sessions.tokenHash, tokenHash(rawToken)))); return NextResponse.json({ revoked: true }); }

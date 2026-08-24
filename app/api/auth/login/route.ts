import { compare } from "bcryptjs";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { getDb } from "@/db";
import { users } from "@/db/schema";
import { createSession, dashboardForRole, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { issueMessage, loginSchema } from "@/lib/validation";
import { enforceRateLimit, RateLimitError } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const parsed = loginSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: issueMessage(parsed.error) }, { status: 400 });
    await enforceRateLimit(request, "auth.login", 10, 15 * 60, parsed.data.email);
    const [user] = await getDb().select().from(users).where(eq(users.email, parsed.data.email)).limit(1);
    if (!user || !(await compare(parsed.data.password, user.passwordHash))) return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    if (user.status === "suspended" || user.status === "archived") return NextResponse.json({ error: "This account is not currently available. Contact VSME support." }, { status: 403 });
    const session = await createSession(user.id, request);
    await getDb().update(users).set({ lastLoginAt: new Date(), updatedAt: new Date() }).where(eq(users.id, user.id));
    await writeAudit(request, { actorUserId: user.id, action: "account.login", entityType: "user", entityId: user.id });
    const response = NextResponse.json({ redirectTo: dashboardForRole(user.role) });
    response.cookies.set(SESSION_COOKIE, session.token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", expires: session.expiresAt });
    return response;
  } catch (error) {
    if (error instanceof RateLimitError) return NextResponse.json({ error: error.message }, { status: 429, headers: { "Retry-After": String(error.retryAfterSeconds) } });
    return NextResponse.json({ error: error instanceof Error && error.message.includes("DATABASE_URL") ? "The database is not configured yet." : "Sign in is temporarily unavailable." }, { status: 503 });
  }
}

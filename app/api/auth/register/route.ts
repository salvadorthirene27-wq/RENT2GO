import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { getDb } from "@/db";
import { users } from "@/db/schema";
import { authTokens } from "@/db/schema";
import { createSession, SESSION_COOKIE } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { issueMessage, registerSchema } from "@/lib/validation";
import { randomToken, tokenHash } from "@/lib/security";
import { escapeHtml, sendEmail } from "@/lib/email";
import { enforceRateLimit, RateLimitError } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const parsed = registerSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: issueMessage(parsed.error) }, { status: 400 });
    await enforceRateLimit(request, "auth.register", 5, 60 * 60, parsed.data.email);
    const db = getDb();
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, parsed.data.email)).limit(1);
    if (existing.length) return NextResponse.json({ error: "An account already uses this email." }, { status: 409 });
    const [user] = await db.insert(users).values({
      email: parsed.data.email,
      passwordHash: await hash(parsed.data.password, 12),
      fullName: parsed.data.fullName,
      phone: parsed.data.phone,
      role: parsed.data.accountType,
      status: parsed.data.accountType === "renter" ? "active" : "pending",
      privacyConsentAt: new Date(),
    }).returning();
    const session = await createSession(user.id, request);
    const verificationToken = randomToken();
    await db.insert(authTokens).values({ userId: user.id, purpose: "verify_email", tokenHash: tokenHash(verificationToken), expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) });
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
    await sendEmail({ to: user.email, subject: "Verify your Rent2Go email", html: `<p>Hello ${escapeHtml(user.fullName)},</p><p>Verify your Rent2Go email address to protect booking communications.</p><p><a href="${appUrl}/verify-email?token=${encodeURIComponent(verificationToken)}">Verify email</a></p><p>This link expires in 24 hours.</p>` }).catch(() => undefined);
    await writeAudit(request, { actorUserId: user.id, action: "account.registered", entityType: "user", entityId: user.id, after: { role: user.role, status: user.status } });
    const response = NextResponse.json({ user: { id: user.id, fullName: user.fullName, role: user.role } }, { status: 201 });
    response.cookies.set(SESSION_COOKIE, session.token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", expires: session.expiresAt });
    return response;
  } catch (error) {
    if (error instanceof RateLimitError) return NextResponse.json({ error: error.message }, { status: 429, headers: { "Retry-After": String(error.retryAfterSeconds) } });
    const detail = error instanceof Error ? error.message : "Registration failed.";
    return NextResponse.json({ error: detail.includes("DATABASE_URL") ? "The database is not configured. Open System setup for the required environment values." : "Registration could not be completed." }, { status: 503 });
  }
}

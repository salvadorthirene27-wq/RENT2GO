import { NextRequest, NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";

import { getDb } from "@/db";
import { authTokens } from "@/db/schema";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";
import { escapeHtml, sendEmail } from "@/lib/email";
import { enforceRateLimit, RateLimitError } from "@/lib/rate-limit";
import { randomToken, tokenHash } from "@/lib/security";

export async function POST(request: NextRequest) {
  const user = await getUserForToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (user.emailVerifiedAt) return NextResponse.json({ message: "This email is already verified." });
  try {
    await enforceRateLimit(request, "auth.verification_resend", 3, 60 * 60, user.email);
    const db = getDb();
    await db.update(authTokens).set({ consumedAt: new Date() }).where(and(eq(authTokens.userId, user.id), eq(authTokens.purpose, "verify_email"), isNull(authTokens.consumedAt)));
    const token = randomToken(32);
    await db.insert(authTokens).values({ userId: user.id, purpose: "verify_email", tokenHash: tokenHash(token), expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) });
    const verificationUrl = `${process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin}/verify-email?token=${encodeURIComponent(token)}`;
    const result = await sendEmail({ to: user.email, userId: user.id, category: "security", subject: "Verify your Rent2Go email", html: `<p>Hello ${escapeHtml(user.fullName)},</p><p><a href="${escapeHtml(verificationUrl)}">Verify your Rent2Go email</a>. This link expires in 24 hours.</p>` });
    return NextResponse.json({ message: result.sent ? "A new verification email was sent." : "Email delivery is not configured.", developmentVerificationUrl: !result.sent && process.env.NODE_ENV !== "production" ? verificationUrl : undefined });
  } catch (error) {
    if (error instanceof RateLimitError) return NextResponse.json({ error: error.message }, { status: 429, headers: { "Retry-After": String(error.retryAfterSeconds) } });
    return NextResponse.json({ error: "Verification email could not be sent." }, { status: 503 });
  }
}

\n
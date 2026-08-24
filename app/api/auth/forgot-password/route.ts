import { NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";

import { getDb } from "@/db";
import { authTokens, users } from "@/db/schema";
import { sendEmail, escapeHtml } from "@/lib/email";
import { enforceRateLimit, RateLimitError } from "@/lib/rate-limit";
import { randomToken, tokenHash } from "@/lib/security";
import { emailSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json() as { email?: unknown }; const email = emailSchema.safeParse(body.email); if (!email.success) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    await enforceRateLimit(request, "auth.password_request", 5, 60 * 60, email.data);
    const [user] = await getDb().select().from(users).where(eq(users.email, email.data)).limit(1); let developmentResetUrl: string | undefined;
    if (user && !["suspended", "archived"].includes(user.status)) {
      await getDb().update(authTokens).set({ consumedAt: new Date() }).where(and(eq(authTokens.userId, user.id), eq(authTokens.purpose, "password_reset"), isNull(authTokens.consumedAt)));
      const token = randomToken(32); await getDb().insert(authTokens).values({ userId: user.id, purpose: "password_reset", tokenHash: tokenHash(token), expiresAt: new Date(Date.now() + 30 * 60 * 1000) });
      const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin}/reset-password?token=${encodeURIComponent(token)}`;
      const emailResult = await sendEmail({ to: user.email, subject: "Reset your Rent2Go password", html: `<p>Hello ${escapeHtml(user.fullName)},</p><p>Use this link within 30 minutes to reset your Rent2Go password:</p><p><a href="${escapeHtml(resetUrl)}">Reset password</a></p><p>If you did not request this, ignore this email.</p>` });
      if (!emailResult.sent && process.env.NODE_ENV !== "production") developmentResetUrl = resetUrl;
    }
    return NextResponse.json({ message: "If the account exists, password-reset instructions are now available.", developmentResetUrl });
  } catch (error) { if (error instanceof RateLimitError) return NextResponse.json({ error: error.message }, { status: 429, headers: { "Retry-After": String(error.retryAfterSeconds) } }); return NextResponse.json({ error: "Password recovery is temporarily unavailable." }, { status: 503 }); }
}

import Link from "next/link";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { authTokens, users } from "@/db/schema";
import { tokenHash } from "@/lib/security";

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams; let verified = false;
  if (token) {
    try { const db = getDb(); const [record] = await db.select().from(authTokens).where(and(eq(authTokens.tokenHash, tokenHash(token)), eq(authTokens.purpose, "verify_email"), gt(authTokens.expiresAt, new Date()), isNull(authTokens.consumedAt))).limit(1); if (record) { const now = new Date(); await db.update(users).set({ emailVerifiedAt: now, updatedAt: now }).where(eq(users.id, record.userId)); await db.update(authTokens).set({ consumedAt: now }).where(eq(authTokens.id, record.id)); verified = true; } } catch { verified = false; }
  }
  return <section className="section"><div className="shell booking-success panel"><p className="eyebrow">Email verification</p><h1>{verified ? "Email verified" : "Link unavailable"}</h1><p>{verified ? "Your Rent2Go contact email is now verified." : "This verification link is missing, expired, already used, or the database is unavailable."}</p><Link className="button button--primary" href={verified ? "/dashboard" : "/login"}>{verified ? "Open workspace" : "Return to login"}</Link></div></section>;
}

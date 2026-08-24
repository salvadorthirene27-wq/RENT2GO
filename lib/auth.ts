import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt } from "drizzle-orm";

import { getDb } from "@/db";
import { sessions, users, type User } from "@/db/schema";
import { randomToken, tokenHash } from "@/lib/security";

export const SESSION_COOKIE = "rent2go_session";
export const SESSION_DAYS = 14;
export type Role = User["role"];

export async function createSession(userId: string, request: Request) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const { privacyHash } = await import("@/lib/security");
  await getDb().insert(sessions).values({
    userId,
    tokenHash: tokenHash(token),
    expiresAt,
    ipHash: privacyHash(forwarded),
    userAgent: request.headers.get("user-agent")?.slice(0, 1000),
  });
  return { token, expiresAt };
}

export async function deleteSession(token: string | undefined) {
  if (!token) return;
  await getDb().delete(sessions).where(eq(sessions.tokenHash, tokenHash(token)));
}

export async function getUserForToken(token: string | undefined): Promise<User | null> {
  if (!token) return null;
  try {
    const rows = await getDb()
      .select({ user: users })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.tokenHash, tokenHash(token)), gt(sessions.expiresAt, new Date())))
      .limit(1);
    const user = rows[0]?.user;
    if (!user || user.status === "suspended" || user.status === "archived") return null;
    return user;
  } catch { return null; }
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  return getUserForToken(cookieStore.get(SESSION_COOKIE)?.value);
}

export async function requireUser(allowedRoles?: Role[]) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");
  if (allowedRoles && !allowedRoles.includes(user.role)) redirect("/dashboard");
  return user;
}

export function dashboardForRole(role: Role) {
  if (role === "super_admin") return "/dashboard/super-admin";
  if (role === "admin") return "/dashboard/admin";
  if (role === "cosigner") return "/dashboard/cosigner";
  return "/dashboard/renter";
}

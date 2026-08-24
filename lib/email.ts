import "server-only";

import { eq } from "drizzle-orm";

import { getDb, isDatabaseConfigured } from "@/db";
import { emailDeliveries, notificationPreferences } from "@/db/schema";

export function isEmailConfigured() { return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM); }

export async function sendEmail(input: { to: string; subject: string; html: string; userId?: string; category?: "booking" | "document" | "payment" | "agreement" | "withdrawal" | "security" }) {
  const category = input.category || "security";
  if (input.userId && category !== "security" && isDatabaseConfigured()) {
    const [preference] = await getDb().select().from(notificationPreferences).where(eq(notificationPreferences.userId, input.userId)).limit(1);
    if (preference && (!preference.emailEnabled || !preference.emailCategories.includes(category))) return { sent: false, reason: "preference_disabled" as const };
  }
  if (!isEmailConfigured()) return { sent: false, reason: "not_configured" as const };
  const db = isDatabaseConfigured() ? getDb() : null;
  const [delivery] = db ? await db.insert(emailDeliveries).values({ userId: input.userId || null, recipient: input.to, category, subject: input.subject, status: "queued" }).returning() : [null];
  try {
    const response = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [input.to], subject: input.subject, html: input.html }) });
    const result = await response.json() as { id?: string; message?: string; name?: string };
    if (!response.ok || !result.id) throw new Error(result.message || result.name || `Email provider returned ${response.status}.`);
    if (db && delivery) await db.update(emailDeliveries).set({ providerMessageId: result.id, status: "sent", sentAt: new Date(), updatedAt: new Date() }).where(eq(emailDeliveries.id, delivery.id));
    return { sent: true, response: result as Record<string, unknown> };
  } catch (error) {
    if (db && delivery) await db.update(emailDeliveries).set({ status: "failed", failureReason: error instanceof Error ? error.message : "Email delivery failed.", failedAt: new Date(), updatedAt: new Date() }).where(eq(emailDeliveries.id, delivery.id));
    throw error;
  }
}

export function escapeHtml(value: string) { return value.replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#039;", '"': "&quot;" })[character]!); }

\n
import "server-only";

import { eq, inArray } from "drizzle-orm";

import { getDb } from "@/db";
import { notifications, users } from "@/db/schema";
import { escapeHtml, sendEmail } from "@/lib/email";

type NotificationInput = { userId: string; category: "booking" | "document" | "payment" | "agreement" | "withdrawal" | "security"; title: string; message: string; href?: string; entityType?: string; entityId?: string; dedupeKey: string };

export async function createNotification(input: NotificationInput) {
  const [created] = await getDb().insert(notifications).values(input).onConflictDoNothing().returning({ id: notifications.id });
  if (!created) return;
  const [recipient] = await getDb().select({ email: users.email }).from(users).where(eq(users.id, input.userId)).limit(1);
  if (recipient) await sendEmail({ to: recipient.email, userId: input.userId, category: input.category, subject: input.title, html: `<p>${escapeHtml(input.message)}</p>${input.href ? `<p><a href="${escapeHtml(`${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}${input.href}`)}">Open Rent2Go record</a></p>` : ""}` }).catch(() => undefined);
}

export async function notifyRoles(roles: Array<"super_admin" | "admin">, input: Omit<NotificationInput, "userId">) {
  const recipients = await getDb().select({ id: users.id }).from(users).where(inArray(users.role, roles));
  await Promise.all(recipients.map((recipient) => createNotification({ ...input, userId: recipient.id, dedupeKey: `${input.dedupeKey}:${recipient.id}` })));
}

export async function notifyVehicleOwner(vehicleId: string | null, input: Omit<NotificationInput, "userId">) {
  if (!vehicleId) return;
  const { vehicles } = await import("@/db/schema");
  const [vehicle] = await getDb().select({ ownerId: vehicles.ownerId }).from(vehicles).where(eq(vehicles.id, vehicleId)).limit(1);
  if (vehicle?.ownerId) await createNotification({ ...input, userId: vehicle.ownerId, dedupeKey: `${input.dedupeKey}:${vehicle.ownerId}` });
}

import { createHash } from "node:crypto";

import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { getDb } from "@/db";
import { emailDeliveries, providerWebhookEvents } from "@/db/schema";
import { type ResendWebhookPayload, verifyResendWebhook } from "@/lib/resend";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const verification = verifyResendWebhook(rawBody, request.headers);
  if (!verification.valid) return NextResponse.json({ error: verification.reason }, { status: 401 });
  let event: ResendWebhookPayload;
  try { event = JSON.parse(rawBody) as ResendWebhookPayload; } catch { return NextResponse.json({ error: "Malformed webhook JSON." }, { status: 400 }); }
  const eventType = event.type || "unknown";
  const db = getDb();
  const [received] = await db.insert(providerWebhookEvents).values({ provider: "resend", providerEventId: verification.eventId, eventType, payloadSha256: createHash("sha256").update(rawBody).digest("hex") }).onConflictDoNothing().returning();
  if (!received) return NextResponse.json({ received: true, duplicate: true });
  try {
    const messageId = event.data?.email_id || event.data?.id;
    if (!messageId) {
      await db.update(providerWebhookEvents).set({ status: "ignored", processedAt: new Date() }).where(eq(providerWebhookEvents.id, received.id));
      return NextResponse.json({ received: true, ignored: true });
    }
    const now = new Date();
    if (eventType === "email.delivered") await db.update(emailDeliveries).set({ status: "delivered", deliveredAt: now, updatedAt: now }).where(eq(emailDeliveries.providerMessageId, messageId));
    else if (["email.bounced", "email.delivery_delayed", "email.failed", "email.suppressed"].includes(eventType)) await db.update(emailDeliveries).set({ status: eventType.replace("email.", ""), failureReason: event.data?.bounce?.message || event.data?.bounce?.type || eventType, failedAt: eventType === "email.delivery_delayed" ? null : now, updatedAt: now }).where(eq(emailDeliveries.providerMessageId, messageId));
    else if (eventType === "email.opened" || eventType === "email.clicked") await db.update(emailDeliveries).set({ status: eventType.replace("email.", ""), updatedAt: now }).where(eq(emailDeliveries.providerMessageId, messageId));
    await db.update(providerWebhookEvents).set({ status: "processed", processedAt: now }).where(eq(providerWebhookEvents.id, received.id));
    return NextResponse.json({ received: true });
  } catch (error) {
    await db.update(providerWebhookEvents).set({ status: "failed", failureReason: error instanceof Error ? error.message : "Delivery event processing failed.", processedAt: new Date() }).where(eq(providerWebhookEvents.id, received.id));
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }
}

\n
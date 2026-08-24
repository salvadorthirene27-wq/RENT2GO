import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

export type ResendWebhookPayload = {
  type?: string;
  created_at?: string;
  data?: {
    email_id?: string;
    id?: string;
    to?: string[];
    bounce?: { message?: string; type?: string };
  };
};

function signatureBytes(value: string) {
  try { return Buffer.from(value, "base64"); } catch { return Buffer.alloc(0); }
}

/** Verify Resend/Svix signatures over the unmodified request body. */
export function verifyResendWebhook(rawBody: string, headers: Headers, now = Date.now()) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  const id = headers.get("svix-id");
  const timestamp = headers.get("svix-timestamp");
  const signatures = headers.get("svix-signature");
  if (!secret || !id || !timestamp || !signatures) return { valid: false, reason: "Missing Resend webhook verification values." } as const;
  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds) || Math.abs(now - seconds * 1000) > 5 * 60 * 1000) return { valid: false, reason: "Webhook timestamp is outside the five-minute tolerance." } as const;
  const encodedSecret = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  const key = signatureBytes(encodedSecret);
  if (!key.length) return { valid: false, reason: "Webhook secret is invalid." } as const;
  const expected = createHmac("sha256", key).update(`${id}.${timestamp}.${rawBody}`).digest();
  const valid = signatures.split(" ").some((entry) => {
    const [, signature] = entry.split(",", 2);
    const received = signatureBytes(signature || "");
    return received.length === expected.length && timingSafeEqual(received, expected);
  });
  return valid ? { valid: true, eventId: id } as const : { valid: false, reason: "Webhook signature is invalid." } as const;
}

\n
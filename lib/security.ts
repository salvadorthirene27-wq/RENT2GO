import "server-only";

import { createHash, createHmac, randomBytes } from "node:crypto";

export function randomToken(bytes = 32) { return randomBytes(bytes).toString("base64url"); }

export function tokenHash(token: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret && process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET is required in production.");
  return createHmac("sha256", secret || "rent2go-local-development-only").update(token).digest("hex");
}

export function privacyHash(value: string) {
  const secret = process.env.SESSION_SECRET || "rent2go-local-development-only";
  return createHmac("sha256", secret).update(value).digest("hex");
}

export function sha256(value: Uint8Array | string) { return createHash("sha256").update(value).digest("hex"); }

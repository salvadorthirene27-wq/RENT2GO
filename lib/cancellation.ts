import "server-only";

import { eq } from "drizzle-orm";

import { getDb } from "@/db";
import { systemSettings } from "@/db/schema";
import { DEFAULT_CANCELLATION_POLICY, type CancellationPolicy } from "@/lib/cancellation-policy";

export { calculateCancellationRefund, DEFAULT_CANCELLATION_POLICY } from "@/lib/cancellation-policy";
export type { CancellationPolicy } from "@/lib/cancellation-policy";

export async function getCancellationPolicy() {
  const [setting] = await getDb().select({ value: systemSettings.value }).from(systemSettings).where(eq(systemSettings.key, "cancellation_policy")).limit(1);
  const candidate = setting?.value || {};
  return {
    version: typeof candidate.version === "string" ? candidate.version : DEFAULT_CANCELLATION_POLICY.version,
    fullRefundNoticeHours: numberOr(candidate.fullRefundNoticeHours, DEFAULT_CANCELLATION_POLICY.fullRefundNoticeHours),
    partialRefundNoticeHours: numberOr(candidate.partialRefundNoticeHours, DEFAULT_CANCELLATION_POLICY.partialRefundNoticeHours),
    partialRefundBasisPoints: numberOr(candidate.partialRefundBasisPoints, DEFAULT_CANCELLATION_POLICY.partialRefundBasisPoints),
    lateRefundBasisPoints: numberOr(candidate.lateRefundBasisPoints, DEFAULT_CANCELLATION_POLICY.lateRefundBasisPoints),
    refundSecurityDepositBeforeRelease: candidate.refundSecurityDepositBeforeRelease !== false,
  } satisfies CancellationPolicy;
}

function numberOr(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

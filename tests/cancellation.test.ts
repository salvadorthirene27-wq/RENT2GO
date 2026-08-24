import { describe, expect, it } from "vitest";

import { calculateCancellationRefund, DEFAULT_CANCELLATION_POLICY } from "@/lib/cancellation-policy";

describe("calculateCancellationRefund", () => {
  const now = new Date("2026-09-01T00:00:00+08:00");
  it("returns paid service and deposit for sufficient notice", () => {
    expect(calculateCancellationRefund({ policy: DEFAULT_CANCELLATION_POLICY, startDate: "2026-09-10", now, paidAmountCents: 150_000, serviceAmountCents: 100_000, securityDepositCents: 50_000, released: false }).refundableAmountCents).toBe(150_000);
  });
  it("applies the configured partial rate and preserves the deposit", () => {
    expect(calculateCancellationRefund({ policy: DEFAULT_CANCELLATION_POLICY, startDate: "2026-09-03", now, paidAmountCents: 150_000, serviceAmountCents: 100_000, securityDepositCents: 50_000, released: false }).refundableAmountCents).toBe(130_000);
  });
  it("does not automatically refund a released vehicle", () => {
    expect(calculateCancellationRefund({ policy: DEFAULT_CANCELLATION_POLICY, startDate: "2026-09-10", now, paidAmountCents: 150_000, serviceAmountCents: 100_000, securityDepositCents: 50_000, released: true }).refundableAmountCents).toBe(0);
  });
});

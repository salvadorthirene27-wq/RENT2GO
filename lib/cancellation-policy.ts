export type CancellationPolicy = {
  version: string;
  fullRefundNoticeHours: number;
  partialRefundNoticeHours: number;
  partialRefundBasisPoints: number;
  lateRefundBasisPoints: number;
  refundSecurityDepositBeforeRelease: boolean;
};

export const DEFAULT_CANCELLATION_POLICY: CancellationPolicy = { version: "draft-2026-01", fullRefundNoticeHours: 168, partialRefundNoticeHours: 48, partialRefundBasisPoints: 8_000, lateRefundBasisPoints: 5_000, refundSecurityDepositBeforeRelease: true };

export function calculateCancellationRefund(input: { policy: CancellationPolicy; startDate: string; now: Date; paidAmountCents: number; serviceAmountCents: number; securityDepositCents: number; released: boolean }) {
  const start = new Date(`${input.startDate}T00:00:00+08:00`); const noticeHours = Math.floor((start.getTime() - input.now.getTime()) / 3_600_000);
  if (input.released || input.paidAmountCents <= 0) return { refundableAmountCents: 0, noticeHours, serviceRefundBasisPoints: 0, depositRefundCents: 0 };
  const serviceRefundBasisPoints = noticeHours >= input.policy.fullRefundNoticeHours ? 10_000 : noticeHours >= input.policy.partialRefundNoticeHours ? input.policy.partialRefundBasisPoints : input.policy.lateRefundBasisPoints;
  const paidServiceCents = Math.min(input.paidAmountCents, Math.max(0, input.serviceAmountCents)); const depositPaidCents = Math.min(Math.max(0, input.paidAmountCents - paidServiceCents), input.securityDepositCents); const serviceRefundCents = Math.round(paidServiceCents * serviceRefundBasisPoints / 10_000); const depositRefundCents = input.policy.refundSecurityDepositBeforeRelease ? depositPaidCents : 0;
  return { refundableAmountCents: Math.min(input.paidAmountCents, serviceRefundCents + depositRefundCents), noticeHours, serviceRefundBasisPoints, depositRefundCents };
}

\n
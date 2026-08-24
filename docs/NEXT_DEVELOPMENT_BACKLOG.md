# Remaining acceptance backlog

The requested product code is implemented. What remains is real-world acceptance work that needs VSME-owned accounts, hardware, approved policies, or human evaluation. Seeded records and local fixtures are development evidence—not Chapter 4 provider or user results.

## P0 · Provider and hardware acceptance

1. Obtain VSME’s official GCash merchant QR, validate its recipient details with a controlled transfer, and capture successful/rejected receipt reviews, replay protection, reconciliation, and refund evidence.
2. Configure an OCR.Space key/endpoint and run consented clear, unreadable, rotated, expired, multi-page and provider-limit cases; preserve redacted extraction/flag evidence and administrator decisions.
3. Map one installed tracker to Traccar and record parked, moving, stale, route-history, and geofence cases. Keep all remote commands disabled.
4. Verify a Resend sender domain and webhook; test verification, recovery, workflow notifications, bounces, delays, and failures.
5. Run authorized/denied download, expiration, OCR, and coordinated deletion cases against the configured private object store.

## P0 · Client policy decisions

1. Approve cancellation windows, refund percentages, deposits, commission bases, driver schedules, handover checklist, retention periods, agreement/privacy wording, and document requirements.
2. Complete commission/settlement reconciliation with the client accountant or authorized business owner.
3. Approve GPS recovery/escalation SOP. Engine immobilization remains outside the capstone objective and disabled in the application.

## P1 · Operational readiness

1. Create a temporary Neon branch, set `DATABASE_URL_RESTORE_TEST`, run the restore comparison, and record restoration time/results.
2. Complete secret rotation, production cookie/header, alerting, vulnerability, dependency, and incident-response drills from `SECURITY_OPERATIONS.md`.
3. Run the compatibility, accessibility, performance, and concurrency test register on the frozen evaluation environment.

## P2 · Capstone evaluation

1. Freeze and tag an evaluation release and database fixture version.
2. Conduct VSME UAT and resolve defects.
3. Administer the approved efficiency, effectiveness, accessibility, and SUS instruments.
4. Build Chapters 4 and 5 only from measured, anonymized results and numbered evidence—not seeded/demo data.

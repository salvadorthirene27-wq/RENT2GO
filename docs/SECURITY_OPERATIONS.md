# Security operations, secret rotation, and recovery

## Pre-release controls

- Run `pnpm security:validate-env` with production values in a protected local/CI environment. It prints names of failures, never values.
- Run `pnpm audit --prod` and record the date, lockfile commit, findings, triage decision, remediation, and retest result.
- Run `pnpm verify` and `pnpm test:e2e` against a disposable Neon branch with demo-mode flags disabled outside the E2E process.
- Review CSP, HSTS, content-type, referrer, frame, opener/resource, and permissions headers using the production HTTPS origin.
- Confirm the session cookie is `HttpOnly`, `Secure` in production, `SameSite=Lax`, path `/`, expires after 14 days, and is revoked on logout/password reset.

## Secret inventory and rotation

Store production values only in the deployment secret manager. Assign one owner and next-review date to database URLs, session secret, object-storage keys, the approved GCash QR asset and reconciliation procedure, OCR.Space key, Traccar token, Resend key/webhook secret, and Neon API access used for operations.

Rotation sequence:

1. Open a change ticket and identify dependent services/webhook endpoints.
2. Create a new credential with the minimum permissions. Keep the old credential temporarily valid when the provider supports overlap.
3. Update staging, run provider acceptance, then update production during the approved window.
4. Verify logs, deliveries, uploads, webhook signatures, and database connectivity.
5. Revoke the old credential, record provider confirmation, and run a final smoke test.
6. For `SESSION_SECRET`, plan a maintenance window: rotation invalidates token hashes and privacy hashes. Revoke sessions and unconsumed auth tokens deliberately.

Never paste credentials into Git, screenshots, Chapter 4 evidence, chat, or issue trackers. If a credential has been exposed, rotate it immediately even if the repository is private.

## Neon backup/restore drill

1. Record the source branch, restore point, responsible operator, and expected recovery-point/recovery-time objectives.
2. Create a separate Neon branch from the selected restore point in the Neon console. Do not point the application at production during the drill.
3. Set its connection string only as `DATABASE_URL_RESTORE_TEST` and run `pnpm backup:verify`.
4. Execute read-only role/report smoke tests against the restored branch, record discrepancies, then delete the temporary branch after evidence is approved.
5. Store the evidence reference in the incident/recovery register. The application cannot create this branch without a Neon organization/project API credential and explicit operational authority.

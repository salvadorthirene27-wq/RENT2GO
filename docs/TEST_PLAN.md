# Test and evaluation plan

## Automated gates

- Lint and strict TypeScript compilation
- Unit tests for rental-day calculation, applicable document rules, recommendation ranking/reasons, fleet utilization windows, cancellation/refund policy, driver scheduling, OCR interpretation, and validation boundaries
- Production build from a clean dependency lock
- Playwright browser/API tests backed by the development PostgreSQL database for all four roles
- CI runs `pnpm verify`, a production dependency audit, and the end-to-end suite on every pull request

Current commands:

```bash
pnpm verify
pnpm audit --prod
pnpm test:e2e:install
pnpm test:e2e
```

The end-to-end suite covers the complete booking transition sequence, vehicle state changes, quotation/agreement/payment gates, receipt approval replay protection, manual refund evidence, cross-role denial, cosigner ownership, audit filtering, double-booking concurrency, private-file isolation, and expiring/single-use reset tokens.

## Integration scenarios

1. Two concurrent requests for the same vehicle/date: one succeeds, one receives `409`; database constraint remains the final guard.
2. Renter cannot read another renter’s document/agreement; cosigner cannot read renter identity files; admins can review but not receive object keys in list payloads.
3. Document progression fails until every applicable file is human-verified.
4. OCR failure/low quality leaves review pending and never auto-verifies.
5. Unsigned agreement blocks checkout; signed version records consent/hash; later regeneration cannot overwrite signed evidence.
6. Receipt upload does not mark paid; rejected proof permits replacement; only authorized approval updates the receipt, payment, booking, vehicle, ledger, audit, and notifications once.
7. Partner earning matches approved basis points; outstanding withdrawals reserve balance; paid withdrawal creates one negative ledger entry.
8. GPS page shows only provider positions/history/events; unknown device, missing token, stale location, and provider outage are visible. Remote commands remain disabled.
9. Pre/post reports require evidence photo and prevent duplicate phase reports.
10. Backup is restored to a clean staging database and core counts/hashes reconcile.
11. An admin catalog change is reflected consistently in the public list, detail page, booking selector, and recommendation source; inactive records cannot receive a new booking.
12. Booking detail access is scoped: administrators may review all records, renters only their bookings, and cosigners only bookings assigned to owned vehicles.
13. Password-reset responses do not enumerate accounts; tokens expire, cannot be reused, and revoke all sessions when consumed.
14. Login, registration, and recovery throttles persist in PostgreSQL and return `429` with `Retry-After` when exhausted.
15. Notifications remain scoped to the recipient and duplicate provider/workflow events do not create duplicate records.
16. Retention changes require super-admin access and an approval reference; approved privacy deletion jobs coordinate private object removal with database anonymization/deletion and preserve required audit evidence.
17. Catalog rate/deposit changes retain actor, before/after values, timestamp, and reason.
18. A driver cannot be assigned to overlapping bookings; with-driver lifecycle advancement requires an assignment.
19. Every analytics chart is derived from database queries and has an equivalent data table/CSV export.

## Role walkthroughs

Use the development demo seed to verify navigation and authorization separately for each manuscript role:

1. **Super Admin:** review users and system activity, open analytics, confirm system setup exposes readiness statuses but never environment values, and verify access to agency oversight.
2. **Car Rental Agency Admin:** review the seeded booking and renter requirements, inspect the consigned vehicle, create inspection evidence, review GPS readiness, and process the withdrawal request.
3. **Cosigner:** confirm only the partner's vehicle and financial records are visible, review earning history, update allowed vehicle information, and submit a withdrawal without administrative approval access.
4. **Renter:** review the seeded trip, requirement status, signed-agreement gate, and payment state; confirm no admin, cosigner, or other renter records are accessible.

Capture the account role, test data identifier, expected result, actual result, screenshot/evidence path, tester, date, and pass/fail status for every walkthrough.

## Usability evaluation

Use the revised manuscript dimensions:

- **Efficiency:** time on task, steps, and assistance for representative booking/admin/partner tasks.
- **Effectiveness:** task completion, critical error, recovery, and data correctness rates.
- **Satisfaction:** properly administered SUS plus limited qualitative feedback.
- **Accessibility:** keyboard-only completion, focus order/visibility, labels/errors, contrast, zoom/reflow, reduced motion, and screen-reader spot checks.

Keep raw responses anonymized. Predefine exclusion and incomplete-response handling. Report the scoring formula, respondent composition, descriptive statistics, and limitations. Do not use the unrelated score in the reference manuscript.

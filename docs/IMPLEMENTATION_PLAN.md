# Implementation plan

## Delivery outcome

Build and validate the manuscript-defined Rent2Go platform in vertical slices so every demonstrated result can be traced to an objective, database record, provider event, or test artifact.

## Completed foundation and vertical slices

1. **Replatform and visual system** — Next.js App Router, strict TypeScript, responsive forest/mint/ivory interface, original VSME assets and links.
2. **Identity and governance** — registration, bcrypt password hashing, email verification token, opaque sessions, four roles, authorization checks, and audit events.
3. **Catalog, matching, and booking** — fleet/tour catalog, transparent rule-based scoring, real requests, capacity checks, lifecycle states, and PostgreSQL exclusion constraint against overlapping vehicle dates.
4. **Verification and agreement** — private S3-compatible uploads, OCR.Space extraction, human decisions, applicable document gates, PDF agreements, signatures, consent, hashes, and private retrieval.
5. **Payment and accounting** — manual GCash QR, private receipt verification, cash confirmation, payment/booking state update, immutable-style ledger entries, cosigner share, withdrawal workflow, and CSV export.
6. **Fleet operations** — consigned unit submission, GPS mapping/sync through Traccar, guarded device command adapter, and pre/post condition reports with evidence photos.
7. **Deployment transparency** — public System Setup area, migrations, seed data, environment contract, policy drafts, and operator documentation.

## Next action sequence

### Phase A · Client validation

- Demo every role and approve vocabulary, status transitions, fleet ownership, catalog rates, capacities, deposit rules, driver/self-drive rules, tour inclusions, and service areas.
- Have VSME approve the agreement, cancellation/refund/damage policy, cosigner commission formula, payout process, and privacy/retention policy.
- Replace any catalog detail that is promotional rather than an approved bookable offering.

### Phase B · Provider sandbox integration

- Create Neon development and production branches; apply migrations and seed only approved catalog data.
- Configure private object storage and CORS; test upload, authorized download, expiry, OCR, deletion, and access denial.
- Replace the development GCash QR with VSME’s approved merchant QR, complete a controlled transfer, and capture receipt approval/rejection and refund evidence.
- Connect the actual GPS vendor to Traccar; map one parked test vehicle and validate position units, timestamps, device status, trip history, and supported commands with the installer.
- Verify the Resend sending domain and test verification and operational email delivery.

### Phase C · Acceptance hardening

- Add approved admin editing screens for rates, policy settings, tour inventory, driver assignment, and notification templates.
- Run unit, integration, end-to-end, authorization, concurrency, webhook replay, accessibility, responsive, backup/restore, and provider-failure tests.
- Fix all severity 1/2 defects; document accepted lower-severity items.
- Complete VSME UAT and collect signed acceptance by feature—not a generic approval.

### Phase D · Capstone evaluation and release

- Freeze an evaluation release/tag and database schema version.
- Conduct task-based evaluation and SUS only with the approved respondent plan and instrument.
- Analyze actual results, produce Chapter 4 tables/figures, and write Chapter 5 conclusions against the objectives.
- Deploy production only after policy, security, backup, domain, provider, and incident-response sign-off.

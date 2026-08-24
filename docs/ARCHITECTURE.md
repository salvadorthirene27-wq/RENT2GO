# Architecture

```mermaid
flowchart LR
  Browser[Responsive browser UI] --> Next[Next.js App Router]
  Next --> Auth[Session + server RBAC]
  Next --> Domain[Booking / document / fleet / ledger rules]
  Domain --> Neon[(Neon PostgreSQL)]
  Domain --> R2[(Private S3-compatible storage)]
  Domain --> QR[Agency GCash QR]
  Browser -->|private receipt upload| R2
  R2 -->|authorized receipt review| Domain
  Domain --> OCR[OCR.Space document extraction]
  Domain --> Traccar[Traccar GPS API]
  Domain --> Resend[Resend email]
```

## Boundaries

- `app/` owns routes, server-rendered pages, and HTTP handlers.
- `components/` owns reusable public/workspace UI. Client components contain browser interaction but never provider secrets.
- `lib/` owns validation, security, business rules, provider adapters, and server utilities.
- `db/schema.ts` is the typed data model; `db/migrations/` is the deployable history; `db/seed.ts` creates the first administrator and approved starter catalog.
- `public/` contains the original client media retained from the repository.

## Security model

- Passwords use bcrypt cost 12. Browser sessions are opaque random tokens; only HMAC hashes are stored.
- Authorization is enforced again inside every private API/page. A hidden link is never treated as access control.
- Identity documents, signatures, agreements, and condition photos use a private bucket and short-lived signed URLs.
- GCash receipt images remain private. Only the booking owner and authorized administrators receive short-lived access links; a conditional database settlement prevents duplicate approval and ledger entries.
- GPS commands require super-admin role, a per-device enable flag, an installer-approved configured command type, and an explicit safe-state confirmation.
- Sensitive decisions produce audit records containing hashes or references, not provider secrets.

## Booking state machine

`pending_documents → pending_approval → payment_pending → confirmed → ready_for_release → active → return_review → completed`

Rejection/cancellation transitions are restricted. Verified applicable documents gate document completion; a signed agreement gates payment selection; an administrator-approved GCash receipt or recorded cash receipt changes the booking to confirmed. A PostgreSQL exclusion constraint prevents overlapping blocking bookings for one vehicle even under concurrent requests.

## Deployment shape

Vercel or another Node-compatible Next.js host can run the application. Neon provides pooled runtime and direct migration URLs. Private files use the configured S3-compatible bucket. Development and production must use isolated databases, buckets, secrets, webhooks, QR assets, and domains.

# API and security contracts

All request bodies are JSON unless noted. Private endpoints authenticate the `rent2go_session` HttpOnly cookie and re-check roles server-side.

| Method and route | Purpose | Access |
|---|---|---|
| `POST /api/auth/register` | Create renter or pending cosigner; issue session and verification email | Public |
| `POST /api/auth/login`, `/logout` | Create/revoke opaque session | Public/session |
| `POST /api/auth/forgot-password`, `/reset-password` | Issue/consume a hashed single-use recovery token | Public, rate-limited |
| `POST /api/auth/resend-verification` | Reissue a rate-limited verification message | Authenticated |
| `DELETE /api/sessions`, `/api/sessions/:id` | Revoke other or selected owned sessions | Authenticated |
| `PATCH /api/notifications` | Mark an owned notification or all owned notifications read | Authenticated |
| `PATCH /api/notification-preferences` | Update owned email delivery categories | Authenticated |
| `GET/POST /api/bookings` | List scoped bookings or create validated request | Authenticated |
| `PATCH /api/bookings/:id/status` | Enforce allowed booking transitions and document gate | Admin/super admin |
| `PATCH /api/bookings/:id/quote` | Record an auditable approved quote before payment | Admin/super admin |
| `POST /api/bookings/:id/comments` | Add role-scoped internal or customer-visible comments | Scoped booking actor |
| `PATCH /api/bookings/:id/driver` | Assign an available driver without schedule overlap | Admin/super admin |
| `POST /api/bookings/:id/cancellations` | Request policy-calculated cancellation/refund review | Booking owner/admin |
| `PATCH /api/cancellations/:id`, `POST /api/refunds/:id` | Approve cancellation; process GCash or receipt-backed cash refund | Admin/super admin |
| `POST /api/uploads/presign` | Short-lived private upload URL, size/type/purpose constrained | Authenticated |
| `GET/POST /api/documents` | Scoped metadata list/register a stored requirement | Authenticated |
| `POST /api/documents/:id/ocr` | OCR original image and store suggestion | Owner/admin |
| `PATCH /api/documents/:id/review` | Human verification/rejection | Admin/super admin |
| `GET /api/documents/:id/download` | Five-minute private download redirect | Owner/admin |
| `POST /api/agreements/:bookingId/prepare` | Generate and store versioned PDF | Booking owner |
| `POST /api/agreements/:bookingId/sign` | Apply signature and evidence | Booking owner |
| `POST /api/payments/checkout` | Create/reuse GCash checkout or select cash on hand | Booking owner |
| `PATCH /api/payments/:id/cash` | Confirm received cash against an official receipt and post the ledger | Admin/super admin |
| `POST /api/payment-receipts` | Register a privately stored GCash receipt and transaction reference | Booking owner |
| `GET /api/payment-receipts/:id/download` | Create a short-lived private receipt download | Booking owner/admin |
| `PATCH /api/payment-receipts/:id/review` | Approve/reject a receipt and atomically settle an approved payment | Admin/super admin |
| `POST /api/webhooks/resend` | Authenticate/idempotently apply delivery events | Resend signature |
| `POST /api/vehicles` | Submit a fleet unit | Cosigner/admin |
| `PATCH /api/vehicles/:id` | Edit listing, rates, deposit, mileage, and controlled availability | Owner cosigner/admin |
| `PATCH /api/vehicles/:id/status` | Approve/maintain/inactivate unit | Admin/super admin |
| `POST /api/tours` | Create a bookable tour package | Admin/super admin |
| `PATCH /api/tours/:id` | Edit package pricing, capacity, season, and active state | Admin/super admin |
| `PATCH /api/users/:id` | Change non-super-admin role/account status with self-lockout guards | Super admin |
| `POST /api/condition-reports` | Save pre/post evidence report | Admin/super admin |
| `GET/POST/PATCH /api/drivers/*` | Maintain drivers and scheduling readiness | Admin/super admin |
| `GET/POST/PATCH /api/maintenance/*` | Maintain service schedules and history | Admin/super admin |
| `POST /api/gps/devices`, `/api/gps/sync` | Map tracker and sync real positions | Admin/super admin |
| `POST /api/gps/devices/:id/command` | Guarded configured device command | Super admin |
| `POST /api/withdrawals` | Request within available ledger balance | Cosigner |
| `PATCH /api/withdrawals/:id` | Controlled approval/payout lifecycle | Admin/super admin |
| `GET /api/reports/bookings` | Download live booking CSV | Admin/super admin |
| `GET /api/reports/analytics`, `/api/reports/audit` | Download filtered chart/audit equivalents | Admin/super admin |
| `GET /api/cosigner/settlements` | Download owned filtered CSV/PDF settlement | Cosigner |
| `GET /api/cosigner/withdrawals/:id/receipt` | Download owned payout receipt | Cosigner |
| `GET/POST /api/privacy/requests` | Submit or review an access/correction/deletion request | Authenticated/scoped admin |
| `PATCH/POST /api/admin/retention` | Save retention policy or clean expired security records | Super admin |
| `PATCH /api/admin/privacy/deletion-jobs/:id` | Retry an approved coordinated deletion job | Super admin |

Expected conflicts use `409`, invalid input `400`, unauthenticated `401`, unauthorized `403`, provider/setup unavailability `503`, and provider upstream failure `502`. No endpoint returns a fabricated success when a required provider is missing.

Catalog reads are server-rendered from Neon PostgreSQL. The public home, fleet, tour, booking, detail, and recommendation surfaces therefore use the same approved records edited in the admin catalog workspace.

Login, registration, and password recovery use persistent hashed rate-limit buckets. Password reset tokens are stored only as hashes, expire after 30 minutes, are single-use, and revoke every existing account session when consumed.

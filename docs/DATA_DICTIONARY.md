# Data dictionary

| Table | Purpose | Important controls |
|---|---|---|
| `users` | Identity, role, status, consent, verification | Unique normalized email; password hash only |
| `sessions` | Revocable opaque login sessions | Unique token hash, expiry, IP hash |
| `auth_tokens` | Email/reset-style single-use tokens | Purpose, hash, expiry, consumed time |
| `vehicles` | Agency/consigned/partner fleet | Owner, plate/slug uniqueness, rates in cents, commission basis points, approval |
| `tour_packages` | Bookable curated tours | Unique slug, per-person cents, guest/season bounds |
| `drivers` | VSME/on-call driver records | License/contact/status; no fake names are seeded |
| `bookings` | Central service record | Renter/item/driver, dates, service mode, amounts, status, approval/rejection |
| `documents` | Private requirement metadata | Object key, type, OCR suggestion, expiry, human review |
| `agreements` | Versioned unsigned/signed contract evidence | Object keys, SHA-256, signer, consent, IP hash, signed time |
| `condition_reports` | Before/after vehicle evidence | Unique booking+phase, mileage, fuel, checklist, photos, damage |
| `payments` | Booking payment and settlement record | Method, approved cents, status, receipt-linked reference, refund totals |
| `payment_receipts` | Private GCash proof history | Payment, uploader, object key, transaction reference/date, review status and notes |
| `ledger_entries` | Financial source for reports/partner balance | Signed cents, type, booking/user/vehicle, external reference |
| `withdrawal_requests` | Partner payout workflow | Positive cents, masked account, controlled states, payout reference |
| `gps_devices` | Vehicle-to-Traccar mapping | One device per vehicle; command opt-in |
| `gps_positions` | Provider-derived location history | Integer E7 coordinates, timestamp, unique provider position |
| `recommendation_events` | Rule-input/result research/analytics event | JSON inputs and ranked explanations; optional user |
| `audit_logs` | Attributable sensitive changes | Actor, action, entity, before/after, IP hash, user agent |
| `system_settings` | Versioned non-secret business configuration | JSON value, description, updater; secrets stay in environment |

Money is stored as integer centavos. GPS coordinates use signed E7 integers. Timestamps involving events/security include time zone. The migration adds database checks for dates, nonnegative amounts/rates, commission range, capacity, fuel, coordinates, and withdrawals, plus an exclusion constraint preventing active overlap for the same vehicle.

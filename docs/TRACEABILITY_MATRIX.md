# Objective traceability matrix

Source: revised Rent2Go manuscript. Interview details refine rules but do not replace the stated objectives.

| Objective / requirement | Implementation evidence | Verification artifact still needed |
|---|---|---|
| 1a Reservation and booking details | Complete guarded lifecycle, role-scoped details, quotations, agreements, payment, cancellation/refund review, driver scheduling, comments, handover events, audit timeline, PostgreSQL overlap constraint | Client workflow UAT and policy approval |
| 1b Consigned vehicle registration and monitoring | Owned-vehicle editor, assigned bookings, images, GPS route/stale state, document reminders, earnings/utilization, filtered PDF/CSV settlements and payout receipts | OR/CR/insurance checklist and partner UAT |
| 1c Availability, location, and status | Neon-backed catalog/calendar, automatic reserved/rented/available synchronization, exclusion constraint, Traccar positions/history/geofences | Actual tracker mapping and recorded route test |
| 1d Commission, earnings, and transaction logs | basis points, booking-linked agency/partner ledger, paid/pending earnings, withdrawals, monthly settlement and receipt exports | Client-approved formula and accounting reconciliation |
| 1e Renter verification data | private `documents`, applicable requirements, OCR, human review/audit | Approved identity checklist and false/expired document cases |
| 1f Tour information and preferences | managed packages, itinerary editor, images, availability, database-backed public/detail/booking pages, recommendation input/selection events | Approved packages, season/month rules, client acceptance |
| 2a Online reservation and booking | guarded request-to-completion workflow, role workspaces, structured administration, payment/agreement/handover evidence | Client UAT and numbered screenshots |
| 2b Agreement and e-signature | PDF generator, signature canvas, consent/hash/audit | Approved legal template and signature evidence test |
| 2c OCR extraction and verification | OCR.Space route, field extraction, quality/expiry flags and review actions | Provider result samples, partial/error cases, human-review test; numeric provider confidence is unavailable |
| 2d GPS tracking and monitoring | Traccar mapping/sync, route history, stale warnings, and geofence events; remote commands disabled | Actual tracker/vendor test; no fabricated coordinate accepted |
| 2e Pre/post condition reporting | private photos, checklist, phase uniqueness, release/return handover timeline | Real handover trial with approved checklist |
| 2f Consigned management/revenue sharing | owned-unit management, commission ledger, filters, utilization, statements, withdrawal receipts | Accounting reconciliation and payout SOP |
| 2g Intelligent car/tour recommendation | `recommendVehicles`/`recommendTours`, explanatory UI | Decision table and boundary tests; selection usefulness evaluation |
| 2h Analytics for rental/revenue/usage | filtered live charts and accessible tables/CSV for demand, revenue/refunds, utilization, vehicle/tour demand, payment outcomes, commissions, recommendations and reasons | Frozen evaluation dataset and result screenshots |
| 2i Four-role user management | server RBAC, recovery/verification resend, session revocation, PostgreSQL throttling, notification preferences/delivery ledger, filtered audit CSV, privacy and retention governance | Client permission-matrix UAT |
| 3a Efficiency | Instrumented task time and completion plan | Actual participant/task results; do not invent |
| 3b Effectiveness | Acceptance and error-rate test plan | Actual task success/error data |
| 3c Satisfaction | SUS instrument and analysis plan | Completed valid responses and calculations |
| 3d Accessibility | responsive CSS, keyboard focus, reduced motion, semantics | Automated scan plus manual keyboard/screen-reader evidence |

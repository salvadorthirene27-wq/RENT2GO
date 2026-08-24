# Feasibility and real-world workarounds

## Realistic and implemented

| Requirement | Real implementation |
|---|---|
| Online rentals and tours | Neon-backed booking records, availability checks, capacity validation, lifecycle states, and admin decisions |
| Digital agreements | Generated versioned PDFs, private storage, drawn signature, explicit consent, signer/time/security evidence, and SHA-256 hash |
| OCR-assisted documents | OCR.Space extracts text and structured fields; a named authorized user must verify or reject the original private file |
| GPS monitoring | Installed trackers feed Traccar; Rent2Go maps device IDs and synchronizes actual coordinates/timestamps |
| Condition reporting | Real camera/file upload, checklist, mileage, fuel, notes, and pre/post uniqueness per booking |
| Consigned fleet and revenue | Partner-owned vehicle records, commission basis points, booking ledger, balances, and controlled withdrawal states |
| Recommendations | Deterministic capacity/budget/trip-fit rules with visible reasons—appropriate to the manuscript delimitation |
| Analytics | Live aggregate queries and CSV exports from booking, payment, fleet, ledger, and recommendation records |
| Four user roles | Super admin, agency admin, cosigner, and renter workspaces protected on the server |
| Integrated payment | Agency GCash QR plus private receipt upload; only an authorized receipt approval changes payment and booking records |

## Realistic after client/provider assistance

| Need | Why assistance is required | Workaround / path |
|---|---|---|
| Live payments | The official merchant QR, recipient details, receipt policy, and reconciliation authority belong to VSME | Use the development QR only locally, then replace it with the approved merchant QR and validate a controlled transfer before launch |
| Live GPS and engine control | Commands vary by tracker model, wiring, protocol, and installer; unsafe guesses can endanger people/property | Use Traccar as the integration layer; enable commands per device only after parked-vehicle testing and client/installer sign-off |
| Legally approved agreement | Software cannot decide the client’s commercial/legal terms or certify legal compliance | Version the client/counsel-approved text and preserve evidence; block silent template replacement after signing |
| Privacy retention | Retention depends on actual legal/business purposes and provider contracts | Approve a data inventory and schedule, implement timed deletion/anonymization, and test access/deletion handling |
| Real production email/domain | DNS and sender reputation require the client’s domain control | Use a verified development sender, then add VSME’s SPF/DKIM records and production sender |
| Accurate fleet/tour inventory | Repository images do not prove ownership, availability, rate, or package inclusions | Import only client-approved records and let authorized staff maintain them in Neon |

## Not realistic or not responsible for this project

- Designing or manufacturing GPS hardware, changing tracker wiring, or guaranteeing remote immobilization across unknown devices.
- Treating OCR output as identity verification. OCR reads text; it cannot establish that a document is genuine or that the submitter is its owner.
- Claiming autonomous/advanced AI recommendations. The approved scope explicitly calls for rule-based matching; this implementation is explainable and testable.
- Completing merchant KYC, buying domains, editing VSME DNS, opening bank/provider accounts, or obtaining secret credentials on the client’s behalf.
- Guaranteeing legal compliance or enforceability without VSME’s factual review and qualified legal/privacy review.
- Producing genuine Chapter 4 usability results before participants complete the approved evaluation.
- Building the excluded native mobile app, new GPS hardware, general maintenance system, or unrelated third-party service marketplace in this release.

These boundaries do not require simulated features. Each feasible provider integration is production-shaped and simply remains unconfigured until the real account or hardware is supplied.

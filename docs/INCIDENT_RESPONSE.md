# Incident response and service recovery

## Severity and first response

- **Critical:** exposed identity documents/secrets, account takeover, payment integrity failure, unauthorized cross-role access, destructive data loss, or unavailable booking operations during active rentals.
- **High:** provider outage affecting payments, GPS, storage, or required email; repeated webhook failures; stale GPS during an active incident.
- **Moderate:** isolated workflow failure with a safe manual business procedure.

The first responder records discovery time, reporter, affected environments/accounts/bookings, observed indicators, and an incident lead. Preserve audit/provider logs and hashes; do not copy private documents into chat.

## Containment

1. Suspend affected accounts/sessions and rotate exposed credentials.
2. Disable the affected provider integration or webhook at the provider while keeping in-app records available.
3. For payment inconsistencies, stop status advancement and reconcile the uploaded receipt, GCash transaction reference, approved amount, and agency account statement before any correction.
4. For a missing/stolen vehicle, use live and historical GPS/geofence evidence and coordinate with VSME and law enforcement. Do not issue remote engine commands.
5. For suspected storage exposure, revoke keys, review object access, and test cross-account denials.

## Eradication, recovery, and review

Patch the root cause on a branch, run unit/E2E/security checks, restore from a tested Neon branch when required, reconcile object-storage/database records, and obtain the incident lead's release approval. Notify affected people and authorities according to the approved VSME privacy/legal procedure. Close with a timeline, root cause, affected data, control failures, remediation owner/due date, evidence links, and lessons learned.

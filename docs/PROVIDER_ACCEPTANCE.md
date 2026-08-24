# Provider acceptance and evidence checklist

Do not mark a provider production-ready merely because its environment variables are present. Run each case below in a controlled test account, record the provider object/event ID, timestamp, expected result, actual result, screenshot or exported log, tester, and pass/fail result. Never place API keys in evidence files.

## Manual GCash and cash-on-hand

1. Replace the development QR with the official VSME merchant QR and verify its recipient name/account with the agency owner.
2. Complete a controlled low-value GCash transfer. Upload its receipt and transaction reference; confirm the booking remains payment-pending until an administrator approves it.
3. Compare the uploaded image, exact quotation amount, recipient, date, transaction reference, and the agency’s GCash transaction history before approval.
4. Reject an unreadable, wrong-recipient, duplicate, altered, or amount-mismatched receipt with a customer-actionable reason. Confirm a replacement can be uploaded.
5. Approve one valid receipt. Confirm one receipt transition, one payment transition, one booking transition, vehicle availability synchronization, and no duplicate ledger entries or notifications. Replay the approval and confirm it is rejected.
6. Confirm another renter and a cosigner cannot download the receipt, while the owning renter and authorized administrators can obtain only a short-lived private link.
7. Select cash on hand, confirm the booking stays payment-pending, record an official receipt as an administrator, and verify the same accounting controls. Process GCash and cash refunds only after entering proof that funds were returned.

## OCR.Space

1. Upload clear, low-resolution, rotated, expired, and partially obscured test documents with consent and no real unnecessary identity data.
2. Confirm extracted fields, `unreadable_or_insufficient_text`, `expired_document`, `expiry_not_detected`, and `partial_provider_result` flags. OCR.Space does not return a numeric confidence score, so the interface must show it as unavailable rather than estimate one.
3. Confirm OCR never changes a document to `verified`; an administrator must decide.
4. Confirm the selected tier's file-size, page, request, and engine limits against actual expected usage. Keep the API key server-side and retain no credentials in screenshots.

## Traccar

1. Map an installed tracker using Traccar's numeric device ID.
2. Perform parked, moving, stale/offline, and geofence enter/exit tests. Reconcile device time, server time, coordinates, speed conversion, route history, and event names.
3. Confirm renter documents are never exposed to the tracker/cosigner views.
4. Leave the engine-disable command environment value empty. The capstone scope is tracking, monitoring, alerting, and recovery assistance—not remote immobilization.

## Resend

1. Verify the sender domain and configure `/api/webhooks/resend` with its signing secret.
2. Test verification, password reset, booking, payment, agreement, and withdrawal messages.
3. Confirm delivered, delayed, bounced, failed, opened, and clicked events update the local delivery ledger idempotently.
4. Confirm disabling a category stops that transactional category while security/recovery messages remain enabled.

import { expect, test } from "@playwright/test";

import { cleanup, createVehicle, demoUser, futureDate, login, sql } from "./helpers";

test.describe("complete booking lifecycle", () => {
  test.beforeAll(async () => { if (process.env.APP_ENV === "production") throw new Error("E2E fixtures are blocked in production."); await cleanup(); });
  test.afterAll(async () => { await cleanup(); });

  test("renter and administrator advance one real database booking through completion", async ({ request }) => {
    const renter = await demoUser("renter@rent2go.demo"); const admin = await demoUser("agency@rent2go.demo"); const vehicle = await createVehicle("e2e-lifecycle-unit"); const startDate = futureDate(120); const endDate = futureDate(122);
    await login(request, renter.email);
    const createdResponse = await request.post("/api/bookings", { data: { kind: "vehicle", itemId: vehicle.slug, startDate, endDate, guestCount: 4, serviceMode: "self_drive", pickupMode: "branch_pickup", rentalTerm: "short_term", specialRequests: "Automated lifecycle evidence" } });
    expect(createdResponse.status()).toBe(201); const created = await createdResponse.json() as { booking: { id: string; totalAmountCents: number } }; const bookingId = created.booking.id; const reference = "E2E-LIFECYCLE-001"; await sql`update bookings set reference = ${reference} where id = ${bookingId}`;
    await sql`insert into documents (user_id, booking_id, type, object_key, original_file_name, content_type, status) values (${renter.id}, ${bookingId}, 'drivers_license', 'document/e2e/license.jpg', 'license.jpg', 'image/jpeg', 'verified'), (${renter.id}, ${bookingId}, 'valid_id', 'document/e2e/id.jpg', 'id.jpg', 'image/jpeg', 'verified')`;

    await login(request, admin.email);
    let response = await request.patch(`/api/bookings/${bookingId}/status`, { data: { status: "pending_approval" } }); expect(response.ok()).toBeTruthy();
    response = await request.patch(`/api/bookings/${bookingId}/quote`, { data: { baseAmountCents: 900000, deliveryFeeCents: 0, securityDepositCents: 200000, discountCents: 50000 } }); expect(response.ok()).toBeTruthy();
    response = await request.patch(`/api/bookings/${bookingId}/status`, { data: { status: "payment_pending" } }); expect(response.ok()).toBeTruthy();
    await sql`insert into agreements (booking_id, template_version, status, signer_name, signer_user_id, consent_text, signed_at) values (${bookingId}, 'e2e-v1', 'signed', 'Rina Mercado', ${renter.id}, 'E2E consent fixture', now())`;
    const [localPayment] = await sql`insert into payments (booking_id, provider, amount_cents, currency, method, status) values (${bookingId}, 'gcash_manual', 1050000, 'PHP', 'gcash_qr', 'pending') returning id`;
    const [receipt] = await sql`insert into payment_receipts (payment_id, uploaded_by, object_key, original_file_name, content_type, transaction_reference, payment_date, status) values (${localPayment.id}, ${renter.id}, 'payment-receipt/e2e/lifecycle.png', 'gcash-lifecycle.png', 'image/png', 'GCASH-E2E-LIFECYCLE', current_date, 'submitted') returning id`;
    const invalidReview = await request.patch(`/api/payment-receipts/${receipt.id}/review`, { data: { status: "approved", notes: "no" } }); expect(invalidReview.status()).toBe(400);
    response = await request.patch(`/api/payment-receipts/${receipt.id}/review`, { data: { status: "approved", notes: "Amount, date, recipient, and reference reconciled." } }); expect(response.ok(), await response.text()).toBeTruthy();
    const replay = await request.patch(`/api/payment-receipts/${receipt.id}/review`, { data: { status: "approved", notes: "Replay should be blocked." } }); expect(replay.status()).toBe(409);
    let [state] = await sql`select status from bookings where id = ${bookingId}`; expect(state.status).toBe("confirmed"); let [vehicleState] = await sql`select status from vehicles where id = ${vehicle.id}`; expect(vehicleState.status).toBe("reserved");

    await sql`insert into condition_reports (booking_id, phase, submitted_by, mileage_km, fuel_level_percent, checklist, photo_keys) values (${bookingId}, 'pre_rental', ${admin.id}, 1000, 100, '{}'::jsonb, '[]'::jsonb)`;
    response = await request.patch(`/api/bookings/${bookingId}/status`, { data: { status: "ready_for_release" } }); expect(response.ok()).toBeTruthy(); response = await request.patch(`/api/bookings/${bookingId}/status`, { data: { status: "active" } }); expect(response.ok()).toBeTruthy(); [vehicleState] = await sql`select status from vehicles where id = ${vehicle.id}`; expect(vehicleState.status).toBe("rented");
    response = await request.patch(`/api/bookings/${bookingId}/status`, { data: { status: "return_review" } }); expect(response.ok()).toBeTruthy(); await sql`insert into condition_reports (booking_id, phase, submitted_by, mileage_km, fuel_level_percent, checklist, photo_keys) values (${bookingId}, 'post_rental', ${admin.id}, 1180, 65, '{}'::jsonb, '[]'::jsonb)`; response = await request.patch(`/api/bookings/${bookingId}/status`, { data: { status: "completed" } }); expect(response.ok()).toBeTruthy();
    [state] = await sql`select status, actual_released_at, actual_returned_at, completed_at from bookings where id = ${bookingId}`; expect(state.status).toBe("completed"); expect(state.actual_released_at).toBeTruthy(); expect(state.actual_returned_at).toBeTruthy(); expect(state.completed_at).toBeTruthy(); [vehicleState] = await sql`select status from vehicles where id = ${vehicle.id}`; expect(vehicleState.status).toBe("available");

    const [refund] = await sql`insert into refunds (booking_id, payment_id, amount_cents, reason, status, requested_by) values (${bookingId}, ${localPayment.id}, 10000, 'E2E partial refund', 'pending', ${admin.id}) returning id`; response = await request.post(`/api/refunds/${refund.id}`, { data: { manualReference: "GCASH-REFUND-E2E-LIFECYCLE" } }); expect(response.ok()).toBeTruthy(); const [refundState] = await sql`select status from refunds where id = ${refund.id}`; expect(refundState.status).toBe("succeeded"); const [refundedPayment] = await sql`select status, refunded_amount_cents from payments where id = ${localPayment.id}`; expect(refundedPayment.status).toBe("partially_refunded"); expect(Number(refundedPayment.refunded_amount_cents)).toBe(10000);
  });

  test("administrator confirms and refunds cash only with recorded receipt evidence", async ({ request }) => {
    const renter = await demoUser("renter@rent2go.demo"); const admin = await demoUser("agency@rent2go.demo"); const cosigner = await demoUser("cosigner@rent2go.demo"); const vehicle = await createVehicle("e2e-cash-unit", cosigner.id); const startDate = futureDate(150); const endDate = futureDate(151);
    const [booking] = await sql`insert into bookings (reference, kind, renter_id, vehicle_id, start_date, end_date, guest_count, service_mode, pickup_mode, rental_term, status, base_amount_cents, security_deposit_cents, total_amount_cents, approved_by, approved_at) values ('E2E-CASH-001', 'vehicle', ${renter.id}, ${vehicle.id}, ${startDate}, ${endDate}, 3, 'self_drive', 'branch_pickup', 'short_term', 'payment_pending', 400000, 100000, 500000, ${admin.id}, now()) returning id`;
    const [payment] = await sql`insert into payments (booking_id, provider, amount_cents, currency, method, status) values (${booking.id}, 'cash', 500000, 'PHP', 'cash_on_hand', 'pending') returning id`;

    await login(request, admin.email);
    let response = await request.patch(`/api/payments/${payment.id}/cash`, { data: {} }); expect(response.status()).toBe(400);
    response = await request.patch(`/api/payments/${payment.id}/cash`, { data: { receiptReference: "OR-E2E-CASH-001", notes: "Counted and reconciled in test." } }); expect(response.ok()).toBeTruthy();
    const replay = await request.patch(`/api/payments/${payment.id}/cash`, { data: { receiptReference: "OR-E2E-CASH-001" } }); expect(replay.status()).toBe(409);
    const [paid] = await sql`select status, provider, method, provider_payment_id, raw_event from payments where id = ${payment.id}`; expect(paid).toMatchObject({ status: "paid", provider: "cash", method: "cash_on_hand" }); expect(paid.provider_payment_id).toBeTruthy(); expect(paid.raw_event).toMatchObject({ receiptReference: "OR-E2E-CASH-001" });
    const [confirmed] = await sql`select status from bookings where id = ${booking.id}`; expect(confirmed.status).toBe("confirmed");
    const cashLedger = await sql`select type, amount_cents from ledger_entries where booking_id = ${booking.id}`; expect(cashLedger.map((entry) => entry.type).sort()).toEqual(["agency_commission", "cosigner_earning", "rental_charge"]); expect(cashLedger.filter((entry) => entry.type === "rental_charge")).toHaveLength(1);

    const [refund] = await sql`insert into refunds (booking_id, payment_id, amount_cents, reason, status, requested_by) values (${booking.id}, ${payment.id}, 100000, 'E2E cash refund', 'pending', ${admin.id}) returning id`;
    response = await request.post(`/api/refunds/${refund.id}`, { data: {} }); expect(response.status()).toBe(400);
    response = await request.post(`/api/refunds/${refund.id}`, { data: { manualReference: "CR-E2E-CASH-001" } }); expect(response.ok()).toBeTruthy();
    const refundReplay = await request.post(`/api/refunds/${refund.id}`, { data: { manualReference: "CR-E2E-CASH-001" } }); expect(refundReplay.status()).toBe(409);
    const [refunded] = await sql`select status, raw_event from refunds where id = ${refund.id}`; expect(refunded.status).toBe("succeeded"); expect(refunded.raw_event).toMatchObject({ receiptReference: "CR-E2E-CASH-001" });
    const [paymentAfterRefund] = await sql`select status, refunded_amount_cents from payments where id = ${payment.id}`; expect(paymentAfterRefund.status).toBe("partially_refunded"); expect(Number(paymentAfterRefund.refunded_amount_cents)).toBe(100000);
    const [refundLedger] = await sql`select amount_cents from ledger_entries where booking_id = ${booking.id} and type = 'refund'`; expect(Number(refundLedger.amount_cents)).toBe(-100000);
  });
});

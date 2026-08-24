import { createHmac, randomBytes } from "node:crypto";
import { hash } from "bcryptjs";
import { expect, test } from "@playwright/test";

import { cleanup, createVehicle, demoUser, futureDate, login, sql } from "./helpers";

test.describe("authorization, concurrency, and recovery", () => {
  test.beforeAll(async () => { await cleanup(); }); test.afterAll(async () => { await cleanup(); });

  test("database exclusion constraint blocks concurrent double booking", async ({ request }) => { const renter = await demoUser("renter@rent2go.demo"); const vehicle = await createVehicle("e2e-concurrency-unit"); await login(request, renter.email); const data = { kind: "vehicle", itemId: vehicle.slug, startDate: futureDate(150), endDate: futureDate(152), guestCount: 2, serviceMode: "self_drive", pickupMode: "branch_pickup", rentalTerm: "short_term" }; const responses = await Promise.all([request.post("/api/bookings", { data }), request.post("/api/bookings", { data })]); expect(responses.map((response) => response.status()).sort()).toEqual([201, 409]); const successful = responses.find((response) => response.status() === 201)!; const body = await successful.json() as { booking: { id: string } }; await sql`update bookings set reference = 'E2E-CONCURRENCY-001' where id = ${body.booking.id}`; });

  test("another renter cannot access private documents or payment receipts", async ({ request }) => {
    const owner = await demoUser("renter@rent2go.demo");
    const password = "E2EPrivate!2026";
    const [attacker] = await sql`insert into users (email, password_hash, full_name, role, status, email_verified_at) values ('e2e-attacker@example.test', ${await hash(password, 12)}, 'E2E Attacker', 'renter', 'active', now()) returning id, email`;
    const [booking] = await sql`insert into bookings (reference, kind, renter_id, start_date, end_date, guest_count, service_mode, pickup_mode, rental_term, status, base_amount_cents, total_amount_cents) values ('E2E-PRIVATE-001', 'custom', ${owner.id}, ${futureDate(170)}, ${futureDate(171)}, 1, 'with_driver', 'branch_pickup', 'short_term', 'payment_pending', 100000, 100000) returning id`;
    const [document] = await sql`insert into documents (user_id, booking_id, type, object_key, original_file_name, content_type, status) values (${owner.id}, ${booking.id}, 'valid_id', 'document/e2e/private.jpg', 'private.jpg', 'image/jpeg', 'verified') returning id`;
    const [payment] = await sql`insert into payments (booking_id, provider, amount_cents, currency, method, status) values (${booking.id}, 'gcash_manual', 100000, 'PHP', 'gcash_qr', 'pending') returning id`;
    const [receipt] = await sql`insert into payment_receipts (payment_id, uploaded_by, object_key, original_file_name, content_type, transaction_reference, payment_date, status) values (${payment.id}, ${owner.id}, 'payment-receipt/e2e/private.png', 'private-receipt.png', 'image/png', 'GCASH-E2E-PRIVATE', current_date, 'submitted') returning id`;

    await login(request, String(attacker.email), password);
    const deniedDocument = await request.get(`/api/documents/${document.id}/download`, { maxRedirects: 0 });
    const deniedReceipt = await request.get(`/api/payment-receipts/${receipt.id}/download`, { maxRedirects: 0 });
    expect(deniedDocument.status()).toBe(404);
    expect(deniedReceipt.status()).toBe(404);
  });

  test("password reset tokens expire and cannot be replayed", async ({ request }) => { const password = "E2EOriginal!2026"; const [user] = await sql`insert into users (email, password_hash, full_name, role, status, email_verified_at) values ('e2e-reset@example.test', ${await hash(password, 12)}, 'E2E Reset User', 'renter', 'active', now()) returning id`; const validToken = "e2e-valid-reset-token-000000000000000000000000"; const expiredToken = "e2e-expired-reset-token-0000000000000000000000"; const secret = process.env.SESSION_SECRET || "rent2go-local-development-only"; const digest = (value: string) => createHmac("sha256", secret).update(value).digest("hex"); const headers = { "x-forwarded-for": `198.18.${randomBytes(1)[0]}.${randomBytes(1)[0]}` }; await sql`insert into auth_tokens (user_id, purpose, token_hash, expires_at) values (${user.id}, 'password_reset', ${digest(validToken)}, now() + interval '30 minutes'), (${user.id}, 'password_reset', ${digest(expiredToken)}, now() - interval '1 minute')`; let response = await request.post("/api/auth/reset-password", { headers, data: { token: expiredToken, password: "E2ENewPassword!2026" } }); expect(response.status()).toBe(400); response = await request.post("/api/auth/reset-password", { headers, data: { token: validToken, password: "E2ENewPassword!2026" } }); expect(response.ok()).toBeTruthy(); response = await request.post("/api/auth/reset-password", { headers, data: { token: validToken, password: "E2EReplayPassword!2026" } }); expect(response.status()).toBe(400); });
});

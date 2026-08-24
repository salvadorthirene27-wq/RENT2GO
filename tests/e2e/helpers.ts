import type { APIRequestContext } from "@playwright/test";
import { neon } from "@neondatabase/serverless";

export const DEMO_PASSWORD = "Rent2GoDemo!2026";
export const sql = neon(process.env.DATABASE_URL!);

export async function login(request: APIRequestContext, email: string, password = DEMO_PASSWORD) {
  const response = await request.post("/api/auth/login", { data: { email, password } });
  if (!response.ok()) throw new Error(`Login failed for ${email}: ${response.status()} ${await response.text()}`);
  return response;
}

export function futureDate(days: number) { const date = new Date(); date.setUTCDate(date.getUTCDate() + days); return date.toISOString().slice(0, 10); }

export async function demoUser(email: string) { const [row] = await sql`select id, email, role from users where email = ${email} limit 1`; if (!row) throw new Error(`Missing demo user ${email}. Run pnpm db:seed:demo.`); return row as { id: string; email: string; role: string }; }

export async function cleanup(prefix = "E2E-") {
  const bookingRows = await sql`select id from bookings where reference like ${`${prefix}%`}`; const bookingIds = bookingRows.map((row) => String(row.id));
  for (const id of bookingIds) {
    await sql`delete from booking_handover_events where booking_id = ${id}`; await sql`delete from booking_comments where booking_id = ${id}`; await sql`delete from refunds where booking_id = ${id}`; await sql`delete from cancellation_requests where booking_id = ${id}`; await sql`delete from ledger_entries where booking_id = ${id}`; await sql`delete from payment_receipts where payment_id in (select id from payments where booking_id = ${id})`; await sql`delete from payments where booking_id = ${id}`; await sql`delete from agreements where booking_id = ${id}`; await sql`delete from condition_reports where booking_id = ${id}`; await sql`delete from documents where booking_id = ${id}`; await sql`delete from bookings where id = ${id}`;
  }
  const vehicles = await sql`select id from vehicles where slug like 'e2e-%'`; for (const row of vehicles) { const id = String(row.id); await sql`delete from gps_devices where vehicle_id = ${id}`; await sql`delete from vehicle_maintenance_records where vehicle_id = ${id}`; await sql`delete from catalog_rate_history where entity_type = 'vehicle' and entity_id = ${id}`; await sql`delete from vehicles where id = ${id}`; }
  const users = await sql`select id from users where email like 'e2e-%@example.test'`; for (const row of users) { const id = String(row.id); await sql`delete from sessions where user_id = ${id}`; await sql`delete from auth_tokens where user_id = ${id}`; await sql`delete from notifications where user_id = ${id}`; await sql`delete from notification_preferences where user_id = ${id}`; await sql`delete from documents where user_id = ${id}`; await sql`delete from privacy_requests where user_id = ${id}`; await sql`delete from users where id = ${id}`; }
  await sql`delete from provider_webhook_events where provider_event_id like 'evt_e2e_%'`;
}

export async function createVehicle(slug: string, ownerId?: string) { const [vehicle] = await sql`insert into vehicles (owner_id, ownership, name, slug, brand, model, year, category, plate_number, passenger_capacity, transmission, fuel_type, daily_rate_cents, security_deposit_cents, commission_basis_points, status, location, features, image_keys) values (${ownerId || null}, ${ownerId ? "consigned" : "agency"}, 'E2E Test Vehicle', ${slug}, 'Toyota', 'Test Unit', 2025, 'SUV', ${`E2E-${slug.slice(-6).toUpperCase()}`}, 7, 'Automatic', 'Diesel', 350000, 200000, 3000, 'available', 'Legazpi City', '[]'::jsonb, '[]'::jsonb) returning id, slug`; return vehicle as { id: string; slug: string }; }

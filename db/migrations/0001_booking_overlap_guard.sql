CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE "bookings"
  ADD CONSTRAINT "bookings_vehicle_no_overlap"
  EXCLUDE USING gist (
    "vehicle_id" WITH =,
    daterange("start_date", "end_date", '[]') WITH &&
  )
  WHERE (
    "vehicle_id" IS NOT NULL
    AND "status" IN (
      'pending_documents',
      'pending_approval',
      'payment_pending',
      'confirmed',
      'ready_for_release',
      'active',
      'return_review'
    )
  );
--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_dates_valid" CHECK ("end_date" >= "start_date");
--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_guest_count_positive" CHECK ("guest_count" > 0);
--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_amounts_nonnegative" CHECK (
  "base_amount_cents" >= 0
  AND "delivery_fee_cents" >= 0
  AND "security_deposit_cents" >= 0
  AND "discount_cents" >= 0
  AND "total_amount_cents" >= 0
);
--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_capacity_positive" CHECK ("passenger_capacity" > 0);
--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_rates_nonnegative" CHECK ("daily_rate_cents" >= 0 AND "security_deposit_cents" >= 0);
--> statement-breakpoint
ALTER TABLE "vehicles" ADD CONSTRAINT "vehicles_commission_valid" CHECK ("commission_basis_points" BETWEEN 0 AND 10000);
--> statement-breakpoint
ALTER TABLE "condition_reports" ADD CONSTRAINT "condition_fuel_valid" CHECK ("fuel_level_percent" IS NULL OR "fuel_level_percent" BETWEEN 0 AND 100);
--> statement-breakpoint
ALTER TABLE "gps_positions" ADD CONSTRAINT "gps_latitude_valid" CHECK ("latitude_e7" BETWEEN -900000000 AND 900000000);
--> statement-breakpoint
ALTER TABLE "gps_positions" ADD CONSTRAINT "gps_longitude_valid" CHECK ("longitude_e7" BETWEEN -1800000000 AND 1800000000);
--> statement-breakpoint
ALTER TABLE "withdrawal_requests" ADD CONSTRAINT "withdrawal_amount_positive" CHECK ("amount_cents" > 0);

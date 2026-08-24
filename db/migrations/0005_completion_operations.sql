DO $$ BEGIN
 CREATE TYPE "cancellation_status" AS ENUM('requested', 'approved', 'rejected', 'withdrawn');
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "refund_status" AS ENUM('pending', 'submitted', 'succeeded', 'failed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "maintenance_status" AS ENUM('scheduled', 'in_progress', 'completed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "privacy_request_status" AS ENUM('submitted', 'verified', 'in_review', 'approved', 'rejected', 'completed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "provider_event_status" AS ENUM('received', 'processed', 'ignored', 'failed');
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
ALTER TABLE "tour_packages" ADD COLUMN IF NOT EXISTS "itinerary" jsonb DEFAULT '[]'::jsonb NOT NULL;
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "driver_assigned_by" uuid;
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "driver_assigned_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "actual_released_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "actual_returned_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN IF NOT EXISTS "completed_at" timestamp with time zone;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "bookings" ADD CONSTRAINT "bookings_driver_assigned_by_users_id_fk" FOREIGN KEY ("driver_assigned_by") REFERENCES "public"."users"("id") ON DELETE set null;
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "failure_code" varchar(120);
--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "failure_message" text;
--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN IF NOT EXISTS "refunded_amount_cents" bigint DEFAULT 0 NOT NULL;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "booking_comments" (
 "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
 "booking_id" uuid NOT NULL,
 "author_id" uuid NOT NULL,
 "body" text NOT NULL,
 "is_internal" boolean DEFAULT true NOT NULL,
 "created_at" timestamp with time zone DEFAULT now() NOT NULL,
 "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
 CONSTRAINT "booking_comments_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE cascade,
 CONSTRAINT "booking_comments_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE restrict
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "booking_comments_booking_idx" ON "booking_comments" USING btree ("booking_id","created_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "booking_handover_events" (
 "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
 "booking_id" uuid NOT NULL,
 "event_type" varchar(60) NOT NULL,
 "actor_user_id" uuid,
 "condition_report_id" uuid,
 "location" varchar(240),
 "mileage_km" integer,
 "fuel_level_percent" integer,
 "notes" text,
 "occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
 "created_at" timestamp with time zone DEFAULT now() NOT NULL,
 CONSTRAINT "handover_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE cascade,
 CONSTRAINT "handover_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE set null,
 CONSTRAINT "handover_condition_report_id_condition_reports_id_fk" FOREIGN KEY ("condition_report_id") REFERENCES "public"."condition_reports"("id") ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "booking_handover_booking_time_idx" ON "booking_handover_events" USING btree ("booking_id","occurred_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "cancellation_requests" (
 "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
 "booking_id" uuid NOT NULL,
 "requested_by" uuid NOT NULL,
 "reason" text NOT NULL,
 "status" "cancellation_status" DEFAULT 'requested' NOT NULL,
 "policy_snapshot" jsonb NOT NULL,
 "refundable_amount_cents" bigint DEFAULT 0 NOT NULL,
 "decision_notes" text,
 "decided_by" uuid,
 "decided_at" timestamp with time zone,
 "created_at" timestamp with time zone DEFAULT now() NOT NULL,
 "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
 CONSTRAINT "cancellation_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE restrict,
 CONSTRAINT "cancellation_requested_by_users_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."users"("id") ON DELETE restrict,
 CONSTRAINT "cancellation_decided_by_users_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."users"("id") ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cancellation_booking_idx" ON "cancellation_requests" USING btree ("booking_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cancellation_status_idx" ON "cancellation_requests" USING btree ("status");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "cancellation_one_open_per_booking" ON "cancellation_requests" USING btree ("booking_id") WHERE "status" = 'requested';
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "refunds" (
 "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
 "booking_id" uuid NOT NULL,
 "payment_id" uuid NOT NULL,
 "cancellation_request_id" uuid,
 "amount_cents" bigint NOT NULL,
 "reason" text NOT NULL,
 "status" "refund_status" DEFAULT 'pending' NOT NULL,
 "provider_refund_id" varchar(160),
 "failure_reason" text,
 "raw_event" jsonb,
 "requested_by" uuid,
 "processed_at" timestamp with time zone,
 "created_at" timestamp with time zone DEFAULT now() NOT NULL,
 "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
 CONSTRAINT "refunds_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE restrict,
 CONSTRAINT "refunds_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE restrict,
 CONSTRAINT "refunds_cancellation_id_cancellation_id_fk" FOREIGN KEY ("cancellation_request_id") REFERENCES "public"."cancellation_requests"("id") ON DELETE set null,
 CONSTRAINT "refunds_requested_by_users_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."users"("id") ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "refunds_provider_refund_unique" ON "refunds" USING btree ("provider_refund_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "refunds_booking_idx" ON "refunds" USING btree ("booking_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "refunds_status_idx" ON "refunds" USING btree ("status");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "provider_webhook_events" (
 "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
 "provider" varchar(40) NOT NULL,
 "provider_event_id" varchar(180) NOT NULL,
 "event_type" varchar(120) NOT NULL,
 "payload_sha256" varchar(64) NOT NULL,
 "status" "provider_event_status" DEFAULT 'received' NOT NULL,
 "failure_reason" text,
 "received_at" timestamp with time zone DEFAULT now() NOT NULL,
 "processed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "provider_webhook_event_unique" ON "provider_webhook_events" USING btree ("provider","provider_event_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "provider_webhook_status_idx" ON "provider_webhook_events" USING btree ("status","received_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "gps_geofence_events" (
 "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
 "gps_device_id" uuid NOT NULL,
 "provider_event_id" varchar(120) NOT NULL,
 "event_type" varchar(60) NOT NULL,
 "geofence_name" varchar(160),
 "latitude_e7" integer,
 "longitude_e7" integer,
 "recorded_at" timestamp with time zone NOT NULL,
 "raw_payload" jsonb,
 "created_at" timestamp with time zone DEFAULT now() NOT NULL,
 CONSTRAINT "gps_geofence_device_id_gps_devices_id_fk" FOREIGN KEY ("gps_device_id") REFERENCES "public"."gps_devices"("id") ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "gps_geofence_provider_unique" ON "gps_geofence_events" USING btree ("gps_device_id","provider_event_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "gps_geofence_device_time_idx" ON "gps_geofence_events" USING btree ("gps_device_id","recorded_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "vehicle_maintenance_records" (
 "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
 "vehicle_id" uuid NOT NULL,
 "service_type" varchar(120) NOT NULL,
 "status" "maintenance_status" DEFAULT 'scheduled' NOT NULL,
 "scheduled_for" date NOT NULL,
 "completed_at" timestamp with time zone,
 "odometer_km" integer,
 "next_service_date" date,
 "next_service_odometer_km" integer,
 "cost_cents" bigint DEFAULT 0 NOT NULL,
 "provider_name" varchar(180),
 "notes" text,
 "created_by" uuid,
 "created_at" timestamp with time zone DEFAULT now() NOT NULL,
 "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
 CONSTRAINT "maintenance_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade,
 CONSTRAINT "maintenance_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "maintenance_vehicle_date_idx" ON "vehicle_maintenance_records" USING btree ("vehicle_id","scheduled_for");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "maintenance_status_idx" ON "vehicle_maintenance_records" USING btree ("status");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "catalog_rate_history" (
 "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
 "entity_type" varchar(30) NOT NULL,
 "entity_id" uuid NOT NULL,
 "rate_cents" bigint NOT NULL,
 "deposit_cents" bigint,
 "commission_basis_points" integer,
 "reason" text NOT NULL,
 "effective_at" timestamp with time zone DEFAULT now() NOT NULL,
 "changed_by" uuid,
 "created_at" timestamp with time zone DEFAULT now() NOT NULL,
 CONSTRAINT "catalog_rate_changed_by_users_id_fk" FOREIGN KEY ("changed_by") REFERENCES "public"."users"("id") ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "catalog_rate_entity_time_idx" ON "catalog_rate_history" USING btree ("entity_type","entity_id","effective_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "notification_preferences" (
 "user_id" uuid PRIMARY KEY NOT NULL,
 "email_enabled" boolean DEFAULT true NOT NULL,
 "email_categories" jsonb DEFAULT '["booking","document","payment","agreement","withdrawal","security"]'::jsonb NOT NULL,
 "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
 CONSTRAINT "notification_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "email_deliveries" (
 "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
 "user_id" uuid,
 "recipient" varchar(320) NOT NULL,
 "category" varchar(40) NOT NULL,
 "subject" varchar(240) NOT NULL,
 "provider_message_id" varchar(180),
 "status" varchar(40) DEFAULT 'queued' NOT NULL,
 "failure_reason" text,
 "sent_at" timestamp with time zone,
 "delivered_at" timestamp with time zone,
 "failed_at" timestamp with time zone,
 "created_at" timestamp with time zone DEFAULT now() NOT NULL,
 "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
 CONSTRAINT "email_deliveries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "email_provider_message_unique" ON "email_deliveries" USING btree ("provider_message_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "email_delivery_status_idx" ON "email_deliveries" USING btree ("status","created_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "privacy_requests" (
 "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
 "user_id" uuid NOT NULL,
 "request_type" varchar(40) NOT NULL,
 "status" "privacy_request_status" DEFAULT 'submitted' NOT NULL,
 "details" text,
 "verification_notes" text,
 "decision_notes" text,
 "handled_by" uuid,
 "completed_at" timestamp with time zone,
 "created_at" timestamp with time zone DEFAULT now() NOT NULL,
 "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
 CONSTRAINT "privacy_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict,
 CONSTRAINT "privacy_requests_handled_by_users_id_fk" FOREIGN KEY ("handled_by") REFERENCES "public"."users"("id") ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "privacy_request_user_idx" ON "privacy_requests" USING btree ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "privacy_request_status_idx" ON "privacy_requests" USING btree ("status","created_at");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "retention_policy_versions" (
 "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
 "version" integer NOT NULL,
 "policy" jsonb NOT NULL,
 "approval_reference" varchar(240) NOT NULL,
 "created_by" uuid,
 "created_at" timestamp with time zone DEFAULT now() NOT NULL,
 CONSTRAINT "retention_policy_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "retention_policy_version_unique" ON "retention_policy_versions" USING btree ("version");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "data_deletion_jobs" (
 "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
 "privacy_request_id" uuid NOT NULL,
 "user_id" uuid NOT NULL,
 "status" varchar(40) DEFAULT 'pending' NOT NULL,
 "object_keys" jsonb DEFAULT '[]'::jsonb NOT NULL,
 "deleted_object_count" integer DEFAULT 0 NOT NULL,
 "failure_reason" text,
 "approved_by" uuid,
 "approved_at" timestamp with time zone,
 "completed_at" timestamp with time zone,
 "created_at" timestamp with time zone DEFAULT now() NOT NULL,
 "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
 CONSTRAINT "deletion_jobs_privacy_request_id_privacy_requests_id_fk" FOREIGN KEY ("privacy_request_id") REFERENCES "public"."privacy_requests"("id") ON DELETE restrict,
 CONSTRAINT "deletion_jobs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict,
 CONSTRAINT "deletion_jobs_approved_by_users_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."users"("id") ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "deletion_job_privacy_request_unique" ON "data_deletion_jobs" USING btree ("privacy_request_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "deletion_job_status_idx" ON "data_deletion_jobs" USING btree ("status","created_at");

DO $$ BEGIN
 CREATE TYPE "payment_receipt_status" AS ENUM('submitted', 'approved', 'rejected');
EXCEPTION WHEN duplicate_object THEN null; END $$;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "payment_receipts" (
 "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
 "payment_id" uuid NOT NULL,
 "uploaded_by" uuid NOT NULL,
 "object_key" text NOT NULL,
 "original_file_name" text NOT NULL,
 "content_type" varchar(100) NOT NULL,
 "transaction_reference" varchar(120) NOT NULL,
 "payment_date" date NOT NULL,
 "status" "payment_receipt_status" DEFAULT 'submitted' NOT NULL,
 "review_notes" text,
 "reviewed_by" uuid,
 "reviewed_at" timestamp with time zone,
 "created_at" timestamp with time zone DEFAULT now() NOT NULL,
 "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
 CONSTRAINT "payment_receipts_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE restrict,
 CONSTRAINT "payment_receipts_uploaded_by_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."users"("id") ON DELETE restrict,
 CONSTRAINT "payment_receipts_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "payment_receipts_payment_idx" ON "payment_receipts" USING btree ("payment_id", "created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "payment_receipts_status_idx" ON "payment_receipts" USING btree ("status", "created_at");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "payment_receipts_object_key_unique" ON "payment_receipts" USING btree ("object_key");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "payment_receipts_one_submitted_per_payment" ON "payment_receipts" USING btree ("payment_id") WHERE "status" = 'submitted';
--> statement-breakpoint
ALTER TABLE "payments" ALTER COLUMN "provider" SET DEFAULT 'gcash_manual';
--> statement-breakpoint
UPDATE "payments"
SET "status" = 'expired',
    "failure_code" = 'provider_retired',
    "failure_message" = 'Online provider checkout was retired in favor of manual GCash receipt review.',
    "updated_at" = now()
WHERE "provider" = 'paymongo' AND "status" = 'pending';

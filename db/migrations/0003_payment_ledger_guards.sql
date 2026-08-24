CREATE UNIQUE INDEX "payments_one_pending_per_booking"
  ON "payments" ("booking_id")
  WHERE "status" = 'pending';
--> statement-breakpoint
CREATE UNIQUE INDEX "ledger_external_event_unique"
  ON "ledger_entries" (
    "external_reference",
    "type",
    COALESCE("user_id", '00000000-0000-0000-0000-000000000000'::uuid)
  )
  WHERE "external_reference" IS NOT NULL;

import {
  bigint,
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["super_admin", "admin", "cosigner", "renter"]);
export const userStatus = pgEnum("user_status", ["pending", "active", "suspended", "archived"]);
export const ownershipType = pgEnum("ownership_type", ["agency", "consigned", "partner"]);
export const vehicleStatus = pgEnum("vehicle_status", [
  "pending_approval",
  "available",
  "reserved",
  "rented",
  "maintenance",
  "inactive",
]);
export const bookingKind = pgEnum("booking_kind", ["vehicle", "tour", "custom"]);
export const bookingStatus = pgEnum("booking_status", [
  "draft",
  "pending_documents",
  "pending_approval",
  "payment_pending",
  "confirmed",
  "ready_for_release",
  "active",
  "return_review",
  "completed",
  "cancelled",
  "rejected",
]);
export const documentType = pgEnum("document_type", [
  "drivers_license",
  "valid_id",
  "or_cr",
  "barangay_clearance",
  "pnp_clearance",
  "nbi_clearance",
  "insurance",
  "other",
]);
export const verificationStatus = pgEnum("verification_status", [
  "uploaded",
  "ocr_processed",
  "needs_review",
  "verified",
  "rejected",
]);
export const agreementStatus = pgEnum("agreement_status", ["draft", "sent", "signed", "voided"]);
export const conditionPhase = pgEnum("condition_phase", ["pre_rental", "post_rental"]);
export const paymentStatus = pgEnum("payment_status", [
  "pending",
  "paid",
  "failed",
  "expired",
  "refunded",
  "partially_refunded",
]);
export const paymentReceiptStatus = pgEnum("payment_receipt_status", ["submitted", "approved", "rejected"]);
export const ledgerEntryType = pgEnum("ledger_entry_type", [
  "rental_charge",
  "deposit",
  "agency_commission",
  "cosigner_earning",
  "delivery_fee",
  "damage_charge",
  "refund",
  "payout",
  "adjustment",
]);
export const withdrawalStatus = pgEnum("withdrawal_status", [
  "requested",
  "approved",
  "processing",
  "paid",
  "rejected",
]);
export const cancellationStatus = pgEnum("cancellation_status", ["requested", "approved", "rejected", "withdrawn"]);
export const refundStatus = pgEnum("refund_status", ["pending", "submitted", "succeeded", "failed", "cancelled"]);
export const maintenanceStatus = pgEnum("maintenance_status", ["scheduled", "in_progress", "completed", "cancelled"]);
export const privacyRequestStatus = pgEnum("privacy_request_status", ["submitted", "verified", "in_review", "approved", "rejected", "completed", "cancelled"]);
export const providerEventStatus = pgEnum("provider_event_status", ["received", "processed", "ignored", "failed"]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: varchar("email", { length: 320 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    fullName: varchar("full_name", { length: 160 }).notNull(),
    phone: varchar("phone", { length: 40 }),
    role: userRole("role").notNull().default("renter"),
    status: userStatus("status").notNull().default("pending"),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    privacyConsentAt: timestamp("privacy_consent_at", { withTimezone: true }),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("users_email_unique").on(table.email), index("users_role_idx").on(table.role)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 128 }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    ipHash: varchar("ip_hash", { length: 128 }),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("sessions_token_hash_unique").on(table.tokenHash), index("sessions_user_idx").on(table.userId)],
);

export const authTokens = pgTable(
  "auth_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    purpose: varchar("purpose", { length: 40 }).notNull(),
    tokenHash: varchar("token_hash", { length: 128 }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("auth_tokens_hash_unique").on(table.tokenHash), index("auth_tokens_user_idx").on(table.userId)],
);

export const drivers = pgTable(
  "drivers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fullName: varchar("full_name", { length: 160 }).notNull(),
    phone: varchar("phone", { length: 40 }).notNull(),
    licenseNumber: varchar("license_number", { length: 80 }),
    status: varchar("status", { length: 30 }).notNull().default("on_call"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("drivers_status_idx").on(table.status)],
);

export const vehicles = pgTable(
  "vehicles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id").references(() => users.id, { onDelete: "set null" }),
    ownership: ownershipType("ownership").notNull().default("agency"),
    name: varchar("name", { length: 160 }).notNull(),
    slug: varchar("slug", { length: 180 }).notNull(),
    brand: varchar("brand", { length: 80 }).notNull(),
    model: varchar("model", { length: 100 }).notNull(),
    year: integer("year").notNull(),
    category: varchar("category", { length: 40 }).notNull(),
    plateNumber: varchar("plate_number", { length: 32 }),
    passengerCapacity: integer("passenger_capacity").notNull(),
    transmission: varchar("transmission", { length: 30 }),
    fuelType: varchar("fuel_type", { length: 30 }),
    dailyRateCents: bigint("daily_rate_cents", { mode: "number" }).notNull(),
    securityDepositCents: bigint("security_deposit_cents", { mode: "number" }).notNull().default(0),
    commissionBasisPoints: integer("commission_basis_points").notNull().default(3000),
    status: vehicleStatus("status").notNull().default("pending_approval"),
    location: varchar("location", { length: 160 }).notNull().default("Legazpi City, Albay"),
    mileageKm: integer("mileage_km").notNull().default(0),
    features: jsonb("features").$type<string[]>().notNull().default([]),
    imageKeys: jsonb("image_keys").$type<string[]>().notNull().default([]),
    coverImage: text("cover_image"),
    approvedBy: uuid("approved_by").references(() => users.id, { onDelete: "set null" }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("vehicles_plate_unique").on(table.plateNumber),
    uniqueIndex("vehicles_slug_unique").on(table.slug),
    index("vehicles_status_idx").on(table.status),
    index("vehicles_owner_idx").on(table.ownerId),
  ],
);

export const tourPackages = pgTable(
  "tour_packages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 180 }).notNull(),
    slug: varchar("slug", { length: 180 }).notNull(),
    location: varchar("location", { length: 180 }).notNull(),
    description: text("description").notNull(),
    durationDays: integer("duration_days").notNull().default(1),
    pricePerPersonCents: bigint("price_per_person_cents", { mode: "number" }).notNull(),
    minimumGuests: integer("minimum_guests").notNull().default(1),
    maximumGuests: integer("maximum_guests"),
    seasonalStartMonth: integer("seasonal_start_month"),
    seasonalEndMonth: integer("seasonal_end_month"),
    inclusions: jsonb("inclusions").$type<string[]>().notNull().default([]),
    itinerary: jsonb("itinerary").$type<Array<{ day: number; title: string; description: string }>>().notNull().default([]),
    imageKeys: jsonb("image_keys").$type<string[]>().notNull().default([]),
    coverImage: text("cover_image"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("tour_packages_slug_unique").on(table.slug), index("tour_packages_active_idx").on(table.isActive)],
);

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: varchar("reference", { length: 32 }).notNull(),
    kind: bookingKind("kind").notNull().default("vehicle"),
    renterId: uuid("renter_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    vehicleId: uuid("vehicle_id").references(() => vehicles.id, { onDelete: "restrict" }),
    tourPackageId: uuid("tour_package_id").references(() => tourPackages.id, { onDelete: "restrict" }),
    driverId: uuid("driver_id").references(() => drivers.id, { onDelete: "set null" }),
    startDate: date("start_date", { mode: "string" }).notNull(),
    endDate: date("end_date", { mode: "string" }).notNull(),
    guestCount: integer("guest_count").notNull().default(1),
    serviceMode: varchar("service_mode", { length: 30 }).notNull().default("self_drive"),
    pickupMode: varchar("pickup_mode", { length: 30 }).notNull().default("branch_pickup"),
    pickupAddress: text("pickup_address"),
    returnAddress: text("return_address"),
    rentalTerm: varchar("rental_term", { length: 20 }).notNull().default("short_term"),
    status: bookingStatus("status").notNull().default("pending_documents"),
    baseAmountCents: bigint("base_amount_cents", { mode: "number" }).notNull(),
    deliveryFeeCents: bigint("delivery_fee_cents", { mode: "number" }).notNull().default(0),
    securityDepositCents: bigint("security_deposit_cents", { mode: "number" }).notNull().default(0),
    discountCents: bigint("discount_cents", { mode: "number" }).notNull().default(0),
    totalAmountCents: bigint("total_amount_cents", { mode: "number" }).notNull(),
    specialRequests: text("special_requests"),
    approvedBy: uuid("approved_by").references(() => users.id, { onDelete: "set null" }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    rejectionReason: text("rejection_reason"),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    cancellationReason: text("cancellation_reason"),
    driverAssignedBy: uuid("driver_assigned_by").references(() => users.id, { onDelete: "set null" }),
    driverAssignedAt: timestamp("driver_assigned_at", { withTimezone: true }),
    actualReleasedAt: timestamp("actual_released_at", { withTimezone: true }),
    actualReturnedAt: timestamp("actual_returned_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("bookings_reference_unique").on(table.reference),
    index("bookings_renter_idx").on(table.renterId),
    index("bookings_vehicle_dates_idx").on(table.vehicleId, table.startDate, table.endDate),
    index("bookings_status_idx").on(table.status),
  ],
);

export const bookingComments = pgTable(
  "booking_comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
    authorId: uuid("author_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    body: text("body").notNull(),
    isInternal: boolean("is_internal").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("booking_comments_booking_idx").on(table.bookingId, table.createdAt)],
);

export const bookingHandoverEvents = pgTable(
  "booking_handover_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
    eventType: varchar("event_type", { length: 60 }).notNull(),
    actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    conditionReportId: uuid("condition_report_id"),
    location: varchar("location", { length: 240 }),
    mileageKm: integer("mileage_km"),
    fuelLevelPercent: integer("fuel_level_percent"),
    notes: text("notes"),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("booking_handover_booking_time_idx").on(table.bookingId, table.occurredAt)],
);

export const cancellationRequests = pgTable(
  "cancellation_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "restrict" }),
    requestedBy: uuid("requested_by").notNull().references(() => users.id, { onDelete: "restrict" }),
    reason: text("reason").notNull(),
    status: cancellationStatus("status").notNull().default("requested"),
    policySnapshot: jsonb("policy_snapshot").$type<Record<string, unknown>>().notNull(),
    refundableAmountCents: bigint("refundable_amount_cents", { mode: "number" }).notNull().default(0),
    decisionNotes: text("decision_notes"),
    decidedBy: uuid("decided_by").references(() => users.id, { onDelete: "set null" }),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("cancellation_booking_idx").on(table.bookingId), index("cancellation_status_idx").on(table.status)],
);

export const documents = pgTable(
  "documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    vehicleId: uuid("vehicle_id").references(() => vehicles.id, { onDelete: "cascade" }),
    bookingId: uuid("booking_id").references(() => bookings.id, { onDelete: "cascade" }),
    type: documentType("type").notNull(),
    objectKey: text("object_key").notNull(),
    originalFileName: text("original_file_name").notNull(),
    contentType: varchar("content_type", { length: 100 }).notNull(),
    sha256: varchar("sha256", { length: 64 }),
    status: verificationStatus("status").notNull().default("uploaded"),
    extractedData: jsonb("extracted_data").$type<Record<string, unknown>>(),
    ocrConfidence: integer("ocr_confidence"),
    expiresOn: date("expires_on", { mode: "string" }),
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewNotes: text("review_notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("documents_user_idx").on(table.userId),
    index("documents_booking_idx").on(table.bookingId),
    index("documents_status_idx").on(table.status),
  ],
);

export const agreements = pgTable(
  "agreements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
    templateVersion: varchar("template_version", { length: 40 }).notNull(),
    status: agreementStatus("status").notNull().default("draft"),
    unsignedObjectKey: text("unsigned_object_key"),
    signedObjectKey: text("signed_object_key"),
    documentSha256: varchar("document_sha256", { length: 64 }),
    signatureObjectKey: text("signature_object_key"),
    signerName: varchar("signer_name", { length: 160 }),
    signerUserId: uuid("signer_user_id").references(() => users.id, { onDelete: "set null" }),
    signerIpHash: varchar("signer_ip_hash", { length: 128 }),
    signerUserAgent: text("signer_user_agent"),
    consentText: text("consent_text"),
    signedAt: timestamp("signed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("agreements_booking_unique").on(table.bookingId)],
);

export const conditionReports = pgTable(
  "condition_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
    phase: conditionPhase("phase").notNull(),
    submittedBy: uuid("submitted_by").notNull().references(() => users.id, { onDelete: "restrict" }),
    mileageKm: integer("mileage_km").notNull(),
    fuelLevelPercent: integer("fuel_level_percent"),
    checklist: jsonb("checklist").$type<Record<string, boolean>>().notNull().default({}),
    photoKeys: jsonb("photo_keys").$type<string[]>().notNull().default([]),
    notes: text("notes"),
    damageReported: boolean("damage_reported").notNull().default(false),
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("condition_reports_booking_phase_unique").on(table.bookingId, table.phase),
    index("condition_reports_booking_idx").on(table.bookingId),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "restrict" }),
    provider: varchar("provider", { length: 40 }).notNull().default("gcash_manual"),
    providerSessionId: varchar("provider_session_id", { length: 160 }),
    providerPaymentId: varchar("provider_payment_id", { length: 160 }),
    checkoutUrl: text("checkout_url"),
    amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
    currency: varchar("currency", { length: 3 }).notNull().default("PHP"),
    method: varchar("method", { length: 40 }),
    status: paymentStatus("status").notNull().default("pending"),
    rawEvent: jsonb("raw_event").$type<Record<string, unknown>>(),
    failureCode: varchar("failure_code", { length: 120 }),
    failureMessage: text("failure_message"),
    refundedAmountCents: bigint("refunded_amount_cents", { mode: "number" }).notNull().default(0),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("payments_provider_session_unique").on(table.providerSessionId),
    index("payments_booking_idx").on(table.bookingId),
    index("payments_status_idx").on(table.status),
  ],
);

export const paymentReceipts = pgTable(
  "payment_receipts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    paymentId: uuid("payment_id").notNull().references(() => payments.id, { onDelete: "restrict" }),
    uploadedBy: uuid("uploaded_by").notNull().references(() => users.id, { onDelete: "restrict" }),
    objectKey: text("object_key").notNull(),
    originalFileName: text("original_file_name").notNull(),
    contentType: varchar("content_type", { length: 100 }).notNull(),
    transactionReference: varchar("transaction_reference", { length: 120 }).notNull(),
    paymentDate: date("payment_date", { mode: "string" }).notNull(),
    status: paymentReceiptStatus("status").notNull().default("submitted"),
    reviewNotes: text("review_notes"),
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("payment_receipts_payment_idx").on(table.paymentId, table.createdAt),
    index("payment_receipts_status_idx").on(table.status, table.createdAt),
    uniqueIndex("payment_receipts_object_key_unique").on(table.objectKey),
  ],
);

export const refunds = pgTable(
  "refunds",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id").notNull().references(() => bookings.id, { onDelete: "restrict" }),
    paymentId: uuid("payment_id").notNull().references(() => payments.id, { onDelete: "restrict" }),
    cancellationRequestId: uuid("cancellation_request_id").references(() => cancellationRequests.id, { onDelete: "set null" }),
    amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
    reason: text("reason").notNull(),
    status: refundStatus("status").notNull().default("pending"),
    providerRefundId: varchar("provider_refund_id", { length: 160 }),
    failureReason: text("failure_reason"),
    rawEvent: jsonb("raw_event").$type<Record<string, unknown>>(),
    requestedBy: uuid("requested_by").references(() => users.id, { onDelete: "set null" }),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("refunds_provider_refund_unique").on(table.providerRefundId), index("refunds_booking_idx").on(table.bookingId), index("refunds_status_idx").on(table.status)],
);

export const providerWebhookEvents = pgTable(
  "provider_webhook_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    provider: varchar("provider", { length: 40 }).notNull(),
    providerEventId: varchar("provider_event_id", { length: 180 }).notNull(),
    eventType: varchar("event_type", { length: 120 }).notNull(),
    payloadSha256: varchar("payload_sha256", { length: 64 }).notNull(),
    status: providerEventStatus("status").notNull().default("received"),
    failureReason: text("failure_reason"),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
  },
  (table) => [uniqueIndex("provider_webhook_event_unique").on(table.provider, table.providerEventId), index("provider_webhook_status_idx").on(table.status, table.receivedAt)],
);

export const ledgerEntries = pgTable(
  "ledger_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id").references(() => bookings.id, { onDelete: "restrict" }),
    vehicleId: uuid("vehicle_id").references(() => vehicles.id, { onDelete: "restrict" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "restrict" }),
    type: ledgerEntryType("type").notNull(),
    amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
    description: text("description").notNull(),
    externalReference: varchar("external_reference", { length: 160 }),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("ledger_booking_idx").on(table.bookingId),
    index("ledger_user_idx").on(table.userId),
    index("ledger_occurred_idx").on(table.occurredAt),
  ],
);

export const withdrawalRequests = pgTable(
  "withdrawal_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cosignerId: uuid("cosigner_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
    payoutMethod: varchar("payout_method", { length: 40 }).notNull(),
    payoutAccountMasked: varchar("payout_account_masked", { length: 100 }).notNull(),
    status: withdrawalStatus("status").notNull().default("requested"),
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    payoutReference: varchar("payout_reference", { length: 160 }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("withdrawal_cosigner_idx").on(table.cosignerId), index("withdrawal_status_idx").on(table.status)],
);

export const gpsDevices = pgTable(
  "gps_devices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    vehicleId: uuid("vehicle_id").notNull().references(() => vehicles.id, { onDelete: "cascade" }),
    provider: varchar("provider", { length: 40 }).notNull().default("traccar"),
    providerDeviceId: varchar("provider_device_id", { length: 120 }).notNull(),
    label: varchar("label", { length: 120 }),
    protocol: varchar("protocol", { length: 80 }),
    commandsEnabled: boolean("commands_enabled").notNull().default(false),
    lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("gps_devices_vehicle_unique").on(table.vehicleId),
    uniqueIndex("gps_devices_provider_id_unique").on(table.provider, table.providerDeviceId),
  ],
);

export const gpsPositions = pgTable(
  "gps_positions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    gpsDeviceId: uuid("gps_device_id").notNull().references(() => gpsDevices.id, { onDelete: "cascade" }),
    providerPositionId: varchar("provider_position_id", { length: 120 }),
    latitudeE7: integer("latitude_e7").notNull(),
    longitudeE7: integer("longitude_e7").notNull(),
    speedKph: integer("speed_kph"),
    courseDegrees: integer("course_degrees"),
    ignition: boolean("ignition"),
    recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull(),
    rawPayload: jsonb("raw_payload").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("gps_positions_device_time_idx").on(table.gpsDeviceId, table.recordedAt), uniqueIndex("gps_positions_provider_unique").on(table.gpsDeviceId, table.providerPositionId)],
);

export const gpsGeofenceEvents = pgTable(
  "gps_geofence_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    gpsDeviceId: uuid("gps_device_id").notNull().references(() => gpsDevices.id, { onDelete: "cascade" }),
    providerEventId: varchar("provider_event_id", { length: 120 }).notNull(),
    eventType: varchar("event_type", { length: 60 }).notNull(),
    geofenceName: varchar("geofence_name", { length: 160 }),
    latitudeE7: integer("latitude_e7"),
    longitudeE7: integer("longitude_e7"),
    recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull(),
    rawPayload: jsonb("raw_payload").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("gps_geofence_provider_unique").on(table.gpsDeviceId, table.providerEventId), index("gps_geofence_device_time_idx").on(table.gpsDeviceId, table.recordedAt)],
);

export const vehicleMaintenanceRecords = pgTable(
  "vehicle_maintenance_records",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    vehicleId: uuid("vehicle_id").notNull().references(() => vehicles.id, { onDelete: "cascade" }),
    serviceType: varchar("service_type", { length: 120 }).notNull(),
    status: maintenanceStatus("status").notNull().default("scheduled"),
    scheduledFor: date("scheduled_for", { mode: "string" }).notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    odometerKm: integer("odometer_km"),
    nextServiceDate: date("next_service_date", { mode: "string" }),
    nextServiceOdometerKm: integer("next_service_odometer_km"),
    costCents: bigint("cost_cents", { mode: "number" }).notNull().default(0),
    providerName: varchar("provider_name", { length: 180 }),
    notes: text("notes"),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("maintenance_vehicle_date_idx").on(table.vehicleId, table.scheduledFor), index("maintenance_status_idx").on(table.status)],
);

export const catalogRateHistory = pgTable(
  "catalog_rate_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    entityType: varchar("entity_type", { length: 30 }).notNull(),
    entityId: uuid("entity_id").notNull(),
    rateCents: bigint("rate_cents", { mode: "number" }).notNull(),
    depositCents: bigint("deposit_cents", { mode: "number" }),
    commissionBasisPoints: integer("commission_basis_points"),
    reason: text("reason").notNull(),
    effectiveAt: timestamp("effective_at", { withTimezone: true }).notNull().defaultNow(),
    changedBy: uuid("changed_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("catalog_rate_entity_time_idx").on(table.entityType, table.entityId, table.effectiveAt)],
);

export const recommendationEvents = pgTable(
  "recommendation_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    inputs: jsonb("inputs").$type<Record<string, unknown>>().notNull(),
    results: jsonb("results").$type<Array<Record<string, unknown>>>().notNull(),
    selectedVehicleId: uuid("selected_vehicle_id").references(() => vehicles.id, { onDelete: "set null" }),
    selectedTourId: uuid("selected_tour_id").references(() => tourPackages.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("recommendation_user_idx").on(table.userId)],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    action: varchar("action", { length: 120 }).notNull(),
    entityType: varchar("entity_type", { length: 80 }).notNull(),
    entityId: varchar("entity_id", { length: 120 }),
    before: jsonb("before").$type<Record<string, unknown>>(),
    after: jsonb("after").$type<Record<string, unknown>>(),
    ipHash: varchar("ip_hash", { length: 128 }),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("audit_entity_idx").on(table.entityType, table.entityId), index("audit_created_idx").on(table.createdAt)],
);

export const systemSettings = pgTable(
  "system_settings",
  {
    key: varchar("key", { length: 120 }).primaryKey(),
    value: jsonb("value").$type<Record<string, unknown>>().notNull(),
    description: text("description"),
    isSecret: boolean("is_secret").notNull().default(false),
    updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("system_settings_secret_idx").on(table.isSecret)],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    category: varchar("category", { length: 40 }).notNull(),
    title: varchar("title", { length: 180 }).notNull(),
    message: text("message").notNull(),
    href: text("href"),
    entityType: varchar("entity_type", { length: 80 }),
    entityId: varchar("entity_id", { length: 120 }),
    dedupeKey: varchar("dedupe_key", { length: 240 }).notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("notifications_user_dedupe_unique").on(table.userId, table.dedupeKey), index("notifications_user_read_idx").on(table.userId, table.readAt), index("notifications_created_idx").on(table.createdAt)],
);

export const notificationPreferences = pgTable(
  "notification_preferences",
  {
    userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
    emailEnabled: boolean("email_enabled").notNull().default(true),
    emailCategories: jsonb("email_categories").$type<string[]>().notNull().default(["booking", "document", "payment", "agreement", "withdrawal", "security"]),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
);

export const emailDeliveries = pgTable(
  "email_deliveries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    recipient: varchar("recipient", { length: 320 }).notNull(),
    category: varchar("category", { length: 40 }).notNull(),
    subject: varchar("subject", { length: 240 }).notNull(),
    providerMessageId: varchar("provider_message_id", { length: 180 }),
    status: varchar("status", { length: 40 }).notNull().default("queued"),
    failureReason: text("failure_reason"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    failedAt: timestamp("failed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("email_provider_message_unique").on(table.providerMessageId), index("email_delivery_status_idx").on(table.status, table.createdAt)],
);

export const privacyRequests = pgTable(
  "privacy_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    requestType: varchar("request_type", { length: 40 }).notNull(),
    status: privacyRequestStatus("status").notNull().default("submitted"),
    details: text("details"),
    verificationNotes: text("verification_notes"),
    decisionNotes: text("decision_notes"),
    handledBy: uuid("handled_by").references(() => users.id, { onDelete: "set null" }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("privacy_request_user_idx").on(table.userId), index("privacy_request_status_idx").on(table.status, table.createdAt)],
);

export const retentionPolicyVersions = pgTable(
  "retention_policy_versions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    version: integer("version").notNull(),
    policy: jsonb("policy").$type<Record<string, unknown>>().notNull(),
    approvalReference: varchar("approval_reference", { length: 240 }).notNull(),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("retention_policy_version_unique").on(table.version)],
);

export const dataDeletionJobs = pgTable(
  "data_deletion_jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    privacyRequestId: uuid("privacy_request_id").notNull().references(() => privacyRequests.id, { onDelete: "restrict" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    status: varchar("status", { length: 40 }).notNull().default("pending"),
    objectKeys: jsonb("object_keys").$type<string[]>().notNull().default([]),
    deletedObjectCount: integer("deleted_object_count").notNull().default(0),
    failureReason: text("failure_reason"),
    approvedBy: uuid("approved_by").references(() => users.id, { onDelete: "set null" }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("deletion_job_privacy_request_unique").on(table.privacyRequestId), index("deletion_job_status_idx").on(table.status, table.createdAt)],
);

export const rateLimitBuckets = pgTable(
  "rate_limit_buckets",
  {
    keyHash: varchar("key_hash", { length: 128 }).primaryKey(),
    action: varchar("action", { length: 80 }).notNull(),
    hits: integer("hits").notNull().default(1),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("rate_limit_expiry_idx").on(table.expiresAt)],
);

export type User = typeof users.$inferSelect;
export type Vehicle = typeof vehicles.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type TourPackage = typeof tourPackages.$inferSelect;

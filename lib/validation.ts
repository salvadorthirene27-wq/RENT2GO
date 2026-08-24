import { z } from "zod";

export const emailSchema = z.string().trim().email().max(320).transform((value) => value.toLowerCase());

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(160),
  email: emailSchema,
  phone: z.string().trim().min(7).max(40),
  password: z.string().min(10).max(128),
  accountType: z.enum(["renter", "cosigner"]).default("renter"),
  privacyConsent: z.literal(true),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

export const driverSchema = z.object({ fullName: z.string().trim().min(2).max(160), phone: z.string().trim().min(7).max(40), licenseNumber: z.string().trim().max(80).optional(), status: z.enum(["available", "on_call", "on_leave", "inactive"]), notes: z.string().trim().max(2000).optional() });

export const maintenanceSchema = z.object({ vehicleId: z.uuid(), serviceType: z.string().trim().min(2).max(120), status: z.enum(["scheduled", "in_progress", "completed", "cancelled"]), scheduledFor: z.iso.date(), odometerKm: z.number().int().min(0).nullable(), nextServiceDate: z.iso.date().nullable(), nextServiceOdometerKm: z.number().int().min(0).nullable(), costCents: z.number().int().min(0).max(100_000_000), providerName: z.string().trim().max(180).optional(), notes: z.string().trim().max(3000).optional() });

const publicAssetPath = z.string().trim().max(500).refine(
  (value) => value === "" || value.startsWith("/"),
  "Use a public asset path beginning with /.",
);

export const vehicleCatalogSchema = z.object({
  name: z.string().trim().min(2).max(160),
  brand: z.string().trim().min(2).max(80),
  model: z.string().trim().min(1).max(100),
  year: z.number().int().min(1990).max(new Date().getFullYear() + 1),
  category: z.string().trim().min(2).max(40),
  plateNumber: z.string().trim().min(3).max(32),
  passengerCapacity: z.number().int().min(1).max(60),
  transmission: z.string().trim().max(30).optional(),
  fuelType: z.string().trim().max(30).optional(),
  dailyRateCents: z.number().int().min(50_000).max(10_000_000),
  securityDepositCents: z.number().int().min(0).max(50_000_000),
  commissionBasisPoints: z.number().int().min(0).max(10_000).default(3000),
  location: z.string().trim().min(2).max(160).default("Legazpi City, Albay"),
  mileageKm: z.number().int().min(0).max(5_000_000).default(0),
  features: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
  coverImage: publicAssetPath.optional(),
  status: z.enum(["pending_approval", "available", "maintenance", "inactive"]).optional(),
});

export const tourCatalogSchema = z.object({
  name: z.string().trim().min(2).max(180),
  slug: z.string().trim().min(2).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase words separated by hyphens."),
  location: z.string().trim().min(2).max(180),
  description: z.string().trim().min(20).max(4000),
  durationDays: z.number().int().min(1).max(60),
  pricePerPersonCents: z.number().int().min(10_000).max(50_000_000),
  minimumGuests: z.number().int().min(1).max(60),
  maximumGuests: z.number().int().min(1).max(100).nullable(),
  seasonalStartMonth: z.number().int().min(1).max(12).nullable(),
  seasonalEndMonth: z.number().int().min(1).max(12).nullable(),
  inclusions: z.array(z.string().trim().min(1).max(160)).max(30).default([]),
  itinerary: z.array(z.object({ day: z.number().int().min(1).max(60), title: z.string().trim().min(2).max(160), description: z.string().trim().min(2).max(1000) })).max(60).default([]),
  coverImage: publicAssetPath.optional(),
  isActive: z.boolean().default(true),
}).superRefine((value, context) => {
  if (value.maximumGuests !== null && value.maximumGuests < value.minimumGuests) {
    context.addIssue({ code: "custom", path: ["maximumGuests"], message: "Maximum guests cannot be below the minimum." });
  }
  if ((value.seasonalStartMonth === null) !== (value.seasonalEndMonth === null)) {
    context.addIssue({ code: "custom", path: ["seasonalStartMonth"], message: "Provide both seasonal months or leave both blank." });
  }
});

export const bookingRequestSchema = z.object({
  kind: z.enum(["vehicle", "tour", "custom"]),
  itemId: z.string().trim().min(1).max(180).optional(),
  startDate: z.iso.date(),
  endDate: z.iso.date(),
  guestCount: z.coerce.number().int().min(1).max(60),
  serviceMode: z.enum(["self_drive", "with_driver"]),
  pickupMode: z.enum(["branch_pickup", "delivery"]),
  pickupAddress: z.string().trim().max(500).optional(),
  returnAddress: z.string().trim().max(500).optional(),
  rentalTerm: z.enum(["short_term", "long_term"]),
  specialRequests: z.string().trim().max(2000).optional(),
}).superRefine((value, context) => {
  if (value.endDate < value.startDate) context.addIssue({ code: "custom", path: ["endDate"], message: "End date cannot be before the start date." });
  if (value.startDate < new Date().toISOString().slice(0, 10)) context.addIssue({ code: "custom", path: ["startDate"], message: "Start date cannot be in the past." });
  if (value.pickupMode === "delivery" && !value.pickupAddress) context.addIssue({ code: "custom", path: ["pickupAddress"], message: "Enter a delivery address." });
  if (value.kind !== "custom" && !value.itemId) context.addIssue({ code: "custom", path: ["itemId"], message: "Choose a vehicle or tour." });
});

export function issueMessage(error: z.ZodError) {
  return error.issues[0]?.message ?? "Please review the submitted information.";
}

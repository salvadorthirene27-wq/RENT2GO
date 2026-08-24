import { hash } from "bcryptjs";
import { getDb } from "./index";
import { systemSettings, tourPackages, users, vehicles } from "./schema";
import { BUSINESS, FEATURED_TOURS, FEATURED_VEHICLES } from "../lib/catalog";

async function seed() {
  const email = process.env.SEED_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_SUPER_ADMIN_PASSWORD;
  if (!email || !password || password.length < 12 || password === "change-this-before-seeding") throw new Error("Set SEED_SUPER_ADMIN_EMAIL and a unique SEED_SUPER_ADMIN_PASSWORD of at least 12 characters before seeding.");
  const db = getDb();
  await db.insert(users).values({ email, passwordHash: await hash(password, 12), fullName: "Rent2Go Super Administrator", role: "super_admin", status: "active", emailVerifiedAt: new Date(), privacyConsentAt: new Date() }).onConflictDoUpdate({ target: users.email, set: { role: "super_admin", status: "active", updatedAt: new Date() } });

  for (const vehicle of FEATURED_VEHICLES) {
    await db.insert(vehicles).values({ name: vehicle.name, slug: vehicle.id, brand: vehicle.brand, model: vehicle.name, year: vehicle.year, category: vehicle.category, passengerCapacity: vehicle.capacity, dailyRateCents: vehicle.rateCents, securityDepositCents: 0, ownership: "agency", status: "available", features: vehicle.features, coverImage: vehicle.image, location: "Legazpi City, Albay" }).onConflictDoUpdate({ target: vehicles.slug, set: { name: vehicle.name, brand: vehicle.brand, model: vehicle.name, year: vehicle.year, category: vehicle.category, passengerCapacity: vehicle.capacity, dailyRateCents: vehicle.rateCents, features: vehicle.features, coverImage: vehicle.image, updatedAt: new Date() } });
  }

  for (const tour of FEATURED_TOURS) {
    await db.insert(tourPackages).values({ name: tour.name, slug: tour.slug, location: tour.location, description: tour.description, durationDays: 1, pricePerPersonCents: tour.priceCents, inclusions: tour.inclusions, coverImage: tour.image, isActive: true }).onConflictDoUpdate({ target: tourPackages.slug, set: { name: tour.name, location: tour.location, description: tour.description, pricePerPersonCents: tour.priceCents, inclusions: tour.inclusions, coverImage: tour.image, isActive: true, updatedAt: new Date() } });
  }

  const settings = [
    { key: "business_profile", value: BUSINESS, description: "Client-approved contact and service profile." },
    { key: "booking_rules", value: { shortTerm: { validIdCount: 2, fullPaymentRequired: true, securityDepositRequired: true }, longTermAdditionalDocuments: ["barangay_clearance", "pnp_clearance", "nbi_clearance"] }, description: "Initial rules transcribed from the VSME interview; client approval is required before production." },
    { key: "agreement_template", value: { version: "rent2go-operational-v1", clientApproved: false }, description: "Agreement governance marker. Set clientApproved only after VSME/legal review." },
    { key: "privacy_retention", value: { clientApproved: false, documentRetentionDays: null }, description: "Retention must be approved before production and must not be guessed by the software." },
  ];
  for (const setting of settings) await db.insert(systemSettings).values(setting).onConflictDoUpdate({ target: systemSettings.key, set: { value: setting.value, description: setting.description, updatedAt: new Date() } });
  console.info(`Seed complete: administrator ${email}, ${FEATURED_VEHICLES.length} catalog vehicles, ${FEATURED_TOURS.length} tour packages.`);
}

seed().catch((error) => { console.error(error); process.exitCode = 1; });

import { hash } from "bcryptjs";
import { and, eq } from "drizzle-orm";

import { getDb } from "./index";
import {
  auditLogs,
  bookings,
  ledgerEntries,
  notifications,
  payments,
  users,
  vehicles,
  withdrawalRequests,
} from "./schema";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "../lib/demo-accounts";

function isoDate(daysFromNow: number) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysFromNow);
  return date.toISOString().slice(0, 10);
}

async function seedDemo() {
  if (process.env.NODE_ENV === "production" || process.env.APP_ENV === "production") {
    throw new Error("Demo accounts cannot be seeded in production.");
  }
  if (process.env.ENABLE_DEMO_ACCOUNTS !== "true") {
    throw new Error("Set ENABLE_DEMO_ACCOUNTS=true in .env.local before running the development demo seed.");
  }

  const db = getDb();
  const passwordHash = await hash(DEMO_PASSWORD, 12);
  const roleByEmail = new Map([
    ["superadmin@rent2go.demo", "super_admin"],
    ["agency@rent2go.demo", "admin"],
    ["cosigner@rent2go.demo", "cosigner"],
    ["renter@rent2go.demo", "renter"],
  ] as const);
  const nameByEmail = new Map([
    ["superadmin@rent2go.demo", "Sofia Reyes"],
    ["agency@rent2go.demo", "Marco Villanueva"],
    ["cosigner@rent2go.demo", "Camille Santos"],
    ["renter@rent2go.demo", "Rina Mercado"],
  ]);
  const demoUsers = new Map<string, typeof users.$inferSelect>();

  for (const account of DEMO_ACCOUNTS) {
    const role = roleByEmail.get(account.email);
    if (!role) continue;
    const [user] = await db.insert(users).values({
      email: account.email,
      passwordHash,
      fullName: nameByEmail.get(account.email) || account.role,
      phone: "+63 917 000 2026",
      role,
      status: "active",
      emailVerifiedAt: new Date(),
      privacyConsentAt: new Date(),
    }).onConflictDoUpdate({
      target: users.email,
      set: { passwordHash, fullName: nameByEmail.get(account.email) || account.role, role, status: "active", emailVerifiedAt: new Date(), updatedAt: new Date() },
    }).returning();
    demoUsers.set(account.email, user);
  }

  const superAdmin = demoUsers.get("superadmin@rent2go.demo")!;
  const agencyAdmin = demoUsers.get("agency@rent2go.demo")!;
  const cosigner = demoUsers.get("cosigner@rent2go.demo")!;
  const renter = demoUsers.get("renter@rent2go.demo")!;

  const [vehicle] = await db.insert(vehicles).values({
    ownerId: cosigner.id,
    ownership: "consigned",
    name: "Fortuner LTD Demo Unit",
    slug: "demo-consigned-fortuner",
    brand: "Toyota",
    model: "Fortuner LTD",
    year: 2023,
    category: "SUV",
    plateNumber: "DEMO-2026",
    passengerCapacity: 7,
    transmission: "Automatic",
    fuelType: "Diesel",
    dailyRateCents: 550000,
    securityDepositCents: 300000,
    commissionBasisPoints: 3000,
    status: "available",
    location: "VSME Legazpi Office",
    mileageKm: 18420,
    features: ["Automatic transmission", "Rear camera", "7 seats", "GPS-ready"],
    coverImage: "/fleet_toyota_fortuner.png",
    approvedBy: agencyAdmin.id,
    approvedAt: new Date(),
  }).onConflictDoUpdate({
    target: vehicles.slug,
    set: { ownerId: cosigner.id, status: "available", approvedBy: agencyAdmin.id, approvedAt: new Date(), updatedAt: new Date() },
  }).returning();

  const [booking] = await db.insert(bookings).values({
    reference: "DEMO-VH-0001",
    kind: "vehicle",
    renterId: renter.id,
    vehicleId: vehicle.id,
    startDate: isoDate(14),
    endDate: isoDate(16),
    guestCount: 5,
    serviceMode: "with_driver",
    pickupMode: "delivery",
    pickupAddress: "Legazpi Airport, Albay",
    returnAddress: "VSME Travel & Tours, Legazpi City",
    rentalTerm: "short_term",
    status: "confirmed",
    baseAmountCents: 1050000,
    deliveryFeeCents: 50000,
    securityDepositCents: 300000,
    totalAmountCents: 1400000,
    specialRequests: "Airport pickup and child seat requested for the development walkthrough.",
    approvedBy: agencyAdmin.id,
    approvedAt: new Date(),
  }).onConflictDoUpdate({
    target: bookings.reference,
    set: { renterId: renter.id, vehicleId: vehicle.id, status: "confirmed", approvedBy: agencyAdmin.id, approvedAt: new Date(), updatedAt: new Date() },
  }).returning();

  const paymentValues = {
    bookingId: booking.id,
    provider: "gcash_manual",
    providerSessionId: "demo_manual_gcash_0001",
    providerPaymentId: "demo_gcash_reference_0001",
    amountCents: booking.totalAmountCents,
    currency: "PHP",
    method: "gcash_qr",
    status: "paid" as const,
    paidAt: new Date(),
  };
  const [existingDemoPayment] = await db.select({ id: payments.id }).from(payments).where(eq(payments.bookingId, booking.id)).limit(1);
  if (existingDemoPayment) {
    await db.update(payments).set({ ...paymentValues, updatedAt: new Date() }).where(eq(payments.id, existingDemoPayment.id));
  } else {
    await db.insert(payments).values(paymentValues);
  }

  const [existingEarning] = await db.select({ id: ledgerEntries.id }).from(ledgerEntries).where(eq(ledgerEntries.externalReference, "DEMO-EARNING-0001")).limit(1);
  if (!existingEarning) {
    await db.insert(ledgerEntries).values({
      bookingId: booking.id,
      vehicleId: vehicle.id,
      userId: cosigner.id,
      type: "cosigner_earning",
      amountCents: 735000,
      description: "Demo owner share for confirmed booking DEMO-VH-0001",
      externalReference: "DEMO-EARNING-0001",
      createdBy: agencyAdmin.id,
    });
  }

  const [existingWithdrawal] = await db.select({ id: withdrawalRequests.id }).from(withdrawalRequests).where(and(
    eq(withdrawalRequests.cosignerId, cosigner.id),
    eq(withdrawalRequests.payoutAccountMasked, "GCash ending 2026"),
  )).limit(1);
  if (!existingWithdrawal) {
    await db.insert(withdrawalRequests).values({
      cosignerId: cosigner.id,
      amountCents: 250000,
      payoutMethod: "gcash",
      payoutAccountMasked: "GCash ending 2026",
      status: "requested",
      notes: "Development fixture for the agency payout review workflow.",
    });
  }

  const auditFixtures = [
    { action: "demo.vehicle_approved", entityType: "vehicle", entityId: vehicle.id, actorUserId: agencyAdmin.id },
    { action: "demo.booking_confirmed", entityType: "booking", entityId: booking.id, actorUserId: agencyAdmin.id },
    { action: "demo.access_reviewed", entityType: "system", entityId: "development-fixture", actorUserId: superAdmin.id },
  ];
  for (const fixture of auditFixtures) {
    const [existing] = await db.select({ id: auditLogs.id }).from(auditLogs).where(and(eq(auditLogs.action, fixture.action), eq(auditLogs.entityId, fixture.entityId))).limit(1);
    if (!existing) await db.insert(auditLogs).values({ ...fixture, after: { fixture: true, environment: "development" } });
  }

  const notificationFixtures = [
    { userId: agencyAdmin.id, category: "booking", title: "Demo booking ready", message: "DEMO-VH-0001 is available in the administrator booking workspace.", href: `/dashboard/admin/bookings/${booking.id}`, entityType: "booking", entityId: booking.id, dedupeKey: "demo:admin:booking" },
    { userId: renter.id, category: "payment", title: "Demo payment recorded", message: "The development payment for DEMO-VH-0001 is marked paid.", href: `/dashboard/renter/bookings/${booking.id}`, entityType: "payment", entityId: booking.id, dedupeKey: "demo:renter:payment" },
    { userId: cosigner.id, category: "booking", title: "Vehicle booking confirmed", message: "Your demo Fortuner is assigned to DEMO-VH-0001.", href: `/dashboard/cosigner/bookings/${booking.id}`, entityType: "booking", entityId: booking.id, dedupeKey: "demo:cosigner:booking" },
    { userId: superAdmin.id, category: "security", title: "Security controls available", message: "Audit filters, retention policy controls, sessions, and rate limits are ready for review.", href: "/dashboard/super-admin/security", entityType: "system", entityId: "security", dedupeKey: "demo:super-admin:security" },
  ];
  for (const notification of notificationFixtures) await db.insert(notifications).values(notification).onConflictDoNothing();

  console.info(`Demo seed complete: ${DEMO_ACCOUNTS.length} role accounts, one consigned vehicle, one confirmed booking, payment, earning, payout request, and role notifications.`);
}

seedDemo().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

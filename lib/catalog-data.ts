import "server-only";

import { asc, eq, inArray } from "drizzle-orm";

import { getDb } from "@/db";
import { tourPackages, vehicles, type TourPackage, type Vehicle } from "@/db/schema";
import type { CatalogTour, CatalogVehicle } from "@/lib/catalog";

export function toCatalogVehicle(vehicle: Vehicle): CatalogVehicle {
  return {
    id: vehicle.slug,
    name: vehicle.name,
    brand: vehicle.brand,
    year: vehicle.year,
    category: vehicle.category,
    rateCents: vehicle.dailyRateCents,
    capacity: vehicle.passengerCapacity,
    image: vehicle.coverImage || "/premium_fleet.png",
    features: vehicle.features,
    badge: vehicle.ownership === "consigned" ? "Approved cosigned unit" : undefined,
  };
}

export function toCatalogTour(tour: TourPackage): CatalogTour {
  const seasonal = tour.seasonalStartMonth && tour.seasonalEndMonth
    ? `Seasonal months ${tour.seasonalStartMonth}–${tour.seasonalEndMonth}`
    : undefined;
  return {
    id: tour.id,
    slug: tour.slug,
    name: tour.name,
    location: tour.location,
    priceCents: tour.pricePerPersonCents,
    duration: tour.durationDays === 1 ? "Full day" : `${tour.durationDays} days`,
    image: tour.coverImage || "/mayon_experience.jpg",
    description: tour.description,
    inclusions: tour.inclusions,
    seasonal,
  };
}

export async function getPublicVehicles(limit?: number) {
  const rows = await getDb().select().from(vehicles).where(inArray(vehicles.status, ["available", "reserved"])).orderBy(asc(vehicles.name));
  const catalog = rows.map(toCatalogVehicle);
  return typeof limit === "number" ? catalog.slice(0, limit) : catalog;
}

export async function getPublicTours(limit?: number) {
  const rows = await getDb().select().from(tourPackages).where(eq(tourPackages.isActive, true)).orderBy(asc(tourPackages.name));
  const catalog = rows.map(toCatalogTour);
  return typeof limit === "number" ? catalog.slice(0, limit) : catalog;
}

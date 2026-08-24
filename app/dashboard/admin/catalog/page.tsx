import { asc, desc, eq, inArray } from "drizzle-orm";

import { CatalogManager } from "@/components/catalog-manager";
import { DashboardShell, EmptyState, Metric } from "@/components/dashboard-shell";
import { getDb } from "@/db";
import { bookings, catalogRateHistory, tourPackages, users, vehicles } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatPeso } from "@/lib/catalog";

const activeStatuses = ["pending_documents", "pending_approval", "payment_pending", "confirmed", "ready_for_release", "active", "return_review"] as const;

export default async function AdminCatalogPage() {
  await requireUser(["admin", "super_admin"]); const db = getDb(); const today = new Date().toISOString().slice(0, 10);
  const [vehicleRows, tours, future, rateHistory] = await Promise.all([
    db.select({ vehicle: vehicles, ownerName: users.fullName }).from(vehicles).leftJoin(users, eq(users.id, vehicles.ownerId)).orderBy(asc(vehicles.name)),
    db.select().from(tourPackages).orderBy(asc(tourPackages.name)),
    db.select({ vehicleId: bookings.vehicleId, tourPackageId: bookings.tourPackageId, startDate: bookings.startDate }).from(bookings).where(inArray(bookings.status, [...activeStatuses])),
    db.select({ change: catalogRateHistory, actorName: users.fullName }).from(catalogRateHistory).leftJoin(users, eq(users.id, catalogRateHistory.changedBy)).orderBy(desc(catalogRateHistory.effectiveAt)).limit(30),
  ]);
  const futureFor = (vehicleId: string | null, tourId: string | null) => future.filter((item) => item.startDate >= today && (vehicleId ? item.vehicleId === vehicleId : item.tourPackageId === tourId));
  const managedVehicles = vehicleRows.map(({ vehicle, ownerName }) => { const scheduled = futureFor(vehicle.id, null).sort((a, b) => a.startDate.localeCompare(b.startDate)); return { ...vehicle, createdAt: vehicle.createdAt.toISOString(), updatedAt: vehicle.updatedAt.toISOString(), approvedAt: vehicle.approvedAt?.toISOString() || null, ownerName, futureBookings: scheduled.length, nextBookingDate: scheduled[0]?.startDate || null }; });
  const managedTours = tours.map((tour) => ({ ...tour, createdAt: tour.createdAt.toISOString(), updatedAt: tour.updatedAt.toISOString(), futureBookings: futureFor(null, tour.id).length }));
  return <DashboardShell eyebrow="Catalog operations" title="Control what customers can actually book." description="Manage the Neon-backed fleet and tour catalog, including approved pricing, deposits, seasons, and operational availability.">
    <div className="metric-grid"><Metric label="Catalog vehicles" value={managedVehicles.length} /><Metric label="Available vehicles" value={managedVehicles.filter((item) => item.status === "available").length} /><Metric label="Active tours" value={managedTours.filter((item) => item.isActive).length} /><Metric label="Scheduled requests" value={future.filter((item) => item.startDate >= today).length} /></div>
    <CatalogManager vehicleRows={managedVehicles} tourRows={managedTours} />
    <section className="panel dashboard-section"><div className="panel-heading"><div><p className="eyebrow">Pricing governance</p><h2>Rate, deposit, and commission history</h2></div><span>Latest {rateHistory.length} approved changes</span></div>{rateHistory.length ? <div className="data-list">{rateHistory.map(({ change, actorName }) => <div className="data-row" key={change.id}><div><strong>{change.entityType} · {formatPeso(change.rateCents)}</strong><p>{change.reason} · {actorName || "System"}{change.depositCents !== null ? ` · ${formatPeso(change.depositCents)} deposit` : ""}{change.commissionBasisPoints !== null ? ` · ${(change.commissionBasisPoints / 100).toFixed(2)}% commission` : ""}</p></div><time>{change.effectiveAt.toLocaleString("en-PH")}</time></div>)}</div> : <EmptyState>Rate history begins when the new catalog workflow records a price.</EmptyState>}</section>
  </DashboardShell>;
}

import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { CalendarDays, MapPinned, TrendingUp } from "lucide-react";

import { DashboardShell, EmptyState, Metric } from "@/components/dashboard-shell";
import { WithdrawalForm } from "@/components/withdrawal-form";
import { getDb } from "@/db";
import { bookings, ledgerEntries, vehicles, withdrawalRequests } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatPeso } from "@/lib/catalog";
import { calculateFleetUtilization } from "@/lib/utilization";

export default async function CosignerDashboard() {
  const user = await requireUser(["cosigner"]); const db = getDb();
  const [owned, bookingRows, earningsRow, withdrawals] = await Promise.all([
    db.select().from(vehicles).where(eq(vehicles.ownerId, user.id)).orderBy(desc(vehicles.createdAt)),
    db.select({ booking: bookings, vehicleName: vehicles.name, brand: vehicles.brand }).from(bookings).innerJoin(vehicles, eq(vehicles.id, bookings.vehicleId)).where(eq(vehicles.ownerId, user.id)).orderBy(desc(bookings.createdAt)),
    db.select({ value: sql<number>`coalesce(sum(${ledgerEntries.amountCents}), 0)::bigint` }).from(ledgerEntries).where(eq(ledgerEntries.userId, user.id)),
    db.select().from(withdrawalRequests).where(eq(withdrawalRequests.cosignerId, user.id)).orderBy(desc(withdrawalRequests.createdAt)).limit(5),
  ]);
  const utilization = calculateFleetUtilization(bookingRows.map((item) => item.booking), owned.length);
  return <DashboardShell eyebrow="Cosigner workspace" title="Your fleet, with clear numbers." description="Edit approved listings, review bookings assigned to your units, follow real GPS records, and reconcile earnings." actions={<Link className="button button--primary" href="/dashboard/cosigner/vehicles/new">Submit a vehicle</Link>}>
    <div className="metric-grid"><Metric label="Submitted units" value={owned.length} /><Metric label="Available units" value={owned.filter((vehicle) => vehicle.status === "available").length} /><Metric label="90-day utilization" value={`${utilization.percent}%`} detail={`${utilization.bookedDays} booked vehicle-days`} /><Metric label="Recorded earnings" value={formatPeso(Number(earningsRow[0]?.value || 0))} /></div>
    <div className="dashboard-grid"><section className="panel"><div className="panel-heading"><div><p className="eyebrow">Owner fleet</p><h2>My vehicles</h2></div><span>Select a unit to manage it</span></div>{owned.length ? <div className="data-list">{owned.map((vehicle) => <Link className="data-row data-row--link" href={`/dashboard/cosigner/vehicles/${vehicle.id}`} key={vehicle.id}><div><strong>{vehicle.year} {vehicle.brand} {vehicle.model}</strong><p>{vehicle.plateNumber || "Plate pending"} · {vehicle.passengerCapacity} seats · {formatPeso(vehicle.dailyRateCents)}/day</p></div><span className="status-pill">{vehicle.status.replaceAll("_", " ")}</span></Link>)}</div> : <EmptyState>No vehicles submitted yet.</EmptyState>}</section><aside className="panel"><h2>Withdrawals</h2>{withdrawals.length ? withdrawals.map((withdrawal) => <div className="data-row" key={withdrawal.id}><div><strong>{formatPeso(withdrawal.amountCents)}</strong><p>{withdrawal.payoutMethod}</p></div><span className="status-pill">{withdrawal.status}</span></div>) : <EmptyState>No withdrawal requests yet.</EmptyState>}<div className="panel-divider"><WithdrawalForm /></div></aside></div>
    <section className="panel dashboard-section"><div className="panel-heading"><div><p className="eyebrow">Assigned demand</p><h2>Bookings using your vehicles</h2></div><span>{bookingRows.length} record{bookingRows.length === 1 ? "" : "s"}</span></div>{bookingRows.length ? <div className="data-list">{bookingRows.map(({ booking, vehicleName, brand }) => <Link className="data-row data-row--link" href={`/dashboard/cosigner/bookings/${booking.id}`} key={booking.id}><div><strong>{booking.reference} · {brand} {vehicleName}</strong><p><CalendarDays size={13} /> {booking.startDate} to {booking.endDate}</p></div><div className="data-row__right"><span className="status-pill">{booking.status.replaceAll("_", " ")}</span><span className="data-row__meta"><TrendingUp size={13} /> {formatPeso(booking.baseAmountCents)} service value</span></div></Link>)}</div> : <EmptyState>Bookings assigned to your approved units appear here.</EmptyState>}</section>
    <div className="setup-callout"><MapPinned /><div><strong>GPS visibility uses installed hardware only.</strong><p>Open a vehicle to see its most recent Traccar position. If a tracker is not mapped, the system says so instead of generating a location.</p></div></div>
  </DashboardShell>;
}

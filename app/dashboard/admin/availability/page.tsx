import Link from "next/link";
import { and, asc, gte, inArray, lte } from "drizzle-orm";

import { DashboardShell, EmptyState } from "@/components/dashboard-shell";
import { getDb } from "@/db";
import { bookings, vehicleMaintenanceRecords, vehicles } from "@/db/schema";
import { requireUser } from "@/lib/auth";

const activeStatuses = ["pending_approval", "payment_pending", "confirmed", "ready_for_release", "active", "return_review"] as const;

export default async function AvailabilityPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  await requireUser(["admin", "super_admin"]); const query = await searchParams; const selected = /^\d{4}-\d{2}$/.test(query.month || "") ? query.month! : new Date().toISOString().slice(0, 7);
  const [year, month] = selected.split("-").map(Number); const start = `${selected}-01`; const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate(); const end = `${selected}-${String(lastDay).padStart(2, "0")}`; const days = Array.from({ length: lastDay }, (_, index) => `${selected}-${String(index + 1).padStart(2, "0")}`);
  const previous = month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, "0")}`; const next = month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, "0")}`; const db = getDb();
  const [fleet, scheduled, maintenance] = await Promise.all([
    db.select().from(vehicles).orderBy(asc(vehicles.brand), asc(vehicles.model)),
    db.select().from(bookings).where(and(inArray(bookings.status, [...activeStatuses]), lte(bookings.startDate, end), gte(bookings.endDate, start))),
    db.select().from(vehicleMaintenanceRecords).where(and(inArray(vehicleMaintenanceRecords.status, ["scheduled", "in_progress"]), gte(vehicleMaintenanceRecords.scheduledFor, start), lte(vehicleMaintenanceRecords.scheduledFor, end))),
  ]);
  return <DashboardShell eyebrow="Capacity planning" title="Fleet availability calendar" description="Booking ranges and scheduled maintenance are queried from Neon for the selected month. The booking overlap constraint remains the final concurrency guard." actions={<div className="row-actions"><Link className="button button--ghost button--small" href={`/dashboard/admin/availability?month=${previous}`}>Previous</Link><Link className="button button--ghost button--small" href={`/dashboard/admin/availability?month=${next}`}>Next</Link></div>}>
    <section className="panel"><div className="panel-heading"><div><p className="eyebrow">{new Intl.DateTimeFormat("en-PH", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${start}T00:00:00Z`))}</p><h2>Daily operating view</h2></div><div className="calendar-legend"><span className="is-booked">Booked</span><span className="is-maintenance">Service</span><span>Open</span></div></div>{fleet.length ? <div className="availability-table-wrap"><table className="availability-table"><thead><tr><th scope="col">Vehicle</th>{days.map((day) => <th scope="col" key={day}><span>{Number(day.slice(-2))}</span></th>)}</tr></thead><tbody>{fleet.map((vehicle) => <tr key={vehicle.id}><th scope="row"><strong>{vehicle.brand} {vehicle.model}</strong><small>{vehicle.plateNumber || vehicle.status}</small></th>{days.map((day) => { const booking = scheduled.find((item) => item.vehicleId === vehicle.id && item.startDate <= day && item.endDate >= day); const service = maintenance.find((item) => item.vehicleId === vehicle.id && item.scheduledFor === day); const state = service ? "maintenance" : booking ? "booked" : "open"; const label = service ? `${service.serviceType} (${service.status})` : booking ? `${booking.reference} (${booking.status})` : "Available"; return <td className={`is-${state}`} key={day} title={`${day}: ${label}`}><span className="sr-only">{day}: {label}</span><i aria-hidden="true">{state === "booked" ? "B" : state === "maintenance" ? "M" : ""}</i></td>; })}</tr>)}</tbody></table></div> : <EmptyState>No fleet vehicles are available to schedule.</EmptyState>}</section>
  </DashboardShell>;
}

\n
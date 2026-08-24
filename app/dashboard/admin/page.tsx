import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { bookings, payments, users, vehicles } from "@/db/schema";
import { BookingActions } from "@/components/booking-actions";
import { DashboardShell, EmptyState, Metric } from "@/components/dashboard-shell";
import { requireUser } from "@/lib/auth";
import { formatPeso } from "@/lib/catalog";

export default async function AdminDashboard() {
  const user = await requireUser(["admin", "super_admin"]); const db = getDb();
  const [bookingCount] = await db.select({ value: sql<number>`count(*)::int` }).from(bookings);
  const [vehicleCount] = await db.select({ value: sql<number>`count(*)::int` }).from(vehicles).where(eq(vehicles.status, "available"));
  const [customerCount] = await db.select({ value: sql<number>`count(*)::int` }).from(users).where(eq(users.role, "renter"));
  const [revenue] = await db.select({ value: sql<number>`coalesce(sum(${payments.amountCents}), 0)::bigint` }).from(payments).where(eq(payments.status, "paid"));
  const queue = await db.select().from(bookings).orderBy(desc(bookings.createdAt)).limit(12);
  const actions = <div className="header-actions"><Link className="button button--ghost" href="/dashboard/admin/catalog">Manage catalog</Link><Link className="button button--ghost" href="/dashboard/admin/documents">Documents</Link><Link className="button button--primary" href="/api/reports/bookings">Export CSV</Link></div>;
  return <DashboardShell eyebrow="Agency operations" title="Booking command center" description={`Signed in as ${user.fullName}. Review requests, advance verified work, and keep the operation accountable.`} actions={actions}>
    <div className="metric-grid"><Metric label="Booking records" value={bookingCount.value} /><Metric label="Available vehicles" value={vehicleCount.value} /><Metric label="Renter accounts" value={customerCount.value} /><Metric label="Paid revenue" value={formatPeso(Number(revenue.value))} /></div>
    <div className="admin-shortcuts"><Link href="/dashboard/admin/catalog">Fleet & tour catalog</Link><Link href="/dashboard/admin/fleet-operations">Fleet GPS</Link><Link href="/dashboard/admin/reports">Analytics</Link><Link href="/dashboard/admin/condition-reports">Condition reports</Link><Link href="/dashboard/admin/withdrawals">Cosigner withdrawals</Link><Link href="/system-setup">Setup status</Link></div>
    <section className="panel dashboard-section"><h2>Booking queue</h2>{queue.length ? <div className="data-list">{queue.map((booking) => <div className="data-row data-row--actions" key={booking.id}><div><strong>{booking.reference}</strong><p>{booking.kind} · {booking.startDate} to {booking.endDate} · {formatPeso(booking.totalAmountCents)}</p></div><div className="data-row__right"><span className={`status-pill ${booking.status.includes("pending") ? "status-pill--warning" : ""}`}>{booking.status.replaceAll("_", " ")}</span><BookingActions bookingId={booking.id} /></div></div>)}</div> : <EmptyState>The booking queue is empty.</EmptyState>}</section>
  </DashboardShell>;
}

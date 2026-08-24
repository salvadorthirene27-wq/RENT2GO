import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { CalendarDays, CircleDollarSign, Clock3, FileSignature } from "lucide-react";
import { getDb } from "@/db";
import { bookings, payments } from "@/db/schema";
import { DashboardShell, EmptyState, Metric } from "@/components/dashboard-shell";
import { requireUser } from "@/lib/auth";
import { formatPeso } from "@/lib/catalog";

export default async function RenterDashboard() {
  const user = await requireUser(["renter"]); const db = getDb();
  const recent = await db.select().from(bookings).where(eq(bookings.renterId, user.id)).orderBy(desc(bookings.createdAt)).limit(8);
  const paid = await db.select({ amount: payments.amountCents }).from(payments).innerJoin(bookings, eq(payments.bookingId, bookings.id)).where(eq(bookings.renterId, user.id));
  const active = recent.filter((booking) => ["confirmed", "ready_for_release", "active", "return_review"].includes(booking.status)).length;
  const totalPaid = paid.reduce((sum, item) => sum + item.amount, 0);
  return <DashboardShell eyebrow="Traveler workspace" title={`Hello, ${user.fullName.split(" ")[0]}.`} description="Follow every booking from request to return." actions={<Link className="button button--primary" href="/book">New booking</Link>}><div className="metric-grid"><Metric label="All bookings" value={recent.length} /><Metric label="Active or upcoming" value={active} /><Metric label="Recorded payments" value={formatPeso(totalPaid)} /></div><div className="dashboard-grid"><section className="panel"><h2>Recent bookings</h2>{recent.length ? <div className="data-list">{recent.map((booking) => <Link className="data-row data-row--link" href={`/dashboard/renter/bookings/${booking.id}`} key={booking.id}><div><strong>{booking.reference}</strong><p><CalendarDays size={13} /> {booking.startDate} to {booking.endDate}</p></div><div className="data-row__right"><span className="status-pill">{booking.status.replaceAll("_", " ")}</span><strong>{formatPeso(booking.totalAmountCents)}</strong></div></Link>)}</div> : <EmptyState>No bookings yet. Your first request will appear here.</EmptyState>}</section><aside className="panel"><h2>Next actions</h2><div className="quick-links"><Link href="/book"><CalendarDays /> Request a trip</Link><Link href="/dashboard/renter/documents"><Clock3 /> Requirements</Link><Link href="/dashboard/renter/agreements"><FileSignature /> Agreements</Link><Link href="/dashboard/renter/payments"><CircleDollarSign /> Payments</Link></div></aside></div></DashboardShell>;
}

import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { agreements, bookings } from "@/db/schema";
import { AgreementSigner } from "@/components/agreement-signer";
import { DashboardShell, EmptyState } from "@/components/dashboard-shell";
import { requireUser } from "@/lib/auth";

export default async function AgreementsPage() {
  const user = await requireUser(["renter"]); const rows = await getDb().select({ booking: bookings, agreement: agreements }).from(bookings).leftJoin(agreements, eq(agreements.bookingId, bookings.id)).where(eq(bookings.renterId, user.id)).orderBy(desc(bookings.createdAt)); const eligible = rows.filter(({ booking }) => ["payment_pending", "confirmed"].includes(booking.status));
  return <DashboardShell eyebrow="Electronic agreements" title="Review before you sign." description="Every signed PDF is versioned and retained with the signer, timestamp, consent, security metadata, and document hash."><section className="panel"><h2>Eligible bookings</h2>{eligible.length ? eligible.map(({ booking, agreement }) => <div className="data-row data-row--actions" key={booking.id}><div><strong>{booking.reference}</strong><p>{booking.startDate} to {booking.endDate}</p></div><div className="data-row__right"><span className="status-pill">{agreement?.status || "not prepared"}</span><AgreementSigner bookingId={booking.id} signerName={user.fullName} status={agreement?.status || null} /></div></div>) : <EmptyState>An agreement appears after VSME approves a booking.</EmptyState>}</section></DashboardShell>;
}

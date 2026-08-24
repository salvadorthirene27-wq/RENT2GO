import { desc, eq, inArray } from "drizzle-orm";

import { DashboardShell, EmptyState } from "@/components/dashboard-shell";
import { PaymentButton } from "@/components/payment-button";
import { getDb } from "@/db";
import { bookings, paymentReceipts, payments } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatPeso } from "@/lib/catalog";

export default async function RenterPaymentsPage() {
  const user = await requireUser(["renter"]);
  const db = getDb();
  const bookingRows = await db.select().from(bookings).where(eq(bookings.renterId, user.id)).orderBy(desc(bookings.createdAt));
  const paymentRows = bookingRows.length ? await db.select().from(payments).where(inArray(payments.bookingId, bookingRows.map((booking) => booking.id))).orderBy(desc(payments.createdAt)) : [];
  const receiptRows = paymentRows.length ? await db.select().from(paymentReceipts).where(inArray(paymentReceipts.paymentId, paymentRows.map((payment) => payment.id))).orderBy(desc(paymentReceipts.createdAt)) : [];

  return <DashboardShell eyebrow="Traveler payments" title="Payments and receipts" description="Pay by scanning the agency GCash QR and uploading your receipt, or pay cash on hand at the VSME office.">
    <section className="panel"><h2>Booking balances</h2>{bookingRows.length ? <div className="payment-booking-list">{bookingRows.map((booking) => {
      const records = paymentRows.filter((payment) => payment.bookingId === booking.id);
      const pending = records.find((payment) => payment.status === "pending");
      const settled = records.some((payment) => ["paid", "partially_refunded", "refunded"].includes(payment.status));
      const receipts = receiptRows.filter((receipt) => receipt.paymentId === pending?.id).map((receipt) => ({ id: receipt.id, status: receipt.status, originalFileName: receipt.originalFileName, transactionReference: receipt.transactionReference, paymentDate: receipt.paymentDate, reviewNotes: receipt.reviewNotes, createdAt: receipt.createdAt.toISOString() }));
      return <article className="payment-booking" key={booking.id}><div className="payment-booking__summary"><div><strong>{booking.reference}</strong><p>{formatPeso(booking.totalAmountCents)} · {booking.status.replaceAll("_", " ")}</p></div>{records[0] ? <span className="status-pill">{records[0].status.replaceAll("_", " ")}</span> : null}</div>{records.length ? <div className="payment-booking__history">{records.map((payment) => <p key={payment.id}><span>{(payment.method || payment.provider).replaceAll("_", " ")}</span><strong>{payment.status.replaceAll("_", " ")}</strong></p>)}</div> : null}{booking.status === "payment_pending" && !settled ? <PaymentButton bookingId={booking.id} amountCents={booking.totalAmountCents} pendingPaymentId={pending?.id} pendingMethod={pending?.method} receipts={receipts} /> : null}</article>;
    })}</div> : <EmptyState>No booking balances yet.</EmptyState>}</section>
  </DashboardShell>;
}

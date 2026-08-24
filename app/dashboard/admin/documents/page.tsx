import Link from "next/link";
import { desc, eq } from "drizzle-orm";

import { DashboardShell, EmptyState } from "@/components/dashboard-shell";
import { DocumentReviewActions } from "@/components/document-review-actions";
import { PaymentReceiptReviewActions } from "@/components/payment-receipt-review-actions";
import { getDb } from "@/db";
import { bookings, documents, paymentReceipts, payments, users } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatPeso } from "@/lib/catalog";

export default async function AdminDocumentsPage() {
  await requireUser(["admin", "super_admin"]);
  const db = getDb();
  const [documentRows, receiptRows] = await Promise.all([
    db.select().from(documents).orderBy(desc(documents.createdAt)).limit(30),
    db.select({ receipt: paymentReceipts, amountCents: payments.amountCents, bookingId: bookings.id, bookingReference: bookings.reference, renterName: users.fullName }).from(paymentReceipts).innerJoin(payments, eq(payments.id, paymentReceipts.paymentId)).innerJoin(bookings, eq(bookings.id, payments.bookingId)).innerJoin(users, eq(users.id, bookings.renterId)).orderBy(desc(paymentReceipts.createdAt)).limit(30),
  ]);
  return <DashboardShell eyebrow="Verification center" title="Documents and payment receipts" description="Authorized staff review private booking requirements and GCash receipt evidence before approving either record.">
    <section className="panel"><div className="panel-heading"><div><p className="eyebrow">Payment verification</p><h2>GCash receipt queue</h2></div><span>{receiptRows.filter(({ receipt }) => receipt.status === "submitted").length} awaiting review</span></div>{receiptRows.length ? <div className="payment-receipt-list">{receiptRows.map(({ receipt, amountCents, bookingId, bookingReference, renterName }) => <article className="payment-receipt-record payment-receipt-record--admin" key={receipt.id}><div><strong>{bookingReference} · {formatPeso(amountCents)}</strong><p>{renterName} · paid {receipt.paymentDate} · reference {receipt.transactionReference}</p><p>{receipt.originalFileName}{receipt.reviewNotes ? ` · ${receipt.reviewNotes}` : ""}</p><Link href={`/dashboard/admin/bookings/${bookingId}`}>Open booking record</Link></div><span className={`status-pill ${receipt.status !== "approved" ? "status-pill--warning" : ""}`}>{receipt.status}</span>{receipt.status === "submitted" ? <PaymentReceiptReviewActions receiptId={receipt.id} /> : <a className="button button--ghost button--small" href={`/api/payment-receipts/${receipt.id}/download`} target="_blank" rel="noreferrer">Open receipt</a>}</article>)}</div> : <EmptyState>No GCash receipts have been uploaded.</EmptyState>}</section>
    <section className="panel"><h2>Submitted requirements</h2>{documentRows.length ? documentRows.map((document) => { const fields = (document.extractedData?.fields || {}) as Record<string, string>; const flags = Array.isArray(document.extractedData?.flags) ? document.extractedData.flags as string[] : []; return <div className="document-review-record" key={document.id}><div className="data-row data-row--actions"><div><strong>{document.originalFileName}</strong><p>{document.type.replaceAll("_", " ")} · OCR confidence {document.ocrConfidence == null ? "not available" : `${document.ocrConfidence}%`}{document.expiresOn ? ` · expires ${document.expiresOn}` : ""}</p>{Object.keys(fields).length ? <dl className="ocr-fields">{Object.entries(fields).map(([key, value]) => <div key={key}><dt>{key.replaceAll(/([A-Z])/g, " $1")}</dt><dd>{value}</dd></div>)}</dl> : null}{flags.length ? <div className="flag-list" aria-label="OCR review flags">{flags.map((flag) => <span className="status-pill status-pill--warning" key={flag}>{flag.replaceAll("_", " ")}</span>)}</div> : null}</div><div className="data-row__right"><span className={`status-pill ${["needs_review", "rejected"].includes(document.status) ? "status-pill--warning" : ""}`}>{document.status.replaceAll("_", " ")}</span><DocumentReviewActions id={document.id} contentType={document.contentType} /></div></div></div>; }) : <EmptyState>No documents are waiting for review.</EmptyState>}</section>
  </DashboardShell>;
}

import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { bookings, documents } from "@/db/schema";
import { DashboardShell, EmptyState } from "@/components/dashboard-shell";
import { DocumentUploader } from "@/components/document-uploader";
import { requireUser } from "@/lib/auth";

export default async function RenterDocumentsPage() {
  const user = await requireUser(["renter"]); const db = getDb();
  const myBookings = await db.select({ id: bookings.id, reference: bookings.reference }).from(bookings).where(eq(bookings.renterId, user.id)).orderBy(desc(bookings.createdAt));
  const myDocuments = await db.select({ id: documents.id, type: documents.type, originalFileName: documents.originalFileName, status: documents.status, createdAt: documents.createdAt }).from(documents).where(eq(documents.userId, user.id)).orderBy(desc(documents.createdAt));
  return <DashboardShell eyebrow="Traveler requirements" title="Private documents" description="Upload only what the selected booking requires. OCR assists review but never approves an identity document automatically."><div className="dashboard-grid"><section className="panel"><h2>Upload requirement</h2><DocumentUploader bookings={myBookings} /></section><aside className="panel"><h2>Submitted files</h2>{myDocuments.length ? myDocuments.map((document) => <div className="data-row" key={document.id}><div><strong>{document.originalFileName}</strong><p>{document.type.replaceAll("_", " ")}</p></div><span className="status-pill">{document.status.replaceAll("_", " ")}</span></div>) : <EmptyState>No requirements uploaded.</EmptyState>}</aside></div></DashboardShell>;
}

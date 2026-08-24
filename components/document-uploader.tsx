"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const types = [["drivers_license", "Driver’s license"], ["valid_id", "Valid government ID"], ["barangay_clearance", "Barangay clearance"], ["pnp_clearance", "PNP / police clearance"], ["nbi_clearance", "NBI clearance"], ["other", "Other requirement"]] as const;

export function DocumentUploader({ bookings }: { bookings: Array<{ id: string; reference: string }> }) {
  const router = useRouter(); const [status, setStatus] = useState(""); const [error, setError] = useState(""); const [loading, setLoading] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError(""); setStatus("Preparing private upload…");
    const form = new FormData(event.currentTarget); const file = form.get("file");
    if (!(file instanceof File) || !file.size) { setError("Choose a document file."); setLoading(false); return; }
    try {
      const presign = await fetch("/api/uploads/presign", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ filename: file.name, contentType: file.type, size: file.size, purpose: "document" }) });
      const target = await presign.json() as { error?: string; uploadUrl?: string; objectKey?: string };
      if (!presign.ok || !target.uploadUrl || !target.objectKey) throw new Error(target.error || "Upload preparation failed.");
      setStatus("Uploading encrypted transport to private storage…");
      const stored = await fetch(target.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
      if (!stored.ok) throw new Error("Private storage rejected the upload. Verify the bucket CORS policy in System setup.");
      setStatus("Registering the requirement…");
      const record = await fetch("/api/documents", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookingId: form.get("bookingId"), type: form.get("type"), objectKey: target.objectKey, originalFileName: file.name, contentType: file.type }) });
      const data = await record.json() as { error?: string };
      if (!record.ok) throw new Error(data.error || "Document registration failed.");
      setStatus("Upload complete. The document is waiting for review."); event.currentTarget.reset(); router.refresh();
    } catch (cause) { setStatus(""); setError(cause instanceof Error ? cause.message : "Upload failed."); } finally { setLoading(false); }
  }
  if (!bookings.length) return <p className="form-note">Create a booking before uploading requirements.</p>;
  return <form onSubmit={submit}><div className="form-grid"><div className="field"><label htmlFor="bookingId">Booking</label><select id="bookingId" name="bookingId">{bookings.map((booking) => <option value={booking.id} key={booking.id}>{booking.reference}</option>)}</select></div><div className="field"><label htmlFor="documentType">Requirement type</label><select id="documentType" name="type">{types.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></div><div className="field field--full"><label htmlFor="file">JPG, PNG, WebP, or PDF · maximum 10 MB</label><input id="file" name="file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required /></div></div>{error ? <p className="form-error">{error}</p> : null}{status ? <p className="form-success">{status}</p> : null}<button className="button button--primary" type="submit" disabled={loading}>{loading ? "Uploading…" : "Upload requirement"}</button></form>;
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const actions: Record<string, Array<{ value: string; label: string }>> = {
  pending_documents: [{ value: "pending_approval", label: "Send to quotation review" }, { value: "rejected", label: "Reject request" }],
  pending_approval: [{ value: "payment_pending", label: "Approve and request payment" }, { value: "rejected", label: "Reject request" }],
  confirmed: [{ value: "ready_for_release", label: "Mark ready for release" }],
  ready_for_release: [{ value: "active", label: "Start trip" }],
  active: [{ value: "return_review", label: "Begin return review" }],
  return_review: [{ value: "completed", label: "Complete booking" }],
};

export function BookingStatusControls({ bookingId, status }: { bookingId: string; status: string }) {
  const options = actions[status] || []; const router = useRouter(); const [nextStatus, setNextStatus] = useState(options[0]?.value || ""); const [reason, setReason] = useState(""); const [loading, setLoading] = useState(false); const [error, setError] = useState(""); const [message, setMessage] = useState("");
  if (!options.length) return <p className="form-note">No manual transition is available from this state. Payment confirmation is accepted only from a verified provider webhook.</p>;
  const reasonRequired = nextStatus === "rejected";
  async function submit(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); setLoading(true); setError(""); setMessage(""); const response = await fetch(`/api/bookings/${bookingId}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: nextStatus, reason: reason || undefined }) }); const data = await response.json() as { error?: string }; if (response.ok) { setMessage("Booking status updated."); setReason(""); router.refresh(); } else setError(data.error || "Status update failed."); setLoading(false); }
  return <form className="review-form" onSubmit={submit}><div className="field"><label htmlFor="booking-next-status">Next operational action</label><select id="booking-next-status" value={nextStatus} onChange={(event) => setNextStatus(event.target.value)}>{options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select></div>{reasonRequired ? <div className="field"><label htmlFor="booking-status-reason">Reason recorded for the customer and audit trail</label><textarea id="booking-status-reason" value={reason} onChange={(event) => setReason(event.target.value)} maxLength={1000} required /></div> : null}{error ? <p className="form-error" role="alert">{error}</p> : null}{message ? <p className="form-success" role="status">{message}</p> : null}<button className="button button--primary button--small" type="submit" disabled={loading}>{loading ? "Updating…" : "Confirm status action"}</button></form>;
}

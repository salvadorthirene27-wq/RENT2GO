"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function DocumentReviewActions({ id, contentType }: { id: string; contentType: string }) {
  const router = useRouter(); const [loading, setLoading] = useState(false); const [rejecting, setRejecting] = useState(false); const [notes, setNotes] = useState(""); const [error, setError] = useState("");
  async function review(status: "verified" | "rejected") {
    if (status === "rejected" && notes.trim().length < 5) { setError("Give the customer a clear rejection reason of at least 5 characters."); return; }
    setLoading(true); setError("");
    const response = await fetch(`/api/documents/${id}/review`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, notes: status === "rejected" ? notes : undefined }) });
    const data = await response.json() as { error?: string };
    if (response.ok) { setRejecting(false); setNotes(""); router.refresh(); } else setError(data.error || "Review failed.");
    setLoading(false);
  }
  async function ocr() { setLoading(true); setError(""); const response = await fetch(`/api/documents/${id}/ocr`, { method: "POST" }); const data = await response.json() as { error?: string }; if (response.ok) router.refresh(); else setError(data.error || "OCR failed."); setLoading(false); }
  return <div className="review-action-stack"><div className="row-actions"><a className="button button--ghost button--small" href={`/api/documents/${id}/download`} target="_blank" rel="noreferrer">Open</a><button className="button button--ghost button--small" type="button" onClick={ocr} disabled={loading}>Run OCR{contentType === "application/pdf" ? " (up to 5 pages)" : ""}</button><button className="button button--ghost button--small" type="button" onClick={() => review("verified")} disabled={loading}>Verify</button><button className="button button--ghost button--small" type="button" onClick={() => setRejecting((value) => !value)} disabled={loading} aria-expanded={rejecting}>Reject</button></div>{rejecting ? <form className="inline-decision-form" onSubmit={(event) => { event.preventDefault(); void review("rejected"); }}><label htmlFor={`document-rejection-${id}`}>Customer-actionable rejection reason</label><textarea id={`document-rejection-${id}`} value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={1000} required autoFocus /><div className="row-actions"><button className="button button--primary button--small" disabled={loading}>{loading ? "Saving…" : "Confirm rejection"}</button><button className="button button--ghost button--small" type="button" onClick={() => { setRejecting(false); setNotes(""); }}>Keep document</button></div></form> : null}{error ? <span className="row-error" role="alert">{error}</span> : null}</div>;
}

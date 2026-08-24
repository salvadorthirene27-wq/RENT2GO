"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function PaymentReceiptReviewActions({ receiptId }: { receiptId: string }) {
  const router = useRouter(); const [notes, setNotes] = useState(""); const [loading, setLoading] = useState(false); const [error, setError] = useState("");
  async function review(status: "approved" | "rejected") {
    if (notes.trim().length < 5) { setError("Record verification notes of at least 5 characters."); return; }
    setLoading(true); setError("");
    const response = await fetch(`/api/payment-receipts/${receiptId}/review`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, notes }) });
    const data = await response.json() as { error?: string };
    if (response.ok) { setNotes(""); router.refresh(); } else setError(data.error || "Receipt review failed.");
    setLoading(false);
  }
  return <form className="receipt-review-actions" onSubmit={(event) => event.preventDefault()}><div className="field"><label htmlFor={`receipt-notes-${receiptId}`}>Verification notes</label><textarea id={`receipt-notes-${receiptId}`} value={notes} onChange={(event) => setNotes(event.target.value)} minLength={5} maxLength={1000} required placeholder="Compare the amount, recipient, date, and transaction reference." /></div><div className="row-actions"><a className="button button--ghost button--small" href={`/api/payment-receipts/${receiptId}/download`} target="_blank" rel="noreferrer">Open receipt</a><button className="button button--primary button--small" type="button" onClick={() => review("approved")} disabled={loading}>{loading ? "Saving…" : "Approve payment"}</button><button className="button button--ghost button--small" type="button" onClick={() => review("rejected")} disabled={loading}>Reject receipt</button></div>{error ? <p className="form-error" role="alert">{error}</p> : null}</form>;
}

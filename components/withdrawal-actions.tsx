"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function WithdrawalActions({ id, status }: { id: string; status: string }) {
  const router = useRouter(); const options = status === "requested" ? ["approved", "rejected"] : status === "approved" ? ["processing", "rejected"] : status === "processing" ? ["paid", "rejected"] : [];
  const [nextStatus, setNextStatus] = useState(options[0] || ""); const [payoutReference, setPayoutReference] = useState(""); const [notes, setNotes] = useState(""); const [loading, setLoading] = useState(false); const [error, setError] = useState("");
  if (!options.length) return null;
  async function submit(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); setLoading(true); setError(""); const response = await fetch(`/api/withdrawals/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: nextStatus, payoutReference: payoutReference || undefined, notes: notes || undefined }) }); const data = await response.json() as { error?: string }; if (response.ok) router.refresh(); else setError(data.error || "Update failed."); setLoading(false); }
  return <form className="inline-decision-form inline-decision-form--compact" onSubmit={submit}><div className="field"><label htmlFor={`withdrawal-action-${id}`}>Next action</label><select id={`withdrawal-action-${id}`} value={nextStatus} onChange={(event) => setNextStatus(event.target.value)}>{options.map((option) => <option value={option} key={option}>{option.replaceAll("_", " ")}</option>)}</select></div>{nextStatus === "paid" ? <div className="field"><label htmlFor={`payout-reference-${id}`}>Bank or e-wallet reference</label><input id={`payout-reference-${id}`} value={payoutReference} onChange={(event) => setPayoutReference(event.target.value)} maxLength={160} required /></div> : null}{nextStatus === "rejected" ? <div className="field"><label htmlFor={`withdrawal-notes-${id}`}>Rejection reason</label><textarea id={`withdrawal-notes-${id}`} value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={1000} required /></div> : null}{error ? <span className="row-error" role="alert">{error}</span> : null}<button className="button button--primary button--small" disabled={loading}>{loading ? "Saving…" : "Apply action"}</button></form>;
}

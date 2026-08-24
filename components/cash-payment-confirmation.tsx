"use client";

import { Banknote, CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { formatPeso } from "@/lib/catalog";

export function CashPaymentConfirmation({ paymentId, amountCents }: { paymentId: string; amountCents: number }) {
  const router = useRouter();
  const [receiptReference, setReceiptReference] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    const response = await fetch(`/api/payments/${paymentId}/cash`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ receiptReference, notes: notes || undefined }),
    });
    const data = await response.json() as { error?: string };
    if (response.ok) {
      setMessage("Cash receipt confirmed. The booking and accounting records are now updated.");
      router.refresh();
    } else {
      setError(data.error || "Cash receipt could not be confirmed.");
    }
    setLoading(false);
  }

  return <form className="cash-payment-confirmation" onSubmit={submit}>
    <div className="cash-payment-confirmation__heading"><Banknote size={20} /><div><strong>Confirm cash received</strong><p>Expected amount: {formatPeso(amountCents)}</p></div></div>
    <div className="field"><label htmlFor={`cash-receipt-${paymentId}`}>Official receipt or transaction reference</label><input id={`cash-receipt-${paymentId}`} value={receiptReference} onChange={(event) => setReceiptReference(event.target.value)} minLength={3} maxLength={120} required autoComplete="off" placeholder="Example: OR-2026-000123" /></div>
    <div className="field"><label htmlFor={`cash-notes-${paymentId}`}>Verification notes <span>(optional)</span></label><textarea id={`cash-notes-${paymentId}`} value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={1000} placeholder="Record who received the payment and any reconciliation note." /></div>
    <p className="form-note">Confirm only after receiving the full approved amount and issuing an official receipt. This action is audit logged.</p>
    {error ? <p className="form-error" role="alert">{error}</p> : null}
    {message ? <p className="form-success" role="status"><CheckCircle2 size={15} /> {message}</p> : null}
    <button className="button button--primary button--small" disabled={loading}>{loading ? "Confirming…" : "Confirm cash receipt"}</button>
  </form>;
}

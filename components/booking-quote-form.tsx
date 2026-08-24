"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function BookingQuoteForm({ bookingId, baseAmountCents, deliveryFeeCents, securityDepositCents, discountCents }: { bookingId: string; baseAmountCents: number; deliveryFeeCents: number; securityDepositCents: number; discountCents: number }) {
  const router = useRouter(); const [loading, setLoading] = useState(false); const [error, setError] = useState(""); const [message, setMessage] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError(""); setMessage(""); const form = new FormData(event.currentTarget);
    const payload = { baseAmountCents: Number(form.get("baseAmount")) * 100, deliveryFeeCents: Number(form.get("deliveryFee")) * 100, securityDepositCents: Number(form.get("securityDeposit")) * 100, discountCents: Number(form.get("discount")) * 100 };
    const response = await fetch(`/api/bookings/${bookingId}/quote`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }); const data = await response.json() as { error?: string };
    if (response.ok) { setMessage("Quotation saved to the booking record."); router.refresh(); } else setError(data.error || "Quotation update failed."); setLoading(false);
  }
  return <form className="review-form" onSubmit={submit}><div className="form-grid"><div className="field"><label htmlFor="baseAmount">Base service amount (PHP)</label><input id="baseAmount" name="baseAmount" type="number" min="0" step="50" defaultValue={baseAmountCents / 100} required /></div><div className="field"><label htmlFor="deliveryFee">Delivery / route fee (PHP)</label><input id="deliveryFee" name="deliveryFee" type="number" min="0" step="50" defaultValue={deliveryFeeCents / 100} required /></div><div className="field"><label htmlFor="securityDeposit">Security deposit (PHP)</label><input id="securityDeposit" name="securityDeposit" type="number" min="0" step="50" defaultValue={securityDepositCents / 100} required /></div><div className="field"><label htmlFor="discount">Approved discount (PHP)</label><input id="discount" name="discount" type="number" min="0" step="50" defaultValue={discountCents / 100} required /></div></div>{error ? <p className="form-error" role="alert">{error}</p> : null}{message ? <p className="form-success" role="status">{message}</p> : null}<button className="button button--primary button--small" type="submit" disabled={loading}>{loading ? "Saving quotation…" : "Save quotation"}</button></form>;
}

"use client";

import Image from "next/image";
import { Banknote, CheckCircle2, Clock3, QrCode, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { formatPeso } from "@/lib/catalog";

type PaymentMethod = "gcash_qr" | "cash_on_hand";
type ReceiptSummary = { id: string; status: string; originalFileName: string; transactionReference: string; paymentDate: string; reviewNotes: string | null; createdAt: string };

export function PaymentButton({ bookingId, amountCents, pendingPaymentId, pendingMethod, receipts = [] }: { bookingId: string; amountCents: number; pendingPaymentId?: string | null; pendingMethod?: string | null; receipts?: ReceiptSummary[] }) {
  const router = useRouter();
  const [method, setMethod] = useState<PaymentMethod>("gcash_qr");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function selectPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError(""); setMessage("");
    const response = await fetch("/api/payments/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookingId, method }) });
    const data = await response.json() as { error?: string; message?: string };
    if (response.ok) { setMessage(data.message || "Payment method recorded."); router.refresh(); } else setError(data.error || "Payment setup is unavailable.");
    setLoading(false);
  }

  if (pendingMethod === "cash_on_hand") return <div className="payment-awaiting"><Banknote size={19} /><div><strong>Cash on hand selected</strong><p>Pay the approved amount at the VSME office. The booking remains pending until an administrator issues and records the official receipt.</p></div></div>;
  if (pendingMethod === "gcash_qr" && pendingPaymentId) return <GcashProofPanel paymentId={pendingPaymentId} amountCents={amountCents} receipts={receipts} />;

  return <form className="payment-method-form" onSubmit={selectPayment}>
    <fieldset>
      <legend>Choose how to pay</legend>
      <label className={method === "gcash_qr" ? "is-selected" : ""}>
        <input type="radio" name="paymentMethod" value="gcash_qr" checked={method === "gcash_qr"} onChange={() => setMethod("gcash_qr")} />
        <span><QrCode size={22} /></span>
        <div><strong>GCash QR</strong><small>Scan the agency QR, then upload the transaction receipt</small></div>
      </label>
      <label className={method === "cash_on_hand" ? "is-selected" : ""}>
        <input type="radio" name="paymentMethod" value="cash_on_hand" checked={method === "cash_on_hand"} onChange={() => setMethod("cash_on_hand")} />
        <span><Banknote size={22} /></span>
        <div><strong>Cash on hand</strong><small>Pay at the VSME office and receive an official receipt</small></div>
      </label>
    </fieldset>
    {error ? <p className="form-error" role="alert">{error}</p> : null}
    {message ? <p className="form-success" role="status">{message}</p> : null}
    <button className="button button--primary button--small" disabled={loading}>{loading ? "Please wait…" : method === "gcash_qr" ? "Show GCash QR" : "Select cash on hand"}</button>
    <p className="form-note">Payment confirmation requires either an approved uploaded GCash receipt or an administrator-recorded on-site cash receipt.</p>
  </form>;
}

function GcashProofPanel({ paymentId, amountCents, receipts }: { paymentId: string; amountCents: number; receipts: ReceiptSummary[] }) {
  const active = receipts.find((receipt) => receipt.status === "submitted");
  const latestRejected = receipts.find((receipt) => receipt.status === "rejected");
  return <div className="gcash-proof-panel">
    <div className="gcash-proof-panel__heading"><div><p className="eyebrow">GCash payment</p><h3>Scan, pay, then upload your receipt</h3><p>Send exactly <strong>{formatPeso(amountCents)}</strong>. VSME will compare your uploaded receipt and transaction reference before confirming the booking.</p></div><span className="status-pill status-pill--warning">Manual review</span></div>
    <div className="gcash-proof-panel__grid">
      <figure className="gcash-qr-card"><Image src="/gcash-qr-development.png" alt="GCash QR code supplied for local development" width={324} height={389} priority /><figcaption><strong>Development QR</strong><span>Replace with VSME’s live GCash merchant QR before accepting customer payments.</span></figcaption></figure>
      <div>
        {active ? <div className="receipt-review-state"><Clock3 size={20} /><div><strong>Receipt under review</strong><p>{active.originalFileName} · reference {active.transactionReference}</p><a className="button button--ghost button--small" href={`/api/payment-receipts/${active.id}/download`} target="_blank" rel="noreferrer">Open uploaded receipt</a></div></div> : <PaymentReceiptUploader paymentId={paymentId} />}
        {latestRejected && !active ? <div className="booking-alert"><strong>Previous receipt rejected</strong><p>{latestRejected.reviewNotes || "Upload a clearer or corrected receipt."}</p></div> : null}
        {receipts.filter((receipt) => receipt.status !== "submitted").length ? <div className="receipt-history"><strong>Receipt history</strong>{receipts.filter((receipt) => receipt.status !== "submitted").map((receipt) => <p key={receipt.id}><span>{receipt.paymentDate} · {receipt.transactionReference}</span><a href={`/api/payment-receipts/${receipt.id}/download`} target="_blank" rel="noreferrer">{receipt.status.replaceAll("_", " ")}</a></p>)}</div> : null}
      </div>
    </div>
  </div>;
}

function PaymentReceiptUploader({ paymentId }: { paymentId: string }) {
  const router = useRouter(); const [loading, setLoading] = useState(false); const [error, setError] = useState(""); const [status, setStatus] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError(""); setStatus("Preparing private upload…");
    const form = new FormData(event.currentTarget); const file = form.get("receipt");
    if (!(file instanceof File) || !file.size) { setError("Choose a receipt image or PDF."); setStatus(""); setLoading(false); return; }
    try {
      const targetResponse = await fetch("/api/uploads/presign", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ filename: file.name, contentType: file.type, size: file.size, purpose: "payment-receipt" }) });
      const target = await targetResponse.json() as { error?: string; objectKey?: string; uploadUrl?: string };
      if (!targetResponse.ok || !target.objectKey || !target.uploadUrl) throw new Error(target.error || "Upload could not start.");
      setStatus("Uploading receipt to private storage…");
      const upload = await fetch(target.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
      if (!upload.ok) throw new Error("Private storage rejected the receipt. Verify the configured bucket CORS policy.");
      setStatus("Submitting receipt for review…");
      const response = await fetch("/api/payment-receipts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ paymentId, objectKey: target.objectKey, originalFileName: file.name, contentType: file.type, transactionReference: form.get("transactionReference"), paymentDate: form.get("paymentDate") }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Receipt registration failed.");
      setStatus("Receipt submitted for VSME review."); event.currentTarget.reset(); router.refresh();
    } catch (cause) { setStatus(""); setError(cause instanceof Error ? cause.message : "Receipt upload failed."); } finally { setLoading(false); }
  }
  return <form className="receipt-upload-form" onSubmit={submit}><div className="receipt-upload-form__title"><Upload size={20} /><div><strong>Upload payment receipt</strong><p>Use the transaction confirmation generated by GCash.</p></div></div><div className="field"><label htmlFor={`receipt-reference-${paymentId}`}>GCash transaction reference</label><input id={`receipt-reference-${paymentId}`} name="transactionReference" minLength={4} maxLength={120} required autoComplete="off" placeholder="Reference number shown in GCash" /></div><div className="field"><label htmlFor={`receipt-date-${paymentId}`}>Payment date</label><input id={`receipt-date-${paymentId}`} name="paymentDate" type="date" max={new Date().toISOString().slice(0, 10)} required /></div><div className="field"><label htmlFor={`receipt-file-${paymentId}`}>Receipt image or PDF · maximum 10 MB</label><input id={`receipt-file-${paymentId}`} name="receipt" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required /></div>{error ? <p className="form-error" role="alert">{error}</p> : null}{status ? <p className="form-success" role="status"><CheckCircle2 size={15} /> {status}</p> : null}<button className="button button--primary button--small" disabled={loading}>{loading ? "Uploading…" : "Submit receipt for review"}</button></form>;
}

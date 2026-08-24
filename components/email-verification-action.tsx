"use client";

import { useState } from "react";

export function EmailVerificationAction() {
  const [loading, setLoading] = useState(false); const [message, setMessage] = useState(""); const [error, setError] = useState("");
  async function send() { setLoading(true); setError(""); setMessage(""); const response = await fetch("/api/auth/resend-verification", { method: "POST" }); const data = await response.json() as { error?: string; message?: string; developmentVerificationUrl?: string }; if (response.ok) setMessage(data.developmentVerificationUrl || data.message || "Verification email sent."); else setError(data.error || "Verification email could not be sent."); setLoading(false); }
  return <div className="inline-action"><button className="button button--ghost button--small" type="button" onClick={send} disabled={loading}>{loading ? "Sending…" : "Resend verification email"}</button>{message ? <p className="form-success">{message}</p> : null}{error ? <p className="form-error">{error}</p> : null}</div>;
}

\n
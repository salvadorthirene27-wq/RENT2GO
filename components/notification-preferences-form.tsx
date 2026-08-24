"use client";

import { useState } from "react";

const categories = ["booking", "document", "payment", "agreement", "withdrawal"] as const;

export function NotificationPreferencesForm({ initial }: { initial: { emailEnabled: boolean; emailCategories: string[] } }) {
  const [loading, setLoading] = useState(false); const [message, setMessage] = useState(""); const [error, setError] = useState("");
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setMessage(""); setError(""); const form = new FormData(event.currentTarget);
    const response = await fetch("/api/notification-preferences", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ emailEnabled: form.get("emailEnabled") === "on", emailCategories: categories.filter((category) => form.get(category) === "on") }) });
    const data = await response.json() as { error?: string }; if (response.ok) setMessage("Delivery preferences saved."); else setError(data.error || "Preferences could not be saved."); setLoading(false);
  }
  return <form className="review-form" onSubmit={submit}><label className="consent"><input name="emailEnabled" type="checkbox" defaultChecked={initial.emailEnabled} /><span>Send transactional email in addition to in-app notifications.</span></label><fieldset className="preference-grid"><legend>Email categories</legend>{categories.map((category) => <label className="consent" key={category}><input name={category} type="checkbox" defaultChecked={initial.emailCategories.includes(category)} /><span>{category[0].toUpperCase() + category.slice(1)} updates</span></label>)}</fieldset><p className="form-note">Security and account-recovery email cannot be disabled here.</p>{error ? <p className="form-error">{error}</p> : null}{message ? <p className="form-success">{message}</p> : null}<button className="button button--primary button--small" disabled={loading}>{loading ? "Saving…" : "Save preferences"}</button></form>;
}

\n
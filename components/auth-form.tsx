"use client";

import Link from "next/link";
import { ArrowRight, Check, Copy, ShieldCheck } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { DemoAccount } from "@/lib/demo-accounts";

export function AuthForm({ mode, demoAccounts = [] }: { mode: "login" | "register"; demoAccounts?: readonly DemoAccount[] }) {
  const router = useRouter();
  const search = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedDemo, setSelectedDemo] = useState<DemoAccount | null>(null);
  const isRegister = mode === "register";

  function chooseDemo(account: DemoAccount) {
    setSelectedDemo(account);
    setError("");
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError("");
    const form = new FormData(event.currentTarget);
    const payload = isRegister ? { fullName: form.get("fullName"), email: form.get("email"), phone: form.get("phone"), password: form.get("password"), accountType: form.get("accountType"), privacyConsent: form.get("privacyConsent") === "on" } : { email: form.get("email"), password: form.get("password") };
    try {
      const response = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json() as { error?: string; redirectTo?: string; user?: { role: string } };
      if (!response.ok) throw new Error(data.error || "The request could not be completed.");
      const requested = search.get("next");
      router.push(requested?.startsWith("/") ? requested : data.redirectTo || "/dashboard");
      router.refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Please try again."); } finally { setLoading(false); }
  }

  return <form onSubmit={submit}>
    {!isRegister && demoAccounts.length ? <section className="demo-access" aria-labelledby="demo-access-title">
      <div className="demo-access__heading"><span><ShieldCheck size={17} /></span><div><strong id="demo-access-title">Explore every workspace</strong><small>Preview accounts use the same access controls and records as regular accounts.</small></div></div>
      <div className="demo-access__grid">
        {demoAccounts.map((account) => <button className={selectedDemo?.email === account.email ? "is-selected" : ""} type="button" key={account.email} onClick={() => chooseDemo(account)}>
          <span>{selectedDemo?.email === account.email ? <Check size={14} /> : <Copy size={14} />}</span>
          <div><strong>{account.role}</strong><small>{account.email}</small></div>
          <ArrowRight size={14} />
        </button>)}
      </div>
      <p>Select a workspace to fill the preview credentials. Preview access is limited to authorized test environments.</p>
    </section> : null}
    <div className="form-grid">
      {isRegister ? <><div className="field field--full"><label htmlFor="fullName">Full name</label><input id="fullName" name="fullName" autoComplete="name" required minLength={2} /></div><div className="field"><label htmlFor="phone">Mobile number</label><input id="phone" name="phone" type="tel" autoComplete="tel" required /></div><div className="field"><label htmlFor="accountType">Account type</label><select id="accountType" name="accountType" defaultValue={search.get("role") === "cosigner" ? "cosigner" : "renter"}><option value="renter">Traveler / renter</option><option value="cosigner">Cosigner</option></select></div></> : null}
      <div className={`field ${isRegister ? "" : "field--full"}`}><label htmlFor="email">Email address</label><input key={`email-${selectedDemo?.email ?? "manual"}`} id="email" name="email" type="email" autoComplete="email" required defaultValue={selectedDemo?.email} /></div>
      <div className={`field ${isRegister ? "" : "field--full"}`}><label htmlFor="password">Password</label><input key={`password-${selectedDemo?.email ?? "manual"}`} id="password" name="password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} required minLength={isRegister ? 10 : 1} defaultValue={selectedDemo?.password} /></div>
      {isRegister ? <label className="consent field--full"><input name="privacyConsent" type="checkbox" required /><span>I agree to the <Link href="/privacy">privacy notice</Link> and consent to the processing of information needed for account and booking services.</span></label> : null}
    </div>
    {error ? <p className="form-error" role="alert">{error}</p> : null}
    <button className="button button--primary button--block" type="submit" disabled={loading}>{loading ? "Please wait…" : isRegister ? "Create account" : "Log in"}</button>
    {!isRegister ? <p className="auth-switch"><Link href="/forgot-password">Forgot your password?</Link></p> : null}
  </form>;
}

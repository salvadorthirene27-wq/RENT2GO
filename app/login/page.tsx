import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { DEMO_ACCOUNTS } from "@/lib/demo-accounts";
export const metadata: Metadata = { title: "Log in" };
export default function LoginPage() {
  const demoAccounts = process.env.NEXT_PUBLIC_DEMO_MODE === "true" ? DEMO_ACCOUNTS : [];
  return <section className="auth-shell"><div className="auth-visual"><div><p className="eyebrow">Rent2Go access</p><span className="auth-visual__status">Four coordinated workspaces</span></div><div><h1>One platform. Every handoff accounted for.</h1><p>Move from customer requests to verified fleet operations, cosigner earnings, and system-wide oversight.</p></div><div className="auth-visual__footer"><span>VSME Travel & Tours</span><span>Legazpi · Bicol</span></div></div><div className="auth-panel"><div><div className="auth-panel__heading"><p className="eyebrow">Secure workspace</p><h2>Log in to Rent2Go</h2><p>Use your assigned account or select an available preview workspace below.</p></div><Suspense fallback={<p>Loading form…</p>}><AuthForm mode="login" demoAccounts={demoAccounts} /></Suspense><p className="auth-switch">New to Rent2Go? <Link href="/register">Create an account</Link></p></div></div></section>;
}

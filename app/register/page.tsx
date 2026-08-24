import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
export const metadata: Metadata = { title: "Create account" };
export default function RegisterPage() { return <section className="auth-shell"><div className="auth-visual"><p className="eyebrow">Join Rent2Go</p><div><h1>A clearer way to travel or grow your fleet.</h1><p>Travelers can request trips immediately. Cosigner accounts are reviewed by VSME before a vehicle is published.</p></div></div><div className="auth-panel"><div><div className="auth-panel__heading"><h2>Create your account</h2><p>Use accurate contact information for booking verification.</p></div><Suspense fallback={<p>Loading form…</p>}><AuthForm mode="register" /></Suspense><p className="auth-switch">Already registered? <Link href="/login">Log in</Link></p></div></div></section>; }

import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/password-recovery-form";
export default function ResetPasswordPage() { return <section className="section"><div className="shell content-narrow"><Suspense fallback={<div className="panel">Loading secure reset…</div>}><ResetPasswordForm /></Suspense></div></section>; }

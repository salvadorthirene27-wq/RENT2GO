"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useState } from "react";

export function LogoutButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  async function logout() { setLoading(true); await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined); router.push("/"); router.refresh(); }
  return <button className={`button button--ghost ${compact ? "button--small" : ""}`} type="button" onClick={logout} disabled={loading}>{compact ? null : "Log out"}<LogOut size={16} aria-label={compact ? "Log out" : undefined} /></button>;
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function NotificationActions({ id, all = false }: { id?: string; all?: boolean }) {
  const router = useRouter(); const [loading, setLoading] = useState(false);
  async function markRead() { setLoading(true); const response = await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(all ? { all: true } : { id }) }); if (response.ok) router.refresh(); setLoading(false); }
  return <button className="button button--ghost button--small" type="button" disabled={loading} onClick={markRead}>{loading ? "Updating…" : all ? "Mark all read" : "Mark read"}</button>;
}

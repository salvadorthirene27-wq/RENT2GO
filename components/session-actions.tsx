"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function SessionActions({ sessionId, current = false, allOther = false }: { sessionId?: string; current?: boolean; allOther?: boolean }) { const router = useRouter(); const [loading, setLoading] = useState(false); async function revoke() { setLoading(true); const response = await fetch(allOther ? "/api/sessions" : `/api/sessions/${sessionId}`, { method: "DELETE" }); const data = await response.json() as { current?: boolean }; if (response.ok && (current || data.current)) { router.push("/login"); router.refresh(); return; } router.refresh(); setLoading(false); } return <button className="button button--ghost button--small" type="button" disabled={loading} onClick={revoke}>{loading ? "Revoking…" : allOther ? "Sign out other sessions" : current ? "Sign out this session" : "Revoke session"}</button>; }

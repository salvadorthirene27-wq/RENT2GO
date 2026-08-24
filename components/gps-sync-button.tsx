"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type SyncResponse = {
  error?: string;
  savedPositions?: number;
  matchedDevices?: number;
};

export function GpsSyncButton() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  async function sync() {
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/gps/sync", { method: "POST" });
      const data = (await response.json()) as SyncResponse;

      if (response.ok) {
        const saved = data.savedPositions || 0;
        const devices = data.matchedDevices || 0;
        setMessage(`${saved} new position${saved === 1 ? "" : "s"} saved from ${devices} connected device${devices === 1 ? "" : "s"}.`);
        router.refresh();
      } else {
        setMessage(data.error || "GPS sync failed.");
      }
    } catch {
      setMessage("GPS sync could not reach the server. Try again in a moment.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="gps-sync-control">
      <button className="button button--primary" onClick={sync} type="button" disabled={loading}>
        <RefreshCw className={loading ? "is-spinning" : ""} size={17} />
        {loading ? "Syncing…" : "Sync GPS now"}
      </button>
      {message ? <p className="form-note" role="status">{message}</p> : null}
    </div>
  );
}

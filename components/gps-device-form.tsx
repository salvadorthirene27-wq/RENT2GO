"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type GpsDeviceFormProps = {
  vehicles: Array<{ id: string; label: string }>;
  providerDevices: Array<{ id: string; label: string; status: string }>;
};

export function GpsDeviceForm({ vehicles, providerDevices }: GpsDeviceFormProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);

    setError("");
    setMessage("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/gps/devices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicleId: form.get("vehicleId"),
          providerDeviceId: form.get("providerDeviceId"),
          label: form.get("label"),
          commandsEnabled: false,
        }),
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setError(data.error || "Device mapping failed.");
        return;
      }

      formElement.reset();
      setMessage("Tracker mapped successfully. Sync GPS to import its positions.");
      router.refresh();
    } catch {
      setError("The tracker could not be mapped. Check the connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!vehicles.length) {
    return <p className="form-note">Every fleet unit already has a mapped tracker, or there are no vehicles.</p>;
  }

  if (!providerDevices.length) {
    return <p className="form-note">No unused Traccar devices are available. Connect or register another device in Traccar, then reload this page.</p>;
  }

  return (
    <form className="gps-device-form" onSubmit={submit}>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="gpsVehicle">Vehicle</label>
          <select id="gpsVehicle" name="vehicleId">
            {vehicles.map((vehicle) => <option value={vehicle.id} key={vehicle.id}>{vehicle.label}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="providerDeviceId">Traccar device ID</label>
          <select id="providerDeviceId" name="providerDeviceId" required>
            {providerDevices.map((device) => <option key={device.id} value={device.id}>{device.label} · {device.status}</option>)}
          </select>
        </div>
        <div className="field field--full">
          <label htmlFor="gpsLabel">Tracker label</label>
          <input id="gpsLabel" name="label" placeholder="Installer label or hardware reference" />
        </div>
      </div>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      {message ? <p className="form-success" role="status">{message}</p> : null}
      <div className="form-actions">
        <button className="button button--ghost" type="submit" disabled={submitting}>
          {submitting ? "Mapping…" : "Map tracker"}
        </button>
      </div>
    </form>
  );
}

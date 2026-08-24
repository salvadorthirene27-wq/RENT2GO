"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type ManagedVehicle = {
  id: string;
  name: string;
  brand: string;
  model: string;
  year: number;
  category: string;
  plateNumber: string | null;
  passengerCapacity: number;
  transmission: string | null;
  fuelType: string | null;
  dailyRateCents: number;
  securityDepositCents: number;
  commissionBasisPoints: number;
  status: string;
  location: string;
  mileageKm: number;
  features: string[];
  coverImage: string | null;
};

export function VehicleEditor({ vehicle, mode = "admin", onSaved }: { vehicle?: ManagedVehicle; mode?: "admin" | "cosigner"; onSaved?: () => void }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const id = vehicle?.id || "new";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setError(""); setMessage("");
    const form = new FormData(event.currentTarget);
    const status = String(form.get("status") || "");
    const payload = {
      name: form.get("name"), brand: form.get("brand"), model: form.get("model"), year: Number(form.get("year")),
      category: form.get("category"), plateNumber: form.get("plateNumber"), passengerCapacity: Number(form.get("passengerCapacity")),
      transmission: form.get("transmission"), fuelType: form.get("fuelType"), dailyRateCents: Number(form.get("dailyRate")) * 100,
      securityDepositCents: Number(form.get("securityDeposit")) * 100,
      commissionBasisPoints: mode === "admin" ? Math.round(Number(form.get("commissionPercent")) * 100) : vehicle?.commissionBasisPoints ?? 3000,
      location: form.get("location"), mileageKm: Number(form.get("mileageKm")),
      features: String(form.get("features") || "").split(",").map((value) => value.trim()).filter(Boolean),
      coverImage: form.get("coverImage"), rateChangeReason: form.get("rateChangeReason"), ...(status ? { status } : {}),
    };
    const response = await fetch(vehicle ? `/api/vehicles/${vehicle.id}` : "/api/vehicles", { method: vehicle ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const data = await response.json() as { error?: string };
    if (response.ok) {
      setMessage(vehicle ? (mode === "cosigner" ? "Vehicle saved and routed for VSME review when required." : "Vehicle catalog record updated.") : "Vehicle added to the catalog.");
      if (!vehicle) event.currentTarget.reset();
      router.refresh(); onSaved?.();
    } else setError(data.error || "The vehicle could not be saved.");
    setLoading(false);
  }

  return <form className="catalog-form" onSubmit={submit}>
    <div className="form-grid">
      <div className="field"><label htmlFor={`brand-${id}`}>Brand</label><input id={`brand-${id}`} name="brand" defaultValue={vehicle?.brand} required /></div>
      <div className="field"><label htmlFor={`model-${id}`}>Model</label><input id={`model-${id}`} name="model" defaultValue={vehicle?.model} required /></div>
      <div className="field"><label htmlFor={`name-${id}`}>Listing name / variant</label><input id={`name-${id}`} name="name" defaultValue={vehicle?.name} required /></div>
      <div className="field"><label htmlFor={`year-${id}`}>Model year</label><input id={`year-${id}`} name="year" type="number" min="1990" max={new Date().getFullYear() + 1} defaultValue={vehicle?.year || new Date().getFullYear()} required /></div>
      <div className="field"><label htmlFor={`category-${id}`}>Category</label><select id={`category-${id}`} name="category" defaultValue={vehicle?.category || "Van"}><option>Van</option><option>SUV</option><option>Sedan</option><option>Truck</option><option>Bus</option></select></div>
      <div className="field"><label htmlFor={`plate-${id}`}>Plate number</label><input id={`plate-${id}`} name="plateNumber" defaultValue={vehicle?.plateNumber || ""} required /></div>
      <div className="field"><label htmlFor={`capacity-${id}`}>Passenger capacity</label><input id={`capacity-${id}`} name="passengerCapacity" type="number" min="1" max="60" defaultValue={vehicle?.passengerCapacity || 5} required /></div>
      <div className="field"><label htmlFor={`transmission-${id}`}>Transmission</label><select id={`transmission-${id}`} name="transmission" defaultValue={vehicle?.transmission || "Automatic"}><option>Automatic</option><option>Manual</option></select></div>
      <div className="field"><label htmlFor={`fuel-${id}`}>Fuel type</label><select id={`fuel-${id}`} name="fuelType" defaultValue={vehicle?.fuelType || "Diesel"}><option>Diesel</option><option>Gasoline</option><option>Hybrid</option><option>Electric</option></select></div>
      <div className="field"><label htmlFor={`rate-${id}`}>Daily rate (PHP)</label><input id={`rate-${id}`} name="dailyRate" type="number" min="500" step="50" defaultValue={(vehicle?.dailyRateCents || 200000) / 100} required /></div>
      <div className="field"><label htmlFor={`deposit-${id}`}>Security deposit (PHP)</label><input id={`deposit-${id}`} name="securityDeposit" type="number" min="0" step="50" defaultValue={(vehicle?.securityDepositCents || 0) / 100} required /></div>
      {mode === "admin" ? <div className="field"><label htmlFor={`commission-${id}`}>Agency commission (%)</label><input id={`commission-${id}`} name="commissionPercent" type="number" min="0" max="100" step="0.01" defaultValue={(vehicle?.commissionBasisPoints ?? 3000) / 100} required /></div> : null}
      <div className="field"><label htmlFor={`location-${id}`}>Operating location</label><input id={`location-${id}`} name="location" defaultValue={vehicle?.location || "Legazpi City, Albay"} required /></div>
      <div className="field"><label htmlFor={`mileage-${id}`}>Current mileage (km)</label><input id={`mileage-${id}`} name="mileageKm" type="number" min="0" defaultValue={vehicle?.mileageKm || 0} required /></div>
      {mode === "admin" ? <div className="field"><label htmlFor={`status-${id}`}>Availability status</label><select id={`status-${id}`} name="status" defaultValue={vehicle && ["reserved", "rented"].includes(vehicle.status) ? "" : vehicle?.status || "available"}>{vehicle && ["reserved", "rented"].includes(vehicle.status) ? <option value="">Keep system status: {vehicle.status}</option> : null}<option value="pending_approval">Pending approval</option><option value="available">Available</option><option value="maintenance">Maintenance</option><option value="inactive">Inactive</option></select></div> : vehicle ? <div className="field"><label htmlFor={`status-${id}`}>Owner availability action</label><select id={`status-${id}`} name="status" defaultValue=""><option value="">Keep current / submit edits</option><option value="maintenance">Mark for maintenance</option><option value="inactive">Make inactive</option></select></div> : null}
      <div className="field field--full"><label htmlFor={`cover-${id}`}>Cover image path</label><input id={`cover-${id}`} name="coverImage" defaultValue={vehicle?.coverImage || ""} placeholder="/fleet_toyota_fortuner.png" /></div>
      <div className="field field--full"><label htmlFor={`features-${id}`}>Features separated by commas</label><input id={`features-${id}`} name="features" defaultValue={vehicle?.features.join(", ")} placeholder="Air-conditioning, Bluetooth, rear camera" /></div>
      {vehicle ? <div className="field field--full"><label htmlFor={`rate-reason-${id}`}>Rate or deposit change reason</label><input id={`rate-reason-${id}`} name="rateChangeReason" placeholder="Required only when changing rate, deposit, or commission" /></div> : null}
    </div>
    {mode === "cosigner" ? <p className="form-note">Changing listing details sends an approved vehicle back to VSME for review. Maintenance and inactive changes take effect immediately.</p> : <p className="form-note">Available vehicles appear in the public fleet and booking form. Reserved and rented states remain controlled by booking operations.</p>}
    {error ? <p className="form-error" role="alert">{error}</p> : null}{message ? <p className="form-success" role="status">{message}</p> : null}
    <button className="button button--primary" type="submit" disabled={loading}>{loading ? "Saving…" : vehicle ? "Save vehicle" : "Add vehicle"}</button>
  </form>;
}

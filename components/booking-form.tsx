"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { CalendarCheck, CheckCircle2 } from "lucide-react";
import { formatPeso, type CatalogTour, type CatalogVehicle } from "@/lib/catalog";

export function BookingForm({ vehicles, tours }: { vehicles: CatalogVehicle[]; tours: CatalogTour[] }) {
  const search = useSearchParams();
  const router = useRouter();
  const initialVehicle = search.get("vehicle");
  const initialTour = search.get("tour");
  const initialKind = initialVehicle ? "vehicle" : initialTour || search.get("type") === "tour" ? "tour" : "vehicle";
  const [kind, setKind] = useState<"vehicle" | "tour" | "custom">(initialKind);
  const [pickupMode, setPickupMode] = useState("branch_pickup");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<{ reference: string; id: string } | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError("");
    const form = new FormData(event.currentTarget);
    const body = { kind, itemId: form.get("itemId") || undefined, startDate: form.get("startDate"), endDate: form.get("endDate"), guestCount: Number(form.get("guestCount")), serviceMode: kind === "tour" ? "with_driver" : form.get("serviceMode"), pickupMode, pickupAddress: form.get("pickupAddress") || undefined, returnAddress: form.get("returnAddress") || undefined, rentalTerm: form.get("rentalTerm"), specialRequests: form.get("specialRequests") || undefined };
    try {
      const response = await fetch("/api/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json() as { error?: string; booking?: { id: string; reference: string } };
      if (response.status === 401) { router.push(`/login?next=${encodeURIComponent(location.pathname + location.search)}`); return; }
      if (!response.ok || !data.booking) throw new Error(data.error || "The request could not be sent.");
      setSuccess(data.booking); event.currentTarget.reset();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Please try again."); } finally { setLoading(false); }
  }

  if (success) return <div className="booking-success panel"><CheckCircle2 size={42} /><p className="eyebrow">Request received</p><h2>{success.reference}</h2><p>Your booking is saved. Continue to the booking workspace to follow the quote, requirements, agreement, and payment.</p><Link className="button button--primary" href={`/dashboard/renter/bookings/${success.id}`}>Open booking details</Link></div>;

  return <form className="panel booking-form" onSubmit={submit}>
    <div className="finder-form__heading"><span className="feature-card__icon"><CalendarCheck /></span><div><h2>Trip details</h2><p>VSME reviews every request before confirmation.</p></div></div>
    <div className="segmented" role="group" aria-label="Booking type">{(["vehicle", "tour", "custom"] as const).map((value) => <button type="button" key={value} className={kind === value ? "is-active" : ""} onClick={() => setKind(value)}>{value === "custom" ? "Custom request" : value}</button>)}</div>
    <div className="form-grid">
      {kind === "vehicle" ? <div className="field field--full"><label htmlFor="itemId">Vehicle</label><select id="itemId" name="itemId" defaultValue={initialVehicle || vehicles[0]?.id} disabled={!vehicles.length} required>{vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.brand} {vehicle.name} · {vehicle.capacity} seats · {formatPeso(vehicle.rateCents)}/day</option>)}</select>{!vehicles.length ? <small>No vehicles are currently marked available.</small> : null}</div> : null}
      {kind === "tour" ? <div className="field field--full"><label htmlFor="tourItemId">Tour package</label><select id="tourItemId" name="itemId" defaultValue={initialTour || tours[0]?.slug} disabled={!tours.length} required>{tours.map((tour) => <option key={tour.id} value={tour.slug}>{tour.name} · {formatPeso(tour.priceCents)}/guest</option>)}</select>{!tours.length ? <small>No tour packages are currently active.</small> : null}</div> : null}
      <div className="field"><label htmlFor="startDate">Start date</label><input id="startDate" name="startDate" type="date" required /></div>
      <div className="field"><label htmlFor="endDate">End date</label><input id="endDate" name="endDate" type="date" required /></div>
      <div className="field"><label htmlFor="guestCount">Number of travelers</label><input id="guestCount" name="guestCount" type="number" min="1" max="60" defaultValue="4" required /></div>
      {kind !== "tour" ? <div className="field"><label htmlFor="serviceMode">Driving arrangement</label><select id="serviceMode" name="serviceMode"><option value="self_drive">Self-drive</option><option value="with_driver">With VSME driver</option></select></div> : null}
      <div className="field"><label htmlFor="rentalTerm">Rental term</label><select id="rentalTerm" name="rentalTerm"><option value="short_term">Short term</option><option value="long_term">Long term / monthly</option></select></div>
      <div className="field field--full"><label htmlFor="pickupMode">Pickup arrangement</label><select id="pickupMode" name="pickupMode" value={pickupMode} onChange={(e) => setPickupMode(e.target.value)}><option value="branch_pickup">Pickup at VSME branch</option><option value="delivery">Deliver to an address</option></select></div>
      {pickupMode === "delivery" ? <div className="field field--full"><label htmlFor="pickupAddress">Delivery address</label><textarea id="pickupAddress" name="pickupAddress" required /></div> : null}
      <div className="field field--full"><label htmlFor="returnAddress">Destination / return location</label><input id="returnAddress" name="returnAddress" placeholder="e.g. Donsol, Sorsogon or VSME branch" /></div>
      <div className="field field--full"><label htmlFor="specialRequests">Trip notes</label><textarea id="specialRequests" name="specialRequests" placeholder="Driver preference, flight arrival, luggage, route, child seats, or accessibility needs" /></div>
    </div>
    {error ? <p className="form-error" role="alert">{error}</p> : null}
    <button className="button button--primary button--block" type="submit" disabled={loading || (kind === "vehicle" ? !vehicles.length : kind === "tour" ? !tours.length : false)}>{loading ? "Saving request…" : "Send booking request"}</button>
    <p className="form-note">Submitting creates a request, not an instant charge. VSME confirms availability, requirements, final pricing, and the agreement before payment.</p>
  </form>;
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type ManagedTour = {
  id: string; name: string; slug: string; location: string; description: string; durationDays: number;
  pricePerPersonCents: number; minimumGuests: number; maximumGuests: number | null;
  seasonalStartMonth: number | null; seasonalEndMonth: number | null; inclusions: string[];
  itinerary: Array<{ day: number; title: string; description: string }>;
  coverImage: string | null; isActive: boolean;
};

export function TourEditor({ tour }: { tour?: ManagedTour }) {
  const router = useRouter(); const [loading, setLoading] = useState(false); const [error, setError] = useState(""); const [message, setMessage] = useState(""); const id = tour?.id || "new";
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError(""); setMessage(""); const form = new FormData(event.currentTarget);
    const maxGuests = String(form.get("maximumGuests") || ""); const startMonth = String(form.get("seasonalStartMonth") || ""); const endMonth = String(form.get("seasonalEndMonth") || "");
    const itinerary = String(form.get("itinerary") || "").split("\n").map((line, index) => { const [title, ...description] = line.split("|").map((value) => value.trim()); return { day: index + 1, title, description: description.join(" | ") || title }; }).filter((item) => item.title);
    const payload = { name: form.get("name"), slug: form.get("slug"), location: form.get("location"), description: form.get("description"), durationDays: Number(form.get("durationDays")), pricePerPersonCents: Number(form.get("pricePerPerson")) * 100, minimumGuests: Number(form.get("minimumGuests")), maximumGuests: maxGuests ? Number(maxGuests) : null, seasonalStartMonth: startMonth ? Number(startMonth) : null, seasonalEndMonth: endMonth ? Number(endMonth) : null, inclusions: String(form.get("inclusions") || "").split(",").map((value) => value.trim()).filter(Boolean), itinerary, coverImage: form.get("coverImage"), rateChangeReason: form.get("rateChangeReason"), isActive: form.get("isActive") === "true" };
    const response = await fetch(tour ? `/api/tours/${tour.id}` : "/api/tours", { method: tour ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const data = await response.json() as { error?: string };
    if (response.ok) { setMessage(tour ? "Tour package updated." : "Tour package created."); if (!tour) event.currentTarget.reset(); router.refresh(); } else setError(data.error || "The tour package could not be saved.");
    setLoading(false);
  }
  return <form className="catalog-form" onSubmit={submit}><div className="form-grid">
    <div className="field"><label htmlFor={`tour-name-${id}`}>Package name</label><input id={`tour-name-${id}`} name="name" defaultValue={tour?.name} required /></div>
    <div className="field"><label htmlFor={`tour-slug-${id}`}>URL slug</label><input id={`tour-slug-${id}`} name="slug" defaultValue={tour?.slug} placeholder="albay-heritage-tour" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" required /></div>
    <div className="field field--full"><label htmlFor={`tour-location-${id}`}>Location / route</label><input id={`tour-location-${id}`} name="location" defaultValue={tour?.location} required /></div>
    <div className="field field--full"><label htmlFor={`tour-description-${id}`}>Public description</label><textarea id={`tour-description-${id}`} name="description" defaultValue={tour?.description} minLength={20} required /></div>
    <div className="field"><label htmlFor={`tour-duration-${id}`}>Duration (days)</label><input id={`tour-duration-${id}`} name="durationDays" type="number" min="1" max="60" defaultValue={tour?.durationDays || 1} required /></div>
    <div className="field"><label htmlFor={`tour-price-${id}`}>Price per guest (PHP)</label><input id={`tour-price-${id}`} name="pricePerPerson" type="number" min="100" step="50" defaultValue={(tour?.pricePerPersonCents || 150000) / 100} required /></div>
    <div className="field"><label htmlFor={`tour-min-${id}`}>Minimum guests</label><input id={`tour-min-${id}`} name="minimumGuests" type="number" min="1" max="60" defaultValue={tour?.minimumGuests || 1} required /></div>
    <div className="field"><label htmlFor={`tour-max-${id}`}>Maximum guests</label><input id={`tour-max-${id}`} name="maximumGuests" type="number" min="1" max="100" defaultValue={tour?.maximumGuests || ""} placeholder="No maximum" /></div>
    <div className="field"><label htmlFor={`tour-start-${id}`}>Season starts (month)</label><input id={`tour-start-${id}`} name="seasonalStartMonth" type="number" min="1" max="12" defaultValue={tour?.seasonalStartMonth || ""} placeholder="Optional" /></div>
    <div className="field"><label htmlFor={`tour-end-${id}`}>Season ends (month)</label><input id={`tour-end-${id}`} name="seasonalEndMonth" type="number" min="1" max="12" defaultValue={tour?.seasonalEndMonth || ""} placeholder="Optional" /></div>
    <div className="field"><label htmlFor={`tour-active-${id}`}>Availability</label><select id={`tour-active-${id}`} name="isActive" defaultValue={String(tour?.isActive ?? true)}><option value="true">Active and bookable</option><option value="false">Inactive</option></select></div>
    <div className="field field--full"><label htmlFor={`tour-cover-${id}`}>Cover image path</label><input id={`tour-cover-${id}`} name="coverImage" defaultValue={tour?.coverImage || ""} placeholder="/tour_cagsawa.jpg" /></div>
    <div className="field field--full"><label htmlFor={`tour-inclusions-${id}`}>Inclusions separated by commas</label><input id={`tour-inclusions-${id}`} name="inclusions" defaultValue={tour?.inclusions.join(", ")} placeholder="Transport, local guide, planned itinerary" /></div>
    <div className="field field--full"><label htmlFor={`tour-itinerary-${id}`}>Day-by-day itinerary</label><textarea id={`tour-itinerary-${id}`} name="itinerary" defaultValue={tour?.itinerary.map((item) => `${item.title} | ${item.description}`).join("\n")} placeholder={"Arrival and orientation | Airport pickup and hotel check-in\nAlbay highlights | Cagsawa Ruins and local food tour"} /><small>Enter one day per line using Title | Description. Day numbers follow the line order.</small></div>
    {tour ? <div className="field field--full"><label htmlFor={`tour-rate-reason-${id}`}>Price change reason</label><input id={`tour-rate-reason-${id}`} name="rateChangeReason" placeholder="Required only when changing the guest price" /></div> : null}
  </div><p className="form-note">Only active packages appear publicly and can accept new booking requests. Seasonal months document the operating window for staff review.</p>{error ? <p className="form-error" role="alert">{error}</p> : null}{message ? <p className="form-success" role="status">{message}</p> : null}<button className="button button--primary" type="submit" disabled={loading}>{loading ? "Saving…" : tour ? "Save tour" : "Add tour package"}</button></form>;
}

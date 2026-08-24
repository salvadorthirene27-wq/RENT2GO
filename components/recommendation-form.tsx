"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";

import { formatPeso, type CatalogTour, type CatalogVehicle } from "@/lib/catalog";
import { recommendTours, recommendVehicles, type RecommendationInput } from "@/lib/recommendations";

const initial: RecommendationInput = { guests: 4, budgetCents: 1200000, tripType: "road_trip", durationDays: 3 };

export function RecommendationForm({ vehicles, tours }: { vehicles: CatalogVehicle[]; tours: CatalogTour[] }) {
  const [input, setInput] = useState(initial);
  const [submitted, setSubmitted] = useState(false);
  const [eventId, setEventId] = useState<string>();
  const results = useMemo(() => input.tripType === "tour" ? recommendTours(input, tours) : recommendVehicles(input, vehicles), [input, tours, vehicles]);

  function update<K extends keyof RecommendationInput>(key: K, value: RecommendationInput[K]) {
    setInput((current) => ({ ...current, [key]: value }));
    setSubmitted(false);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    void fetch("/api/recommendations/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) }).then((response) => response.json()).then((data: { eventId?: string }) => setEventId(data.eventId)).catch(() => undefined);
  }

  function recordSelection(kind: "vehicle" | "tour", catalogId: string) { if (eventId) void fetch("/api/recommendations/events", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ eventId, kind, catalogId }) }).catch(() => undefined); }

  return (
    <div className="finder-layout">
      <form className="panel finder-form" onSubmit={handleSubmit}>
        <div className="finder-form__heading"><span className="feature-card__icon"><Sparkles /></span><div><h2>Tell us about the trip</h2><p>All four answers affect the ranking.</p></div></div>
        <div className="form-grid">
          <div className="field"><label htmlFor="guests">Travelers</label><input id="guests" type="number" min="1" max="50" value={input.guests} onChange={(e) => update("guests", Math.max(1, Number(e.target.value)))} required /></div>
          <div className="field"><label htmlFor="days">Duration in days</label><input id="days" type="number" min="1" max="30" value={input.durationDays} onChange={(e) => update("durationDays", Math.max(1, Number(e.target.value)))} required /></div>
          <div className="field"><label htmlFor="budget">Total budget (PHP)</label><input id="budget" type="number" min="1000" step="500" value={input.budgetCents / 100} onChange={(e) => update("budgetCents", Math.max(100000, Number(e.target.value) * 100))} required /></div>
          <div className="field"><label htmlFor="type">What are you planning?</label><select id="type" value={input.tripType} onChange={(e) => update("tripType", e.target.value as RecommendationInput["tripType"])}><option value="city">City travel</option><option value="road_trip">Road trip</option><option value="group">Group transport</option><option value="tour">Guided tour</option></select></div>
        </div>
        <button className="button button--primary button--block" type="submit">Find suitable options <ArrowRight size={17} /></button>
        <p className="form-note">This is a transparent rules-based recommendation—not generative AI. Capacity, price, and trip-fit rules are visible in every result.</p>
      </form>
      <section className="finder-results" aria-live="polite" aria-label="Recommendations">
        <div className="finder-results__heading"><p className="eyebrow">Your matches</p><h2>{submitted ? `${results.length} suitable options` : "Ready when you are"}</h2></div>
        {submitted ? results.map((result, index) => {
          const item = result.item;
          const href = "slug" in item ? `/tours/${item.slug}` : `/fleet/${item.id}`;
          const rate = "priceCents" in item ? `${formatPeso(item.priceCents)} per guest` : `${formatPeso(item.rateCents)} per day`;
          return <article className="recommendation-card" key={result.item.id}><span className="recommendation-card__rank">{String(index + 1).padStart(2, "0")}</span><div><div className="card-kicker"><span>{Math.max(0, result.score)}% match</span><span>{rate}</span></div><h3>{result.item.name}</h3><ul>{result.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul><Link className="button button--ghost button--small" href={href} onClick={() => recordSelection("priceCents" in item ? "tour" : "vehicle", result.item.id)}>View option <ArrowRight size={15} /></Link></div></article>;
        }) : <div className="finder-placeholder"><Sparkles size={34} /><p>Complete the form and the system will rank currently listed options with an explanation for every match.</p></div>}
      </section>
    </div>
  );
}

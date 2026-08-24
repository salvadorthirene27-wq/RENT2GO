import type { Metadata } from "next";
import { RecommendationForm } from "@/components/recommendation-form";
import { getPublicTours, getPublicVehicles } from "@/lib/catalog-data";

export const metadata: Metadata = { title: "Trip finder", description: "Find a suitable VSME rental vehicle or tour using transparent trip rules." };

export default async function RecommendPage() {
  const [vehicles, tours] = await Promise.all([getPublicVehicles(), getPublicTours()]);
  return <><section className="page-hero"><div className="page-hero__inner shell"><p className="eyebrow">Explainable trip matching</p><h1 className="display-title">Start with the journey, not the inventory.</h1><p>Share what the trip needs. Rent2Go will rank real options and show exactly why they fit. VSME still confirms final availability and safety requirements.</p></div></section><section className="section section--white"><div className="shell"><RecommendationForm vehicles={vehicles} tours={tours} /></div></section></>;
}

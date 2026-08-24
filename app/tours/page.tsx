import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { TourCard } from "@/components/tour-card";
import { getPublicTours } from "@/lib/catalog-data";

export const metadata: Metadata = { title: "Tour packages", description: "Explore curated Bicol experiences from VSME Travel & Tours." };

export default async function ToursPage() {
  const catalog = await getPublicTours();
  return (
    <>
      <section className="page-hero">
        <div className="page-hero__inner shell">
          <p className="eyebrow">Curated Bicol experiences</p>
          <h1 className="display-title">Stories begin beyond the road.</h1>
          <p>Explore local routes planned around transport, trusted activity partners, practical timing, and the places that make Bicol unforgettable.</p>
        </div>
      </section>
      <section className="section section--white">
        <div className="shell">
          <div className="tour-grid" data-stagger>{catalog.map((tour) => <TourCard key={tour.id} tour={tour} />)}</div>
          <div className="cta-band" data-reveal="scale"><div><h2>Have a route in mind? <span>We can coordinate it.</span></h2><p>Send a booking request with your dates, guests, pickup, and notes. VSME will return an approved itinerary and quotation.</p></div><Link className="button button--white" href="/book?type=tour">Plan a custom trip <ArrowRight size={18} /></Link></div>
        </div>
      </section>
    </>
  );
}

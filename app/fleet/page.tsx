import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, ClipboardCheck, ShieldCheck } from "lucide-react";

import { FleetCard } from "@/components/fleet-card";
import { getPublicVehicles } from "@/lib/catalog-data";

export const metadata: Metadata = { title: "Vehicle fleet", description: "Browse rental vehicles managed by VSME Travel & Tours." };

export default async function FleetPage() {
  const catalog = await getPublicVehicles();
  return (
    <>
      <section className="page-hero">
        <div className="page-hero__inner shell">
          <p className="eyebrow">VSME fleet and approved cosigned vehicles</p>
          <h1 className="display-title">Travel well in the right vehicle.</h1>
          <p>Browse representative units from VSME’s network. Rates are starting estimates; your dates, route, driver choice, delivery, and approved availability determine the final quotation.</p>
        </div>
      </section>
      <section className="section section--white">
        <div className="shell">
          <div className="fleet-grid" data-stagger>
            {catalog.map((vehicle) => <FleetCard key={vehicle.id} vehicle={vehicle} />)}
          </div>
          <div className="cta-band" data-reveal="scale">
            <div><h2>Need help choosing? <span>Match the vehicle to the trip.</span></h2><p>The trip finder considers capacity, duration, use, and total budget before it ranks an option.</p></div>
            <Link className="button button--white" href="/recommend">Use trip finder <ArrowRight size={18} /></Link>
          </div>
        </div>
      </section>
      <section className="section section--soft">
        <div className="shell feature-grid" data-stagger>
          <article className="feature-card" data-reveal="card" data-interactive><span className="feature-card__icon"><BadgeCheck /></span><h3>Availability confirmed</h3><p>A request does not double-book a unit. Dates are checked and approved against recorded reservations.</p></article>
          <article className="feature-card" data-reveal="card" data-interactive><span className="feature-card__icon"><ClipboardCheck /></span><h3>Documented handover</h3><p>Photos, condition notes, mileage, fuel, and signatures are attached to the booking before and after use.</p></article>
          <article className="feature-card" data-reveal="card" data-interactive><span className="feature-card__icon"><ShieldCheck /></span><h3>Requirements protected</h3><p>Uploaded IDs and clearances are private files available only to authorized reviewers and the customer who submitted them.</p></article>
        </div>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CalendarDays, Check, ShieldCheck, Users } from "lucide-react";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";

import { getDb } from "@/db";
import { vehicles } from "@/db/schema";
import { formatPeso } from "@/lib/catalog";
import { toCatalogVehicle } from "@/lib/catalog-data";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const [row] = await getDb().select().from(vehicles).where(and(eq(vehicles.slug, id), eq(vehicles.status, "available"))).limit(1);
  const vehicle = row ? toCatalogVehicle(row) : null;
  return vehicle ? { title: `${vehicle.brand} ${vehicle.name}`, description: `Request the ${vehicle.year} ${vehicle.brand} ${vehicle.name} from VSME Travel & Tours.` } : {};
}

export default async function VehicleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [row] = await getDb().select().from(vehicles).where(and(eq(vehicles.slug, id), eq(vehicles.status, "available"))).limit(1);
  const vehicle = row ? toCatalogVehicle(row) : null;
  if (!vehicle) notFound();

  return (
    <section className="section detail-page">
      <div className="shell">
        <Link className="back-link" href="/fleet"><ArrowLeft size={17} /> Back to fleet</Link>
        <div className="detail-grid">
          <div className="detail-media"><Image src={vehicle.image} alt={`${vehicle.brand} ${vehicle.name}`} fill priority sizes="(max-width: 900px) 100vw, 58vw" /></div>
          <article className="detail-panel">
            <p className="eyebrow">{vehicle.year} · {vehicle.category}</p>
            <h1>{vehicle.brand} {vehicle.name}</h1>
            <div className="detail-price"><strong>{formatPeso(vehicle.rateCents)}</strong><span>starting daily rate</span></div>
            <div className="detail-facts">
              <span><Users size={19} /><strong>{vehicle.capacity} seats</strong></span>
              <span><CalendarDays size={19} /><strong>Daily or extended trips</strong></span>
              <span><ShieldCheck size={19} /><strong>Approval required</strong></span>
            </div>
            <h2>Included vehicle features</h2>
            <ul className="feature-list">{vehicle.features.map((feature) => <li key={feature}><Check size={17} /> {feature}</li>)}</ul>
            <p className="form-note">The displayed price is not a binding quotation. VSME confirms route, schedule, driver or self-drive arrangement, delivery/pickup fees, security deposit, and unit availability before payment.</p>
            <Link className="button button--primary button--block" href={`/book?vehicle=${vehicle.id}`}>Request this vehicle</Link>
          </article>
        </div>
      </div>
    </section>
  );
}

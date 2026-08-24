import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Check, Clock3, MapPin } from "lucide-react";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";

import { getDb } from "@/db";
import { tourPackages } from "@/db/schema";
import { formatPeso } from "@/lib/catalog";
import { toCatalogTour } from "@/lib/catalog-data";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const [row] = await getDb().select().from(tourPackages).where(and(eq(tourPackages.slug, slug), eq(tourPackages.isActive, true))).limit(1);
  const tour = row ? toCatalogTour(row) : null;
  return tour ? { title: tour.name, description: tour.description } : {};
}

export default async function TourDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [row] = await getDb().select().from(tourPackages).where(and(eq(tourPackages.slug, slug), eq(tourPackages.isActive, true))).limit(1);
  const tour = row ? toCatalogTour(row) : null;
  if (!tour) notFound();
  return (
    <section className="section detail-page">
      <div className="shell">
        <Link className="back-link" href="/tours"><ArrowLeft size={17} /> Back to tours</Link>
        <div className="detail-grid">
          <div className="detail-media"><Image src={tour.image} alt={tour.name} fill priority sizes="(max-width: 900px) 100vw, 58vw" /></div>
          <article className="detail-panel">
            <p className="eyebrow">Bicol experience</p>
            <h1>{tour.name}</h1>
            <div className="tour-card__meta detail-meta"><span><MapPin size={17} /> {tour.location}</span><span><Clock3 size={17} /> {tour.duration}</span></div>
            <p className="detail-copy">{tour.description}</p>
            <div className="detail-price"><strong>From {formatPeso(tour.priceCents)}</strong><span>per guest</span></div>
            <h2>Package inclusions</h2>
            <ul className="feature-list">{tour.inclusions.map((item) => <li key={item}><Check size={17} /> {item}</li>)}</ul>
            {tour.seasonal ? <p className="notice"><strong>{tour.seasonal}.</strong> VSME confirms operating conditions and partner schedules before approval.</p> : null}
            <Link className="button button--primary button--block" href={`/book?tour=${tour.slug}`}>Request this tour</Link>
          </article>
        </div>
        {row.itinerary.length ? <section className="panel dashboard-section"><p className="eyebrow">Planned experience</p><h2>Tour itinerary</h2><div className="process-list">{row.itinerary.map((item) => <article className="process-step" key={`${item.day}-${item.title}`}><span>{String(item.day).padStart(2, "0")}</span><div><h3>{item.title}</h3><p>{item.description}</p></div><Check aria-hidden="true" /></article>)}</div></section> : null}
      </div>
    </section>
  );
}

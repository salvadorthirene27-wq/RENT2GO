import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Clock3, MapPin } from "lucide-react";

import { formatPeso, type CatalogTour } from "@/lib/catalog";

export function TourCard({ tour }: { tour: CatalogTour }) {
  return (
    <article className="tour-card" data-reveal="card" data-interactive>
      <Link className="tour-card__image" href={`/tours/${tour.slug}`} aria-label={`View ${tour.name}`}>
        <Image src={tour.image} alt={tour.name} fill sizes="(max-width: 720px) 100vw, (max-width: 1020px) 50vw, 33vw" />
      </Link>
      <div className="tour-card__body">
        <div className="tour-card__meta">
          <span><MapPin size={15} /> {tour.location}</span>
          <span><Clock3 size={15} /> {tour.duration}</span>
        </div>
        <h3>{tour.name}</h3>
        <p>{tour.description}</p>
        <div className="tour-card__footer">
          <div className="price">
            <strong>From {formatPeso(tour.priceCents)}</strong>
            <small>per guest</small>
          </div>
          <Link className="button button--ghost button--small" href={`/tours/${tour.slug}`}>
            Explore <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}

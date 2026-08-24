import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Users } from "lucide-react";

import { formatPeso, type CatalogVehicle } from "@/lib/catalog";

export function FleetCard({ vehicle }: { vehicle: CatalogVehicle }) {
  return (
    <article className="fleet-card" data-reveal="card" data-interactive>
      <Link className="fleet-card__image" href={`/fleet/${vehicle.id}`} aria-label={`View ${vehicle.name}`}>
        <Image src={vehicle.image} alt={`${vehicle.year} ${vehicle.brand} ${vehicle.name}`} fill sizes="(max-width: 720px) 100vw, (max-width: 1020px) 50vw, 33vw" />
      </Link>
      <div className="fleet-card__body">
        <div className="card-kicker">
          <span>{vehicle.category}</span>
          {vehicle.badge ? <span className="card-badge">{vehicle.badge}</span> : null}
        </div>
        <h3>{vehicle.brand} {vehicle.name}</h3>
        <div className="fleet-card__features" aria-label="Vehicle features">
          <span><Users size={13} /> {vehicle.capacity} seats</span>
          {vehicle.features.slice(0, 2).map((feature) => <span key={feature}>{feature}</span>)}
        </div>
        <div className="fleet-card__footer">
          <div className="price">
            <strong>{formatPeso(vehicle.rateCents)}</strong>
            <small>starting daily rate</small>
          </div>
          <Link className="button button--ghost button--small" href={`/fleet/${vehicle.id}`}>
            Details <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}

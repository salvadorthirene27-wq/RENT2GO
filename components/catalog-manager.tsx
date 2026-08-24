"use client";

import { useState } from "react";
import { CalendarRange, CarFront, MapPinned, Plus } from "lucide-react";

import { formatPeso } from "@/lib/catalog";
import { TourEditor, type ManagedTour } from "@/components/tour-editor";
import { VehicleEditor, type ManagedVehicle } from "@/components/vehicle-editor";
import { CatalogImageUploader } from "@/components/catalog-image-uploader";

type VehicleRow = ManagedVehicle & { ownerName: string | null; futureBookings: number; nextBookingDate: string | null };
type TourRow = ManagedTour & { futureBookings: number };

export function CatalogManager({ vehicleRows, tourRows }: { vehicleRows: VehicleRow[]; tourRows: TourRow[] }) {
  const [section, setSection] = useState<"vehicles" | "tours">("vehicles");
  return <>
    <div className="catalog-tabs" role="tablist" aria-label="Catalog section"><button role="tab" aria-selected={section === "vehicles"} className={section === "vehicles" ? "is-active" : ""} onClick={() => setSection("vehicles")}><CarFront size={17} /> Vehicles <span>{vehicleRows.length}</span></button><button role="tab" aria-selected={section === "tours"} className={section === "tours" ? "is-active" : ""} onClick={() => setSection("tours")}><MapPinned size={17} /> Tours <span>{tourRows.length}</span></button></div>
    {section === "vehicles" ? <section className="panel catalog-panel" role="tabpanel"><div className="panel-heading"><div><p className="eyebrow">Fleet catalog</p><h2>Vehicles, rates, deposits, and availability</h2></div><span>{vehicleRows.filter((item) => item.status === "available").length} publicly available</span></div>
      <details className="catalog-create"><summary><Plus size={17} /> Add agency vehicle</summary><VehicleEditor /></details>
      <div className="catalog-records">{vehicleRows.map((vehicle) => <details className="catalog-record" key={vehicle.id}><summary><div className="catalog-record__identity"><span className={`availability-dot availability-dot--${vehicle.status}`} /><div><strong>{vehicle.year} {vehicle.brand} {vehicle.name}</strong><p>{vehicle.plateNumber || "Plate pending"} · {vehicle.ownerName || "Agency-owned"}</p></div></div><div className="catalog-record__facts"><span><b>{formatPeso(vehicle.dailyRateCents)}</b>/day</span><span><b>{formatPeso(vehicle.securityDepositCents)}</b> deposit</span><span><CalendarRange size={14} /> {vehicle.futureBookings} upcoming{vehicle.nextBookingDate ? ` · next ${vehicle.nextBookingDate}` : ""}</span><em>{vehicle.status.replaceAll("_", " ")}</em></div></summary><VehicleEditor vehicle={vehicle} /><CatalogImageUploader entityType="vehicle" entityId={vehicle.id} /></details>)}</div>
    </section> : <section className="panel catalog-panel" role="tabpanel"><div className="panel-heading"><div><p className="eyebrow">Tour catalog</p><h2>Packages, guest pricing, seasons, and availability</h2></div><span>{tourRows.filter((item) => item.isActive).length} active packages</span></div>
      <details className="catalog-create"><summary><Plus size={17} /> Add tour package</summary><TourEditor /></details>
      <div className="catalog-records">{tourRows.map((tour) => <details className="catalog-record" key={tour.id}><summary><div className="catalog-record__identity"><span className={`availability-dot ${tour.isActive ? "availability-dot--available" : "availability-dot--inactive"}`} /><div><strong>{tour.name}</strong><p>{tour.location} · {tour.durationDays} day{tour.durationDays === 1 ? "" : "s"}</p></div></div><div className="catalog-record__facts"><span><b>{formatPeso(tour.pricePerPersonCents)}</b>/guest</span><span><CalendarRange size={14} /> {tour.futureBookings} upcoming</span><em>{tour.isActive ? "active" : "inactive"}</em></div></summary><TourEditor tour={tour} /><CatalogImageUploader entityType="tour" entityId={tour.id} /></details>)}</div>
    </section>}
  </>;
}

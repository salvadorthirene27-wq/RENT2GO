import { and, asc, desc, eq, gte, isNull, lte } from "drizzle-orm";
import Link from "next/link";

import { DashboardShell, EmptyState } from "@/components/dashboard-shell";
import { GpsDeviceForm } from "@/components/gps-device-form";
import { GpsRouteMap } from "@/components/gps-route-map";
import { GpsSyncButton } from "@/components/gps-sync-button";
import { getDb } from "@/db";
import { gpsDevices, gpsGeofenceEvents, gpsPositions, vehicles } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { fetchDevices } from "@/lib/traccar";

type FleetSearch = { vehicle?: string; from?: string; to?: string };

function dateValue(value: string | undefined, fallback: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return fallback;
  return Number.isNaN(new Date(`${value}T00:00:00+08:00`).getTime()) ? fallback : value;
}

function manilaDate(offsetDays = 0) {
  return new Date(Date.now() + (8 * 60 * 60 * 1000) + (offsetDays * 24 * 60 * 60 * 1000)).toISOString().slice(0, 10);
}

export default async function FleetOperationsPage({ searchParams }: { searchParams: Promise<FleetSearch> }) {
  await requireUser(["admin", "super_admin"]);
  const search = await searchParams;
  const db = getDb();
  const currentTime = new Date();
  const today = manilaDate();
  const fromValue = dateValue(search.from, today);
  const toValue = dateValue(search.to, today);
  const requestedFrom = new Date(`${fromValue}T00:00:00+08:00`);
  const requestedTo = new Date(`${toValue}T23:59:59.999+08:00`);
  const [from, to] = requestedFrom <= requestedTo ? [requestedFrom, requestedTo] : [requestedTo, requestedFrom];

  const [deviceRows, unmapped, events, providerDevices] = await Promise.all([
    db.select({ device: gpsDevices, vehicle: vehicles })
      .from(gpsDevices)
      .innerJoin(vehicles, eq(vehicles.id, gpsDevices.vehicleId))
      .orderBy(asc(vehicles.brand), asc(vehicles.model)),
    db.select({ id: vehicles.id, brand: vehicles.brand, model: vehicles.model, plate: vehicles.plateNumber })
      .from(vehicles)
      .leftJoin(gpsDevices, eq(gpsDevices.vehicleId, vehicles.id))
      .where(isNull(gpsDevices.id))
      .orderBy(asc(vehicles.brand), asc(vehicles.model)),
    db.select({ event: gpsGeofenceEvents, vehicleName: vehicles.name, brand: vehicles.brand })
      .from(gpsGeofenceEvents)
      .innerJoin(gpsDevices, eq(gpsDevices.id, gpsGeofenceEvents.gpsDeviceId))
      .innerJoin(vehicles, eq(vehicles.id, gpsDevices.vehicleId))
      .orderBy(desc(gpsGeofenceEvents.recordedAt))
      .limit(20),
    fetchDevices().catch(() => []),
  ]);

  const mappedProviderIds = new Set(deviceRows.map(({ device }) => device.providerDeviceId));
  const availableProviderDevices = providerDevices.filter((device) => !mappedProviderIds.has(String(device.id)));

  const registeredDevices = await Promise.all(deviceRows.map(async ({ device, vehicle }) => {
    const [position] = await db.select().from(gpsPositions)
      .where(eq(gpsPositions.gpsDeviceId, device.id))
      .orderBy(desc(gpsPositions.recordedAt))
      .limit(1);
    return { device, vehicle, position };
  }));
  const selected = registeredDevices.find(({ vehicle }) => vehicle.id === search.vehicle) || registeredDevices[0];
  const routeRows = selected ? await db.select().from(gpsPositions)
    .where(and(
      eq(gpsPositions.gpsDeviceId, selected.device.id),
      gte(gpsPositions.recordedAt, from),
      lte(gpsPositions.recordedAt, to),
    ))
    .orderBy(asc(gpsPositions.recordedAt))
    .limit(5000) : [];
  const routePositions = routeRows.filter((position) => {
    const latitude = position.latitudeE7 / 1e7;
    const longitude = position.longitudeE7 / 1e7;
    return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 && !(latitude === 0 && longitude === 0);
  });
  const selectedLabel = selected ? `${selected.vehicle.brand} ${selected.vehicle.model}` : "No mapped vehicle";
  const routePoints = routePositions.map((position) => ({
    id: position.id,
    latitude: position.latitudeE7 / 1e7,
    longitude: position.longitudeE7 / 1e7,
    recordedAt: position.recordedAt.toISOString(),
    speedKph: position.speedKph,
  }));
  const displayedPositions = routePositions.slice(-100).reverse();

  function routeHref(vehicleId: string) {
    const query = new URLSearchParams({ vehicle: vehicleId, from: fromValue, to: toValue });
    return `/dashboard/admin/fleet-operations?${query.toString()}#route-history`;
  }

  return (
    <DashboardShell
      eyebrow="Fleet operations"
      title="Connected vehicle positions"
      description="Monitor live locations, review route history, and respond to geofence events using installed Traccar-compatible GPS devices."
      actions={<GpsSyncButton />}
    >
      <div className="dashboard-grid fleet-operations-grid">
        <section className="panel">
          <div className="panel-heading">
            <div><p className="eyebrow">Live monitoring</p><h2>Registered devices</h2></div>
            <span>{registeredDevices.length} mapped</span>
          </div>
          {registeredDevices.length ? registeredDevices.map(({ device, vehicle, position }) => {
            const stale = !position || currentTime.getTime() - position.recordedAt.getTime() > 30 * 60 * 1000;
            const providerDevice = providerDevices.find((item) => String(item.id) === device.providerDeviceId);
            return (
              <div className="data-row data-row--actions gps-device-row" key={device.id}>
                <div>
                  <strong>{vehicle.brand} {vehicle.model}</strong>
                  <p>{device.label || device.providerDeviceId} · Traccar #{device.providerDeviceId} · {device.protocol || "protocol pending"}{position ? ` · ${position.recordedAt.toLocaleString("en-PH", { timeZone: "Asia/Manila" })}` : ""}</p>
                </div>
                <div className="data-row__right">
                  <span className={`status-pill ${stale ? "status-pill--warning" : ""}`}>
                    {!providerDevice ? "Provider device not found" : !position ? "No position" : stale ? "Stale device" : position.ignition ? "Ignition on" : "Recently received"}
                  </span>
                  <div className="row-actions">
                    {position ? <a className="button button--ghost button--small" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${position.latitudeE7 / 1e7}&mlon=${position.longitudeE7 / 1e7}#map=16/${position.latitudeE7 / 1e7}/${position.longitudeE7 / 1e7}`}>Open position</a> : null}
                    <Link className="button button--ghost button--small" href={routeHref(vehicle.id)}>View route</Link>
                  </div>
                </div>
              </div>
            );
          }) : <EmptyState>No GPS devices are mapped to fleet vehicles yet.</EmptyState>}
        </section>
        <aside className="panel tracker-mapping-panel">
          <div className="panel-heading">
            <div><p className="eyebrow">Device setup</p><h2>Map installed tracker</h2></div>
          </div>
          <GpsDeviceForm
            vehicles={unmapped.map((vehicle) => ({ id: vehicle.id, label: `${vehicle.brand} ${vehicle.model} · ${vehicle.plate || "plate pending"}` }))}
            providerDevices={availableProviderDevices.map((device) => ({ id: String(device.id), label: `${device.name} · device #${device.id}`, status: device.status || "status unknown" }))}
          />
        </aside>
      </div>

      <section className="panel dashboard-section gps-route-panel" id="route-history">
        <div className="panel-heading">
          <div><p className="eyebrow">Route monitoring</p><h2>Vehicle route history</h2></div>
          <span>{selectedLabel} · {routePositions.length} valid point{routePositions.length === 1 ? "" : "s"}</span>
        </div>
        {registeredDevices.length ? <form className="gps-route-filters" method="get">
          <div className="field">
            <label htmlFor="routeVehicle">Vehicle</label>
            <select id="routeVehicle" name="vehicle" defaultValue={selected?.vehicle.id}>
              {registeredDevices.map(({ device, vehicle }) => <option key={device.id} value={vehicle.id}>{vehicle.brand} {vehicle.model}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="routeFrom">From</label>
            <input id="routeFrom" name="from" type="date" defaultValue={fromValue} />
          </div>
          <div className="field">
            <label htmlFor="routeTo">To</label>
            <input id="routeTo" name="to" type="date" defaultValue={toValue} />
          </div>
          <div className="gps-route-filters__actions">
            <button className="button button--primary button--small" type="submit">Show route</button>
            <Link className="button button--ghost button--small" href="/dashboard/admin/fleet-operations#route-history">Today</Link>
          </div>
        </form> : null}

        {routePoints.length ? <>
          <GpsRouteMap points={routePoints} vehicleLabel={selectedLabel} />
          {routePoints.length === 1 ? <p className="form-note gps-route-note">One valid position is available. The route line will appear after the phone sends and synchronizes at least one additional location.</p> : null}
          <details className="gps-route-details">
            <summary>View recorded position details</summary>
            <p>Showing the newest {displayedPositions.length} of {routePositions.length} valid points in this date range.</p>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Recorded</th><th>Coordinates</th><th>Speed</th><th>Ignition</th></tr></thead>
                <tbody>{displayedPositions.map((position) => <tr key={position.id}>
                  <td>{position.recordedAt.toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</td>
                  <td><a target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${position.latitudeE7 / 1e7}&mlon=${position.longitudeE7 / 1e7}`}>{(position.latitudeE7 / 1e7).toFixed(5)}, {(position.longitudeE7 / 1e7).toFixed(5)}</a></td>
                  <td>{position.speedKph ?? 0} km/h</td>
                  <td>{position.ignition == null ? "Unknown" : position.ignition ? "On" : "Off"}</td>
                </tr>)}</tbody>
              </table>
            </div>
          </details>
        </> : <EmptyState>{selected ? "No valid positions were recorded for this vehicle and date range. Keep Traccar Client running, move with the device, then select Sync GPS now." : "Map a Traccar device to a vehicle to begin route monitoring."}</EmptyState>}
      </section>

      <section className="panel dashboard-section">
        <div className="panel-heading">
          <div><p className="eyebrow">Boundary monitoring</p><h2>Recent geofence events</h2></div>
          <span>Latest {events.length}</span>
        </div>
        {events.length ? events.map(({ event, brand, vehicleName }) => <div className="data-row" key={event.id}><div><strong>{brand} {vehicleName} {event.eventType === "geofenceEnter" ? "entered" : "exited"} {event.geofenceName || "a geofence"}</strong><p>{event.recordedAt.toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</p></div></div>) : <EmptyState>No Traccar geofence events have been synchronized.</EmptyState>}
      </section>
    </DashboardShell>
  );
}

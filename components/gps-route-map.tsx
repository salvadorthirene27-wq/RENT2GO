"use client";

import { Clock3, Gauge, MapPinned, Navigation } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

export type GpsRoutePoint = {
  id: string;
  latitude: number;
  longitude: number;
  recordedAt: string;
  speedKph: number | null;
};

type ProjectedPoint = GpsRoutePoint & { x: number; y: number };
type Tile = { key: string; x: number; y: number; url: string };

const TILE_SIZE = 256;
const MAP_HEIGHT = 420;
const MAP_PADDING = 58;

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum);
}

function project(latitude: number, longitude: number, zoom: number) {
  const scale = TILE_SIZE * (2 ** zoom);
  const safeLatitude = clamp(latitude, -85.05112878, 85.05112878);
  const sin = Math.sin((safeLatitude * Math.PI) / 180);
  return {
    x: ((longitude + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  };
}

function distanceKilometers(first: GpsRoutePoint, second: GpsRoutePoint) {
  const radius = 6371;
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = radians(second.latitude - first.latitude);
  const longitudeDelta = radians(second.longitude - first.longitude);
  const value = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(radians(first.latitude)) * Math.cos(radians(second.latitude)) * Math.sin(longitudeDelta / 2) ** 2;
  return radius * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

function routeDistance(points: GpsRoutePoint[]) {
  return points.slice(1).reduce((total, point, index) => total + distanceKilometers(points[index], point), 0);
}

function buildScene(points: GpsRoutePoint[], width: number) {
  const safeWidth = Math.max(width, 320);
  const basePoints = points.map((point) => ({ ...point, ...project(point.latitude, point.longitude, 0) }));
  const minX = Math.min(...basePoints.map((point) => point.x));
  const maxX = Math.max(...basePoints.map((point) => point.x));
  const minY = Math.min(...basePoints.map((point) => point.y));
  const maxY = Math.max(...basePoints.map((point) => point.y));
  const xSpan = Math.max(maxX - minX, 0.00001);
  const ySpan = Math.max(maxY - minY, 0.00001);
  const fittedZoom = Math.floor(Math.min(
    Math.log2((safeWidth - MAP_PADDING * 2) / xSpan),
    Math.log2((MAP_HEIGHT - MAP_PADDING * 2) / ySpan),
    18,
  ));
  const zoom = points.length === 1 ? 16 : clamp(fittedZoom, 3, 18);
  const projected = points.map((point) => ({ ...point, ...project(point.latitude, point.longitude, zoom) }));
  const bounds = {
    minX: Math.min(...projected.map((point) => point.x)),
    maxX: Math.max(...projected.map((point) => point.x)),
    minY: Math.min(...projected.map((point) => point.y)),
    maxY: Math.max(...projected.map((point) => point.y)),
  };
  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerY = (bounds.minY + bounds.maxY) / 2;
  const originX = centerX - safeWidth / 2;
  const originY = centerY - MAP_HEIGHT / 2;
  const tileCount = 2 ** zoom;
  const tiles: Tile[] = [];
  const firstTileX = Math.floor(originX / TILE_SIZE);
  const lastTileX = Math.floor((originX + safeWidth) / TILE_SIZE);
  const firstTileY = Math.floor(originY / TILE_SIZE);
  const lastTileY = Math.floor((originY + MAP_HEIGHT) / TILE_SIZE);

  for (let tileY = firstTileY; tileY <= lastTileY; tileY += 1) {
    if (tileY < 0 || tileY >= tileCount) continue;
    for (let tileX = firstTileX; tileX <= lastTileX; tileX += 1) {
      const wrappedX = ((tileX % tileCount) + tileCount) % tileCount;
      tiles.push({
        key: `${zoom}-${tileX}-${tileY}`,
        x: tileX * TILE_SIZE - originX,
        y: tileY * TILE_SIZE - originY,
        url: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${tileY}.png`,
      });
    }
  }

  return {
    zoom,
    tiles,
    points: projected.map((point): ProjectedPoint => ({ ...point, x: point.x - originX, y: point.y - originY })),
  };
}

export function GpsRouteMap({ points, vehicleLabel }: { points: GpsRoutePoint[]; vehicleLabel: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(760);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const update = () => setWidth(element.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const scene = useMemo(() => buildScene(points, width), [points, width]);
  const totalDistance = useMemo(() => routeDistance(points), [points]);
  const latest = points.at(-1)!;
  const line = scene.points.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
  const start = scene.points[0];
  const end = scene.points.at(-1)!;

  return (
    <div className="gps-route-map" ref={containerRef} role="img" aria-label={`${vehicleLabel} route with ${points.length} recorded GPS points`}>
      <div className="gps-route-map__tiles" aria-hidden="true">
        {scene.tiles.map((tile) => (
          <span
            key={tile.key}
            style={{ left: tile.x, top: tile.y, backgroundImage: `url(${tile.url})` }}
          />
        ))}
      </div>
      <svg className="gps-route-map__trace" viewBox={`0 0 ${width} ${MAP_HEIGHT}`} aria-hidden="true">
        {scene.points.length > 1 ? <>
          <polyline className="gps-route-map__trace-shadow" points={line} />
          <polyline className="gps-route-map__trace-line" points={line} />
        </> : null}
        <circle className="gps-route-map__start-ring" cx={start.x} cy={start.y} r="10" />
        <circle className="gps-route-map__start" cx={start.x} cy={start.y} r="5" />
        {scene.points.length > 1 ? <>
          <circle className="gps-route-map__end-ring" cx={end.x} cy={end.y} r="12" />
          <circle className="gps-route-map__end" cx={end.x} cy={end.y} r="6" />
        </> : null}
      </svg>
      <div className="gps-route-map__summary">
        <span><MapPinned size={14} /> {points.length} point{points.length === 1 ? "" : "s"}</span>
        <strong>{totalDistance < 1 ? `${Math.round(totalDistance * 1000)} m` : `${totalDistance.toFixed(1)} km`}</strong>
      </div>
      <div className="gps-route-map__latest">
        <span><Navigation size={15} /> Latest position</span>
        <strong>{latest.latitude.toFixed(5)}, {latest.longitude.toFixed(5)}</strong>
        <small><Clock3 size={13} /> {new Date(latest.recordedAt).toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</small>
        <small><Gauge size={13} /> {latest.speedKph ?? 0} km/h</small>
      </div>
      <a className="gps-route-map__attribution" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
        © OpenStreetMap contributors · zoom {scene.zoom}
      </a>
    </div>
  );
}

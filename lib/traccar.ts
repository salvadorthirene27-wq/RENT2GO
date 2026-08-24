import "server-only";

export type TraccarPosition = { id: number; deviceId: number; latitude: number; longitude: number; valid?: boolean; speed?: number; course?: number; fixTime?: string; deviceTime?: string; attributes?: Record<string, unknown>; protocol?: string };
export type TraccarEvent = { id: number; type: string; eventTime?: string; deviceId: number; positionId?: number; geofenceId?: number; attributes?: Record<string, unknown> };
export type TraccarGeofence = { id: number; name: string };
export type TraccarDevice = { id: number; name: string; uniqueId: string; status?: string; lastUpdate?: string; category?: string };

export function isTraccarConfigured() { return Boolean(process.env.TRACCAR_BASE_URL && process.env.TRACCAR_API_TOKEN); }

async function traccarFetch(path: string, init?: RequestInit) {
  if (!isTraccarConfigured()) throw new Error("Traccar is not configured.");
  const response = await fetch(`${process.env.TRACCAR_BASE_URL!.replace(/\/$/, "")}/api${path}`, { ...init, headers: { Authorization: `Bearer ${process.env.TRACCAR_API_TOKEN}`, "Content-Type": "application/json", ...(init?.headers || {}) }, cache: "no-store" });
  if (!response.ok) throw new Error(`Traccar returned ${response.status}.`);
  return response;
}

export async function fetchLatestPositions(): Promise<TraccarPosition[]> { return (await traccarFetch("/positions")).json(); }

export async function fetchDevices(): Promise<TraccarDevice[]> { return (await traccarFetch("/devices")).json(); }

function reportQuery(deviceId: number, from: Date, to: Date) { const query = new URLSearchParams({ deviceId: String(deviceId), from: from.toISOString(), to: to.toISOString() }); return query.toString(); }

export async function fetchRoutePositions(deviceId: number, from: Date, to: Date): Promise<TraccarPosition[]> { return (await traccarFetch(`/reports/route?${reportQuery(deviceId, from, to)}`)).json(); }

export async function fetchDeviceEvents(deviceId: number, from: Date, to: Date): Promise<TraccarEvent[]> { return (await traccarFetch(`/reports/events?${reportQuery(deviceId, from, to)}`)).json(); }

export async function fetchGeofences(): Promise<TraccarGeofence[]> { return (await traccarFetch("/geofences")).json(); }

export async function sendDeviceCommand(deviceId: number, type: string) {
  const response = await traccarFetch("/commands/send", { method: "POST", body: JSON.stringify({ id: 0, deviceId, type, attributes: {} }) });
  return response.json() as Promise<Record<string, unknown>>;
}

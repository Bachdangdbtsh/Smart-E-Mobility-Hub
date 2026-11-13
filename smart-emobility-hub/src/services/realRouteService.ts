import type { LatLngTuple } from 'leaflet';
import type { Hub } from '../types/models';
import { hasHubCoordinates } from '../utils/googleMaps';

export type MapPoint = { lat: number; lng: number };

export type RoadSegment = { name: string; distanceMeters: number };

export type WalkingRoute = {
  coordinates: LatLngTuple[];
  distanceMeters: number;
  durationSeconds: number;
  segments: RoadSegment[];
};

type OsrmStep = { name?: string; ref?: string; distance: number };
type OsrmResponse = {
  code: string;
  routes?: Array<{
    distance: number;
    duration: number;
    geometry: { coordinates: Array<[number, number]> };
    legs: Array<{ steps: OsrmStep[] }>;
  }>;
};

const ROUTING_BASE = 'https://routing.openstreetmap.de/routed-foot/route/v1/driving';
let nextRequestTime = 0;

export function distanceBetween(a: MapPoint, b: MapPoint): number {
  const earthRadius = 6371000;
  const radians = Math.PI / 180;
  const deltaLat = (b.lat - a.lat) * radians;
  const deltaLng = (b.lng - a.lng) * radians;
  const angle = Math.sin(deltaLat / 2) ** 2
    + Math.cos(a.lat * radians) * Math.cos(b.lat * radians) * Math.sin(deltaLng / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(angle), Math.sqrt(1 - angle));
}

export function findNearestHub(point: MapPoint, hubs: Hub[]): Hub | null {
  return hubs
    .filter((hub): hub is Hub & MapPoint => hub.status === 'ACTIVE' && hasHubCoordinates(hub))
    .sort((a, b) => distanceBetween(point, a) - distanceBetween(point, b))[0] ?? null;
}

export async function fetchWalkingRoute(start: MapPoint, end: MapPoint, signal?: AbortSignal): Promise<WalkingRoute> {
  // The public OSRM demo allows at most one request per second.
  const delay = Math.max(0, nextRequestTime - Date.now());
  nextRequestTime = Date.now() + delay + 1000;
  if (delay) await new Promise(resolve => setTimeout(resolve, delay));
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

  const url = new URL(`${ROUTING_BASE}/${start.lng},${start.lat};${end.lng},${end.lat}`);
  url.searchParams.set('overview', 'full');
  url.searchParams.set('geometries', 'geojson');
  url.searchParams.set('steps', 'true');
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error('Dịch vụ định tuyến hiện không phản hồi. Vui lòng thử lại.');

  const data = await response.json() as OsrmResponse;
  const route = data.routes?.[0];
  if (data.code !== 'Ok' || !route?.geometry?.coordinates?.length) {
    throw new Error('Không tìm được đường đi giữa vị trí của bạn và Hub này.');
  }

  return {
    coordinates: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
    distanceMeters: route.distance,
    durationSeconds: route.duration,
    segments: route.legs.flatMap(leg => leg.steps)
      .filter(step => step.distance > 0)
      .map(step => ({
        name: step.name?.trim() || step.ref?.trim() || 'Lối đi chưa có tên',
        distanceMeters: step.distance,
      })),
  };
}

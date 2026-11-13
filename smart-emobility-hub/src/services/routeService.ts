import { demoEdges, demoNodes } from '../data/demoGraph';
import { dijkstra } from '../utils/dijkstra';
import { getHubSummary } from './hubService';
import type { AppState, Hub } from '../types/models';

export function getCampusRoute(startId: string, endId: string) {
  return dijkstra(demoNodes, demoEdges, startId, endId);
}

function nearestHub(state: AppState, nodeId: string, predicate: (hub: Hub) => boolean): Hub | null {
  const options = state.hubs.filter(predicate).map(hub => ({ hub, path: getCampusRoute(nodeId, hub.id) }))
    .filter((item): item is { hub: Hub; path: NonNullable<typeof item.path> } => item.path !== null);
  options.sort((a, b) => a.path.distanceMeters - b.path.distanceMeters);
  return options[0]?.hub ?? null;
}

export function getElectricJourney(state: AppState, startId: string, endId: string) {
  const pickup = nearestHub(state, startId, hub => hub.status === 'ACTIVE' && getHubSummary(state, hub).availableVehicles > 0);
  if (!pickup) return { error: 'Không có Hub lấy xe nào có phương tiện đủ pin và khả dụng.' } as const;
  const dropoff = nearestHub(state, endId, hub => hub.status === 'ACTIVE' && hub.id !== pickup.id && getHubSummary(state, hub).freeParking > 0);
  if (!dropoff) return { error: 'Không có Hub trả xe nào còn chỗ đỗ.' } as const;
  const walkToPickup = getCampusRoute(startId, pickup.id);
  const ride = getCampusRoute(pickup.id, dropoff.id);
  const walkToDestination = getCampusRoute(dropoff.id, endId);
  if (!walkToPickup || !ride || !walkToDestination) return { error: 'Không tìm được tuyến đường kết nối các Hub.' } as const;
  return { pickup, dropoff, walkToPickup, ride, walkToDestination, distanceMeters: walkToPickup.distanceMeters + ride.distanceMeters + walkToDestination.distanceMeters } as const;
}

import type { AppState, Hub, Vehicle } from '../types/models';

export const MIN_RENTAL_BATTERY = 20;

export function isRentable(vehicle: Vehicle): boolean {
  return vehicle.status === 'AVAILABLE' && vehicle.batteryPercent >= MIN_RENTAL_BATTERY;
}

export function getHubSummary(state: AppState, hub: Hub) {
  const usage = state.parkingUsageByHub[hub.id] ?? { occupiedParkingSlots: 0, reservedParkingSlots: 0 };
  const vehicles = state.vehicles.filter(vehicle => vehicle.currentHubId === hub.id);
  const ports = state.chargingPorts.filter(port => port.hubId === hub.id);
  return {
    hub, vehicles, ports,
    availableVehicles: vehicles.filter(isRentable).length,
    freeParking: Math.max(0, hub.totalParkingSlots - usage.occupiedParkingSlots - usage.reservedParkingSlots),
    freePorts: ports.filter(port => port.status === 'AVAILABLE').length,
    occupiedParking: usage.occupiedParkingSlots,
    reservedParking: usage.reservedParkingSlots,
    loadPercent: hub.totalParkingSlots ? Math.round(100 * (usage.occupiedParkingSlots + usage.reservedParkingSlots) / hub.totalParkingSlots) : 0,
  };
}

export function searchHubs(state: AppState, query: string, filter: 'ALL' | 'VEHICLES' | 'CHARGING' = 'ALL') {
  const normalized = query.trim().toLocaleLowerCase('vi');
  return state.hubs.map(hub => getHubSummary(state, hub)).filter(summary =>
    summary.hub.name.toLocaleLowerCase('vi').includes(normalized)
    && (filter === 'ALL' || (filter === 'VEHICLES' ? summary.availableVehicles > 0 : summary.freePorts > 0)),
  );
}

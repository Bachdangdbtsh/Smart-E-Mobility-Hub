import { demoHubs, demoParkingUsage } from '../data/demoHubs';
import { demoVehicles } from '../data/demoVehicles';
import { demoPorts } from '../data/demoPorts';
import { demoUsers } from '../data/demoUsers';
import type { AppState } from '../types/models';

export const SCHEMA_VERSION = 2;
export const APP_STORAGE_KEY = 'smart-hub-mvp:v2';

export function createInitialState(): AppState {
  return structuredClone({
    schemaVersion: SCHEMA_VERSION,
    hubs: demoHubs,
    vehicles: demoVehicles,
    chargingPorts: demoPorts,
    rentals: [],
    chargingSessions: [],
    parkingUsageByHub: demoParkingUsage,
    demoUsers,
  });
}

export function loadAppState(storage: Storage = localStorage): { state: AppState; recovered: boolean } {
  const raw = storage.getItem(APP_STORAGE_KEY);
  if (raw === null) return { state: createInitialState(), recovered: false };
  try {
    const value: unknown = JSON.parse(raw);
    if (!isAppState(value)) throw new Error('Invalid saved state');
    // Keep saved Hub data while adding locations introduced by newer demo seeds.
    const hubs: AppState['hubs'] = value.hubs.map(hub => {
      const seed = demoHubs.find(item => item.id === hub.id);
      return { ...hub, lat: seed?.lat ?? hub.lat, lng: seed?.lng ?? hub.lng };
    });
    const savedIds = new Set(hubs.map(hub => hub.id));
    hubs.push(...demoHubs.filter(hub => !savedIds.has(hub.id)));
    const chargingPorts = value.chargingPorts.map(port => port.status === 'RESERVED'
      && value.chargingSessions.some(session => session.portId === port.id && session.status === 'SCHEDULED')
      && !value.chargingSessions.some(session => session.portId === port.id && session.status === 'RESERVED')
      ? { ...port, status: 'AVAILABLE' as const } : port);
    const savedPortIds = new Set(chargingPorts.map(port => port.id));
    chargingPorts.push(...demoPorts.filter(port => !savedPortIds.has(port.id)));
    const vehicles = [...value.vehicles];
    const savedVehicleIds = new Set(vehicles.map(vehicle => vehicle.id));
    vehicles.push(...demoVehicles.filter(vehicle => !savedVehicleIds.has(vehicle.id)));
    return {
      state: {
        ...value,
        hubs,
        vehicles,
        chargingPorts,
        parkingUsageByHub: { ...demoParkingUsage, ...value.parkingUsageByHub },
      },
      recovered: false,
    };
  } catch {
    storage.removeItem(APP_STORAGE_KEY);
    return { state: createInitialState(), recovered: true };
  }
}

function isAppState(value: unknown): value is AppState {
  if (typeof value !== 'object' || value === null) return false;
  const state = value as Partial<AppState>;
  return state.schemaVersion === SCHEMA_VERSION
    && Array.isArray(state.hubs) && Array.isArray(state.vehicles)
    && Array.isArray(state.chargingPorts) && Array.isArray(state.rentals)
    && Array.isArray(state.chargingSessions) && Array.isArray(state.demoUsers)
    && typeof state.parkingUsageByHub === 'object' && state.parkingUsageByHub !== null;
}

export function saveAppState(state: AppState, storage: Storage = localStorage): void {
  storage.setItem(APP_STORAGE_KEY, JSON.stringify(state));
}

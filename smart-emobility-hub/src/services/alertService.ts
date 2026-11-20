import type { AppState, Hub } from '../types/models';
import { getHubSummary } from './hubService';

export type HubAlert = {
  hubId: string;
  parkingPercent: number;
  freePortPercent: number | null;
  reasons: string[];
  isOverloaded: boolean;
};

/** Derive alerts from the current demo state; no persisted alert or IoT feed. */
export function getHubAlert(state: AppState, hub: Hub): HubAlert {
  const summary = getHubSummary(state, hub);
  const usedParking = summary.occupiedParking + summary.reservedParking;
  const parkingPercent = hub.totalParkingSlots > 0
    ? Math.round((usedParking / hub.totalParkingSlots) * 100)
    : 0;
  const freePortPercent = summary.ports.length > 0
    ? Math.round((summary.freePorts / summary.ports.length) * 100)
    : null;
  const reasons: string[] = [];

  // Compare raw ratios, not rounded display percentages, at the thresholds.
  if (hub.totalParkingSlots > 0 && usedParking / hub.totalParkingSlots >= 0.9) {
    reasons.push('Chỗ đỗ gần đầy');
  }
  if (summary.ports.length > 0 && summary.freePorts / summary.ports.length <= 0.1) {
    reasons.push('Cổng sạc gần hết');
  }

  return { hubId: hub.id, parkingPercent, freePortPercent, reasons, isOverloaded: reasons.length > 0 };
}

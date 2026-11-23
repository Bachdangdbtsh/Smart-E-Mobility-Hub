import type { AppState } from '../types/models';
import { parsePolicyConfig, type PolicyConfig } from './policyEngine';
import type { SimulationRuntime } from './simulationRunner';
export const SIMULATION_STORAGE_KEY = 'smartSimState';
export interface SimulationSnapshot { beforeState: AppState; simState: AppState; policyConfig: PolicyConfig; mode: 'manual' | 'auto'; runtime?: SimulationRuntime; }
export function saveSimulationSnapshot(snapshot: SimulationSnapshot): void { localStorage.setItem(SIMULATION_STORAGE_KEY, JSON.stringify(snapshot)); }
export function loadSimulationSnapshot(): SimulationSnapshot | null {
  try {
    const raw = localStorage.getItem(SIMULATION_STORAGE_KEY);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') return null;
    const snapshot = value as Partial<SimulationSnapshot>;
    if (!isSnapshotState(snapshot.beforeState) || !isSnapshotState(snapshot.simState)) return null;
    return {
      beforeState: snapshot.beforeState,
      simState: snapshot.simState,
      policyConfig: parsePolicyConfig(snapshot.policyConfig),
      mode: snapshot.mode === 'auto' ? 'auto' : 'manual',
      runtime: snapshot.runtime && typeof snapshot.runtime.virtualSeconds === 'number' && Array.isArray(snapshot.runtime.inTransit) ? snapshot.runtime : undefined,
    };
  } catch {
    return null;
  }
}

function isSnapshotState(value: unknown): value is AppState {
  if (!value || typeof value !== 'object') return false;
  const state = value as Partial<AppState>;
  return Array.isArray(state.hubs)
    && Array.isArray(state.vehicles)
    && Array.isArray(state.rentals)
    && Array.isArray(state.chargingSessions)
    && Array.isArray(state.chargingPorts)
    && !!state.parkingUsageByHub && typeof state.parkingUsageByHub === 'object'
    && (!state.violationLog || Array.isArray(state.violationLog));
}
export function clearSimulationSnapshot(): void { localStorage.removeItem(SIMULATION_STORAGE_KEY); }

import type { AppState, Vehicle } from '../types/models';
import type { PolicyConfig } from './policyEngine';
import { getRoadsOnRoute, sampleRoads } from './roadNetwork';
import { getHubSummary, isRentable } from './hubService';

export const SIM_TICK_MS = 500;
export const SIM_TICK_SECONDS = 15;
const NORMAL_KMH = 40;
const TRAFFIC_KMH = 12;

export type JourneyEvent = { timeSeconds: number; type: string; detail: string; vehicleCode?: string };
export type TransitSegment = { roadId: string; fromHubId: string; toHubId: string; distanceMeters: number; durationSeconds: number };
export type TransitVehicle = { vehicleId: string; vehicleCode: string; fromHubId: string; toHubId: string; segments: TransitSegment[]; segmentIndex: number; segmentElapsedSeconds: number; startedAtSeconds: number; distanceMeters: number };
export type SimCharging = { vehicleId: string; hubId: string; portId: string; remainingSeconds: number };
export type SimQueue = { vehicleId: string; hubId: string };
export type SimulationRuntime = {
  virtualSeconds: number;
  randomState: number;
  inTransit: TransitVehicle[];
  charging: SimCharging[];
  chargingQueue: SimQueue[];
  visitedHubs: Record<string, Record<string, number>>;
  completedTrips: number;
  forbiddenEntries: number;
  trafficTraversals: number;
  trafficSeconds: number;
  trafficDelaySeconds: number;
  parkingAlerts: string[];
  chargingAlerts: string[];
  journeyLog: JourneyEvent[];
  departuresByHub: Record<string, number>;
};

export function createSimulationRuntime(state: AppState, seed = Date.now()): SimulationRuntime {
  return {
    virtualSeconds: 7 * 3600, randomState: seed >>> 0,
    inTransit: [], charging: [], chargingQueue: [],
    visitedHubs: Object.fromEntries(state.vehicles.map(vehicle => [vehicle.id, vehicle.currentHubId ? { [vehicle.currentHubId]: 1 } : {}])),
    completedTrips: 0, forbiddenEntries: 0, trafficTraversals: 0, trafficSeconds: 0, trafficDelaySeconds: 0,
    parkingAlerts: [], chargingAlerts: [], journeyLog: [], departuresByHub: {},
  };
}

function random(runtime: SimulationRuntime): number {
  runtime.randomState = (Math.imul(runtime.randomState, 1664525) + 1013904223) >>> 0;
  return runtime.randomState / 4294967296;
}

function log(runtime: SimulationRuntime, type: string, detail: string, vehicleCode?: string) {
  runtime.journeyLog.push({ timeSeconds: runtime.virtualSeconds, type, detail, vehicleCode });
}

function usageChange(state: AppState, hubId: string, difference: number) {
  const usage = state.parkingUsageByHub[hubId] ?? { occupiedParkingSlots: 0, reservedParkingSlots: 0 };
  state.parkingUsageByHub[hubId] = { ...usage, occupiedParkingSlots: Math.max(0, usage.occupiedParkingSlots + difference) };
}

function routeSegments(fromHubId: string, toHubId: string, policy: PolicyConfig): TransitSegment[] {
  let current = fromHubId;
  return getRoadsOnRoute(fromHubId, toHubId).flatMap(roadId => {
    const road = sampleRoads.find(item => item.properties.id === roadId)?.properties;
    if (!road) return [];
    const next = road.fromHubId === current ? road.toHubId : road.fromHubId;
    const speed = policy.highTrafficRoutes.includes(roadId) ? TRAFFIC_KMH : NORMAL_KMH;
    const segment = { roadId, fromHubId: current, toHubId: next, distanceMeters: road.distanceMeters, durationSeconds: road.distanceMeters / (speed * 1000 / 3600) };
    current = next;
    return [segment];
  });
}

function enterSegment(state: AppState, runtime: SimulationRuntime, transit: TransitVehicle, policy: PolicyConfig) {
  const segment = transit.segments[transit.segmentIndex];
  if (!segment || !policy.forbiddenZones.includes(segment.roadId)) return;
  const road = sampleRoads.find(item => item.properties.id === segment.roadId)?.properties;
  const fee = policy.violationFees.forbiddenRoad;
  const message = `${transit.vehicleCode} đi vào đường cấm ${segment.roadId} (${road?.name ?? segment.roadId}) lúc ${formatVirtualTime(runtime.virtualSeconds)}.`;
  state.violationLog = [...(state.violationLog ?? []), { id: `sim-${runtime.journeyLog.length}-${transit.vehicleId}-${segment.roadId}`, action: 'forbiddenRoad', message, fee, createdAt: new Date().toISOString() }];
  state.totalViolationFee = (state.totalViolationFee ?? 0) + fee;
  runtime.forbiddenEntries++;
  log(runtime, 'forbidden', message, transit.vehicleCode);
}

function parkingWarning(state: AppState, runtime: SimulationRuntime, hubId: string) {
  const hub = state.hubs.find(item => item.id === hubId);
  if (!hub) return;
  const summary = getHubSummary(state, hub);
  if (summary.loadPercent < 90 || runtime.parkingAlerts.includes(hubId)) return;
  runtime.parkingAlerts.push(hubId);
  log(runtime, 'parking-overload', `${hub.name}: chỗ đỗ đã sử dụng ${summary.loadPercent}%.`);
}

function startCharging(state: AppState, runtime: SimulationRuntime, vehicle: Vehicle, hubId: string) {
  const port = state.chargingPorts.find(item => item.hubId === hubId && item.status === 'AVAILABLE');
  vehicle.status = 'CHARGING';
  if (!port) {
    runtime.chargingQueue.push({ vehicleId: vehicle.id, hubId });
    if (!runtime.chargingAlerts.includes(hubId)) {
      runtime.chargingAlerts.push(hubId);
      log(runtime, 'charging-overload', `${state.hubs.find(hub => hub.id === hubId)?.name ?? hubId}: hết cổng sạc, xe phải chờ.`);
    }
    return;
  }
  port.status = 'CHARGING';
  runtime.charging.push({ vehicleId: vehicle.id, hubId, portId: port.id, remainingSeconds: 10 * 60 });
  log(runtime, 'charging-start', `${vehicle.code} bắt đầu sạc tại ${hubId}.`, vehicle.code);
}

function arrive(state: AppState, runtime: SimulationRuntime, transit: TransitVehicle) {
  const vehicle = state.vehicles.find(item => item.id === transit.vehicleId);
  if (!vehicle) return;
  const hub = state.hubs.find(item => item.id === transit.toHubId);
  if (!hub || getHubSummary(state, hub).freeParking < 1) {
    const fallback = state.hubs.find(item => item.status === 'ACTIVE' && getHubSummary(state, item).freeParking > 0) ?? state.hubs.find(item => item.id === transit.fromHubId);
    if (!fallback) return;
    log(runtime, 'parking-overload', `${hub?.name ?? transit.toHubId} hết chỗ đỗ; ${vehicle.code} chuyển sang ${fallback.name}.`, vehicle.code);
    if (!runtime.parkingAlerts.includes(transit.toHubId)) runtime.parkingAlerts.push(transit.toHubId);
    transit.toHubId = fallback.id;
  }
  vehicle.currentHubId = transit.toHubId;
  vehicle.status = 'AVAILABLE';
  vehicle.batteryPercent = Math.max(0, vehicle.batteryPercent - Math.ceil(transit.distanceMeters / 1000 * 2));
  usageChange(state, transit.toHubId, 1);
  runtime.visitedHubs[vehicle.id] ??= {};
  runtime.visitedHubs[vehicle.id][transit.toHubId] = (runtime.visitedHubs[vehicle.id][transit.toHubId] ?? 0) + 1;
  runtime.completedTrips++;
  log(runtime, 'arrive', `${vehicle.code} đến ${state.hubs.find(item => item.id === transit.toHubId)?.name ?? transit.toHubId}.`, vehicle.code);
  parkingWarning(state, runtime, transit.toHubId);
  if (vehicle.batteryPercent < 30 || random(runtime) < 0.2) startCharging(state, runtime, vehicle, transit.toHubId);
}

function tickCharging(state: AppState, runtime: SimulationRuntime) {
  for (const charging of [...runtime.charging]) {
    charging.remainingSeconds -= SIM_TICK_SECONDS;
    if (charging.remainingSeconds > 0) continue;
    const vehicle = state.vehicles.find(item => item.id === charging.vehicleId);
    const port = state.chargingPorts.find(item => item.id === charging.portId);
    if (vehicle) { vehicle.status = 'AVAILABLE'; vehicle.batteryPercent = Math.min(100, vehicle.batteryPercent + 60); }
    if (port) port.status = 'AVAILABLE';
    runtime.charging = runtime.charging.filter(item => item.vehicleId !== charging.vehicleId);
    log(runtime, 'charging-complete', `${vehicle?.code ?? charging.vehicleId} sạc xong.`, vehicle?.code);
  }
  for (const queued of [...runtime.chargingQueue]) {
    const port = state.chargingPorts.find(item => item.hubId === queued.hubId && item.status === 'AVAILABLE');
    const vehicle = state.vehicles.find(item => item.id === queued.vehicleId);
    if (!port || !vehicle) continue;
    runtime.chargingQueue = runtime.chargingQueue.filter(item => item.vehicleId !== queued.vehicleId);
    startCharging(state, runtime, vehicle, queued.hubId);
  }
}

function completeSegment(state: AppState, runtime: SimulationRuntime, transit: TransitVehicle, policy: PolicyConfig) {
  const segment = transit.segments[transit.segmentIndex];
  if (policy.highTrafficRoutes.includes(segment.roadId)) {
    runtime.trafficTraversals++;
    runtime.trafficSeconds += segment.durationSeconds;
    runtime.trafficDelaySeconds += segment.durationSeconds - segment.distanceMeters / (NORMAL_KMH * 1000 / 3600);
  }
  transit.segmentIndex++;
  transit.segmentElapsedSeconds = 0;
  if (transit.segmentIndex < transit.segments.length) enterSegment(state, runtime, transit, policy);
}

function tickTransit(state: AppState, runtime: SimulationRuntime, policy: PolicyConfig) {
  for (const transit of [...runtime.inTransit]) {
    let remaining = SIM_TICK_SECONDS;
    while (remaining > 0 && transit.segmentIndex < transit.segments.length) {
      const segment = transit.segments[transit.segmentIndex];
      const step = Math.min(remaining, segment.durationSeconds - transit.segmentElapsedSeconds);
      transit.segmentElapsedSeconds += step;
      remaining -= step;
      if (transit.segmentElapsedSeconds + 1e-6 < segment.durationSeconds) break;
      completeSegment(state, runtime, transit, policy);
    }
    if (transit.segmentIndex >= transit.segments.length) {
      runtime.inTransit = runtime.inTransit.filter(item => item.vehicleId !== transit.vehicleId);
      arrive(state, runtime, transit);
    }
  }
}

function spawnTrips(state: AppState, runtime: SimulationRuntime, policy: PolicyConfig) {
  runtime.departuresByHub ??= {};
  for (const vehicle of state.vehicles) {
    if (!isRentable(vehicle) || !vehicle.currentHubId) continue;
    const origin = vehicle.currentHubId;
    const priority = origin === 'ktx-a' || origin === 'ktx-b' || origin === 'metro';
    // Give the three large origins roughly two more departures than other Hubs per run.
    if ((runtime.departuresByHub[origin] ?? 0) >= (priority ? 4 : 2)) continue;
    if (random(runtime) >= (priority ? 0.25 : 0.08)) continue;
    const candidates = state.hubs.filter(hub => hub.status === 'ACTIVE' && hub.id !== origin
      && (runtime.visitedHubs[vehicle.id]?.[hub.id] ?? 0) < 2
      && getHubSummary(state, hub).freeParking > runtime.inTransit.filter(item => item.toHubId === hub.id).length);
    if (!candidates.length) continue;
    const destination = candidates[Math.floor(random(runtime) * candidates.length)];
    const segments = routeSegments(origin, destination.id, policy);
    if (!segments.length) continue;
    const transit: TransitVehicle = { vehicleId: vehicle.id, vehicleCode: vehicle.code, fromHubId: origin, toHubId: destination.id, segments, segmentIndex: 0, segmentElapsedSeconds: 0, startedAtSeconds: runtime.virtualSeconds, distanceMeters: segments.reduce((sum, item) => sum + item.distanceMeters, 0) };
    vehicle.status = 'IN_USE';
    vehicle.currentHubId = null;
    usageChange(state, origin, -1);
    runtime.inTransit.push(transit);
    runtime.departuresByHub[origin] = (runtime.departuresByHub[origin] ?? 0) + 1;
    log(runtime, 'depart', `${vehicle.code} rời ${state.hubs.find(hub => hub.id === origin)?.name ?? origin} đến ${destination.name}.`, vehicle.code);
    enterSegment(state, runtime, transit, policy);
  }
}

export function advanceSimulation(previousState: AppState, previousRuntime: SimulationRuntime, policy: PolicyConfig): { state: AppState; runtime: SimulationRuntime } {
  const state = structuredClone(previousState);
  const runtime = structuredClone(previousRuntime);
  runtime.virtualSeconds += SIM_TICK_SECONDS;
  tickCharging(state, runtime);
  tickTransit(state, runtime, policy);
  spawnTrips(state, runtime, policy);
  for (const hub of state.hubs) parkingWarning(state, runtime, hub.id);
  return { state, runtime };
}

export function settleSimulation(previousState: AppState, previousRuntime: SimulationRuntime): { state: AppState; runtime: SimulationRuntime } {
  const state = structuredClone(previousState);
  const runtime = structuredClone(previousRuntime);
  for (const transit of runtime.inTransit) {
    const vehicle = state.vehicles.find(item => item.id === transit.vehicleId);
    if (!vehicle) continue;
    vehicle.status = 'AVAILABLE';
    vehicle.currentHubId = transit.fromHubId;
    usageChange(state, transit.fromHubId, 1);
    log(runtime, 'cancelled', `${vehicle.code}: chuyến chưa hoàn tất được hoàn về Hub xuất phát.`, vehicle.code);
  }
  runtime.inTransit = [];
  for (const charging of runtime.charging) {
    const port = state.chargingPorts.find(item => item.id === charging.portId);
    if (port) port.status = 'AVAILABLE';
  }
  for (const item of [...runtime.charging, ...runtime.chargingQueue]) {
    const vehicle = state.vehicles.find(candidate => candidate.id === item.vehicleId);
    if (vehicle) vehicle.status = 'AVAILABLE';
  }
  runtime.charging = [];
  runtime.chargingQueue = [];
  return { state, runtime };
}

export function transitPosition(transit: TransitVehicle): [number, number] | null {
  const segment = transit.segments[transit.segmentIndex];
  if (!segment) return null;
  const feature = sampleRoads.find(item => item.properties.id === segment.roadId);
  if (!feature) return null;
  const coordinates = feature.properties.fromHubId === segment.fromHubId ? feature.geometry.coordinates : [...feature.geometry.coordinates].reverse();
  if (!coordinates.length) return null;
  const lengths = coordinates.slice(1).map((point, index) => Math.hypot((point[0] - coordinates[index][0]) * Math.cos(point[1] * Math.PI / 180), point[1] - coordinates[index][1]));
  const total = lengths.reduce((sum, value) => sum + value, 0);
  let target = total * Math.min(1, transit.segmentElapsedSeconds / segment.durationSeconds);
  for (let index = 0; index < lengths.length; index++) {
    if (target <= lengths[index]) {
      const fraction = lengths[index] ? target / lengths[index] : 0;
      return [coordinates[index][1] + (coordinates[index + 1][1] - coordinates[index][1]) * fraction, coordinates[index][0] + (coordinates[index + 1][0] - coordinates[index][0]) * fraction];
    }
    target -= lengths[index];
  }
  const last = coordinates[coordinates.length - 1];
  return [last[1], last[0]];
}

export function formatVirtualTime(seconds: number): string {
  return `${String(Math.floor(seconds / 3600) % 24).padStart(2, '0')}:${String(Math.floor(seconds / 60) % 60).padStart(2, '0')}`;
}

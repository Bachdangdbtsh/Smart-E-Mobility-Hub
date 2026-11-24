import { describe, expect, it } from 'vitest';
import { createInitialState } from '../../store/persistence';
import { defaultPolicyConfig } from '../../services/policyEngine';
import { sampleRoads } from '../../services/roadNetwork';
import { advanceSimulation, createSimulationRuntime, settleSimulation, transitPosition } from '../../services/simulationRunner';

describe('autonomous What-If runner', () => {
  it('moves vehicles on real route geometry without mutating the source state', () => {
    const original = createInitialState();
    const source = structuredClone(original);
    let state = original;
    let runtime = createSimulationRuntime(state, 7);
    let sawTransit = false;
    for (let tick = 0; tick < 240; tick++) {
      ({ state, runtime } = advanceSimulation(state, runtime, defaultPolicyConfig));
      if (runtime.inTransit.length) {
        sawTransit = true;
        expect(transitPosition(runtime.inTransit[0])).not.toBeNull();
      }
    }
    expect(original).toEqual(source);
    expect(sawTransit).toBe(true);
    expect(runtime.completedTrips).toBeGreaterThan(0);
    expect(runtime.virtualSeconds).toBe(8 * 3600);
    expect(runtime.journeyLog.some(event => event.type === 'arrive')).toBe(true);
    for (const visits of Object.values(runtime.visitedHubs)) {
      expect(Math.max(...Object.values(visits))).toBeLessThanOrEqual(2);
    }
  });

  it('records forbidden-road fees and traffic delay while preserving the live AppState', () => {
    const live = createInitialState();
    let state = live;
    let runtime = createSimulationRuntime(state, 11);
    const policy = {
      ...defaultPolicyConfig,
      forbiddenZones: sampleRoads.map(road => road.properties.id),
      highTrafficRoutes: sampleRoads.map(road => road.properties.id),
    };
    for (let tick = 0; tick < 240; tick++) ({ state, runtime } = advanceSimulation(state, runtime, policy));
    expect(runtime.forbiddenEntries).toBeGreaterThan(0);
    expect(state.violationLog?.length).toBe(runtime.forbiddenEntries);
    expect(state.totalViolationFee).toBe(runtime.forbiddenEntries * policy.violationFees.forbiddenRoad);
    expect(state.violationLog?.every(violation => violation.fee === 250000 && violation.action === 'forbiddenRoad')).toBe(true);
    expect(runtime.trafficDelaySeconds).toBeGreaterThan(0);
    expect(live.totalViolationFee ?? 0).toBe(0);
    const settled = settleSimulation(state, runtime);
    expect(settled.runtime.inTransit).toHaveLength(0);
    expect(settled.state.vehicles.filter(vehicle => vehicle.status === 'IN_USE' && !vehicle.currentHubId))
      .toHaveLength(live.vehicles.filter(vehicle => vehicle.status === 'IN_USE' && !vehicle.currentHubId).length);
  });

  it('gives the three main Hubs more departures within one run', () => {
    let state = createInitialState();
    let runtime = createSimulationRuntime(state, 7);
    for (let tick = 0; tick < 240; tick++) ({ state, runtime } = advanceSimulation(state, runtime, defaultPolicyConfig));
    for (const hubId of ['metro', 'ktx-a', 'ktx-b']) {
      expect(runtime.departuresByHub[hubId]).toBe(4);
    }
    for (const hub of state.hubs.filter(hub => !['metro', 'ktx-a', 'ktx-b'].includes(hub.id))) {
      expect(runtime.departuresByHub[hub.id] ?? 0).toBeLessThanOrEqual(2);
    }
  });
});

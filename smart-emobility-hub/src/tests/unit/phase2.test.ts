import { describe, expect, it } from 'vitest';
import { createInitialState } from '../../store/persistence';
import { dijkstra } from '../../utils/dijkstra';
import { demoEdges, demoNodes } from '../../data/demoGraph';
import { getElectricJourney } from '../../services/routeService';
import { getHubSummary, searchHubs } from '../../services/hubService';

describe('Phase 2 campus data', () => {
  it('finds the shortest route and respects disconnected nodes', () => {
    expect(dijkstra(demoNodes, demoEdges, 'metro', 'ktx-a')).toEqual({ nodeIds: ['metro', 'bach-khoa', 'ktx-a'], distanceMeters: 1730 });
    expect(dijkstra(demoNodes, [], 'metro', 'ktx-a')).toBeNull();
    expect(dijkstra(demoNodes, demoEdges, 'unknown', 'ktx-a')).toBeNull();
  });

  it('uses current store availability for search and journey suggestions', () => {
    const state = createInitialState();
    expect(searchHubs(state, 'Ký túc xá', 'VEHICLES')).toHaveLength(2);
    const metro = state.hubs.find(hub => hub.id === 'metro')!;
    expect(getHubSummary(state, metro).freeParking).toBe(metro.totalParkingSlots - 37);
    const journey = getElectricJourney(state, 'metro', 'ktx-a');
    expect(journey).toHaveProperty('pickup.id', 'metro');
    state.vehicles.forEach(vehicle => { vehicle.status = 'MAINTENANCE'; });
    expect(getElectricJourney(state, 'metro', 'ktx-a')).toHaveProperty('error');
  });
});

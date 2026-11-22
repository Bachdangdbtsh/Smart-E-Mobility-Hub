import { describe, expect, it } from 'vitest';
import { demoHubs } from '../../data/demoHubs';
import { getRoadsOnRoute, roadCollection, sampleRoads } from '../../services/roadNetwork';
import { PolicyEngine } from '../../services/policyEngine';
import { distanceBetween } from '../../services/realRouteService';
import { createInitialState } from '../../store/persistence';

describe('What-If minimum spanning road network', () => {
  it('is a connected, acyclic tree covering every demo Hub', () => {
    expect(roadCollection.type).toBe('FeatureCollection');
    expect(sampleRoads).toHaveLength(demoHubs.length - 1);
    expect(new Set(sampleRoads.map(road => road.properties.id)).size).toBe(sampleRoads.length);
    for (const from of demoHubs) {
      for (const to of demoHubs) {
        if (from.id === to.id) continue;
        expect(getRoadsOnRoute(from.id, to.id).length).toBeGreaterThan(0);
      }
    }
  });

  it('uses routed geometry and the minimum total OSRM distance, not straight Hub links', () => {
    const { hubIds, distanceMatrixMeters, source } = roadCollection.metadata;
    expect(source).toContain('routed-foot');
    expect(hubIds).toEqual(demoHubs.map(hub => hub.id));
    const parent = new Map(demoHubs.map(hub => [hub.id, hub.id]));
    const root = (id: string): string => {
      const next = parent.get(id)!;
      if (next === id) return id;
      const result = root(next);
      parent.set(id, result);
      return result;
    };
    const candidates = demoHubs.flatMap((from, index) => demoHubs.slice(index + 1).map(to => ({
      from: from.id,
      to: to.id,
      distance: Math.min(distanceMatrixMeters[index][hubIds.indexOf(to.id)], distanceMatrixMeters[hubIds.indexOf(to.id)][index]),
    }))).sort((a, b) => a.distance - b.distance);
    let minimumLength = 0;
    for (const edge of candidates) {
      const fromRoot = root(edge.from);
      const toRoot = root(edge.to);
      if (fromRoot === toRoot) continue;
      parent.set(fromRoot, toRoot);
      minimumLength += edge.distance;
    }

    const actualLength = sampleRoads.reduce((total, road) => {
      const from = demoHubs.find(hub => hub.id === road.properties.fromHubId)!;
      const to = demoHubs.find(hub => hub.id === road.properties.toHubId)!;
      const [first, last] = [road.geometry.coordinates[0], road.geometry.coordinates[road.geometry.coordinates.length - 1]];
      expect(road.geometry.coordinates.length).toBeGreaterThan(2);
      expect(distanceBetween({ lat: from.lat!, lng: from.lng! }, { lat: first[1], lng: first[0] })).toBeLessThan(50);
      expect(distanceBetween({ lat: to.lat!, lng: to.lng! }, { lat: last[1], lng: last[0] })).toBeLessThan(50);
      expect(road.properties.distanceMeters).toBeCloseTo(distanceMatrixMeters[hubIds.indexOf(from.id)][hubIds.indexOf(to.id)], 1);
      expect(road.properties.distanceMeters).toBeGreaterThanOrEqual(distanceBetween({ lat: from.lat!, lng: from.lng! }, { lat: to.lat!, lng: to.lng! }) - 1);
      expect(road.properties.roadNames).toBeInstanceOf(Array);
      return total + road.properties.distanceMeters;
    }, 0);
    expect(actualLength).toBeCloseTo(minimumLength, 4);
  });

  it('includes remote Hubs in the policy route, so marked segments affect dispatch', () => {
    expect(getRoadsOnRoute('metro', 'khsk')).toContain('R9');
    expect(getRoadsOnRoute('metro', 'ktx-b')).toContain('R11');
    const state = createInitialState();
    expect(new PolicyEngine({ forbiddenZones: ['R9'] }).canTransfer(state, 'metro', 'khsk', 1)?.message).toContain('R9');
    expect(new PolicyEngine({ highTrafficRoutes: ['R11'] }).canTransfer(state, 'metro', 'ktx-b', 1)?.message).toContain('R11');
  });
});

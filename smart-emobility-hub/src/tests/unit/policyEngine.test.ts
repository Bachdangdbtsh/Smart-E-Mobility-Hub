import { describe, expect, it } from 'vitest';
import { createInitialState } from '../../store/persistence';
import { PolicyEngine } from '../../services/policyEngine';
import { relocateVehicles } from '../../services/operatorService';
describe('What-If policy engine', () => {
  it('returns a violation and fee when transfer policy is exceeded', () => {
    const result = relocateVehicles(createInitialState(), { fromHubId: 'ktx-a', toHubId: 'metro', count: 4 }, new PolicyEngine({ maxTransferCount: 3 }));
    expect(result.violation?.message).toContain('tối đa 3'); expect(result.violation?.fee).toBe(50000); expect(result.state.vehicles).toEqual(createInitialState().vehicles);
  });
  it('allows a valid transfer and preserves reserved parking', () => {
    const state = createInitialState(); const result = relocateVehicles(state, { fromHubId: 'ktx-a', toHubId: 'metro', count: 1 }, new PolicyEngine());
    expect(result.error).toBeUndefined(); expect(result.state.parkingUsageByHub.metro.reservedParkingSlots).toBe(state.parkingUsageByHub.metro.reservedParkingSlots);
  });
  it('uses selected sample roads when validating a simulated dispatch', () => {
    const state = createInitialState();
    const command = { fromHubId: 'ktx-a', toHubId: 'bach-khoa', count: 1 };
    const forbidden = new PolicyEngine({ forbiddenZones: ['R3'] });
    expect(forbidden.isZoneForbidden('R3')).toBe(true);
    expect(forbidden.isRouteHighTraffic('R3')).toBe(false);
    const blocked = relocateVehicles(state, command, forbidden);
    expect(blocked.violation?.message).toContain('tuyến cấm R3');
    expect(blocked.violation?.fee).toBe(50000);
    expect(blocked.state).toBe(state);

    const congested = new PolicyEngine({ highTrafficRoutes: ['R3'] });
    expect(congested.isRouteHighTraffic('R3')).toBe(true);
    expect(relocateVehicles(state, command, congested).violation?.message).toContain('tuyến đông đúc R3');
  });
});

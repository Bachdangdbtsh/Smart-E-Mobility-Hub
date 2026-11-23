import { describe, expect, it } from 'vitest';
import { getHubAlert } from '../../services/alertService';
import { getHubSummary } from '../../services/hubService';
import { relocateVehicles } from '../../services/operatorService';
import { createInitialState, loadAppState, saveAppState } from '../../store/persistence';

describe('operator vehicle relocation', () => {
  it('rejects missing or equal hubs, invalid count, and unavailable vehicles without changing state', () => {
    const state = createInitialState();
    const tooManyVehicles = getHubSummary(state, state.hubs.find(hub => hub.id === 'ktx-a')!).availableVehicles + 1;
    for (const command of [
      { fromHubId: 'missing', toHubId: 'metro', count: 1 },
      { fromHubId: 'metro', toHubId: 'metro', count: 1 },
      { fromHubId: 'ktx-a', toHubId: 'metro', count: 0 },
      { fromHubId: 'ktx-a', toHubId: 'metro', count: 1.5 },
      { fromHubId: 'ktx-a', toHubId: 'metro', count: tooManyVehicles },
    ]) {
      const result = relocateVehicles(state, command);
      expect(result.error).toBeTruthy();
      expect(result.state).toBe(state);
    }
  });

  it('rejects a full destination, including spaces held by reservations', () => {
    const state = createInitialState();
    const destination = state.hubs.find(hub => hub.id === 'metro')!;
    state.parkingUsageByHub.metro = { occupiedParkingSlots: destination.totalParkingSlots - 1, reservedParkingSlots: 1 };
    const result = relocateVehicles(state, { fromHubId: 'ktx-a', toHubId: 'metro', count: 1 });
    expect(result.error).toMatch(/chỗ đỗ trống/);
    expect(result.state).toBe(state);
  });

  it('moves only rentable vehicles, updates parking, recalculates alerts, and survives reload', () => {
    const state = createInitialState();
    const source = state.hubs.find(hub => hub.id === 'ktx-a')!;
    const destination = state.hubs.find(hub => hub.id === 'metro')!;
    expect(getHubAlert(state, source).isOverloaded).toBe(true);
    const result = relocateVehicles(state, { fromHubId: source.id, toHubId: destination.id, count: 1 });
    expect(result.error).toBeUndefined();
    expect(result.state).not.toBe(state);
    expect(result.state.parkingUsageByHub['ktx-a'].occupiedParkingSlots).toBe(14);
    expect(result.state.parkingUsageByHub.metro.occupiedParkingSlots).toBe(37);
    expect(result.state.parkingUsageByHub.metro.reservedParkingSlots).toBe(state.parkingUsageByHub.metro.reservedParkingSlots);
    expect(getHubSummary(result.state, source).availableVehicles).toBe(getHubSummary(state, source).availableVehicles - 1);
    expect(getHubSummary(result.state, destination).availableVehicles).toBe(getHubSummary(state, destination).availableVehicles + 1);
    const moved = result.state.vehicles.filter((vehicle, index) => vehicle.currentHubId !== state.vehicles[index].currentHubId);
    expect(moved).toHaveLength(1);
    expect(moved[0]).toMatchObject({ currentHubId: 'metro', status: 'AVAILABLE' });
    expect(getHubAlert(result.state, source).isOverloaded).toBe(false);

    saveAppState(result.state);
    expect(loadAppState().state.vehicles.find(vehicle => vehicle.id === moved[0].id)?.currentHubId).toBe('metro');
    expect(loadAppState().state.parkingUsageByHub['ktx-a'].occupiedParkingSlots).toBe(14);
  });

  it('derives a recipient parking alert if relocation fills its last spaces', () => {
    const state = createInitialState();
    const destination = state.hubs.find(hub => hub.id === 'bach-khoa')!;
    state.parkingUsageByHub[destination.id] = { occupiedParkingSlots: 15, reservedParkingSlots: 1 };
    expect(getHubAlert(state, destination).isOverloaded).toBe(false);
    const result = relocateVehicles(state, { fromHubId: 'ktx-a', toHubId: destination.id, count: 1 });
    expect(result.error).toBeUndefined();
    expect(getHubAlert(result.state, destination).isOverloaded).toBe(true);
  });
});

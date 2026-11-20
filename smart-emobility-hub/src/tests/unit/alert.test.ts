import { describe, expect, it } from 'vitest';
import { getHubAlert } from '../../services/alertService';
import { createInitialState } from '../../store/persistence';

describe('Hub overload alerts', () => {
  it('shows an alert at the PDF parking threshold of 90%', () => {
    const state = createInitialState();
    const hub = state.hubs.find(item => item.id === 'metro')!;
    hub.totalParkingSlots = 10;
    state.parkingUsageByHub[hub.id] = { occupiedParkingSlots: 8, reservedParkingSlots: 1 };

    expect(getHubAlert(state, hub)).toMatchObject({ parkingPercent: 90, reasons: ['Chỗ đỗ gần đầy'], isOverloaded: true });
    state.parkingUsageByHub[hub.id].reservedParkingSlots = 0;
    expect(getHubAlert(state, hub).isOverloaded).toBe(false);
  });

  it('includes unavailable charging ports and reports both reasons when relevant', () => {
    const state = createInitialState();
    const hub = state.hubs.find(item => item.id === 'metro')!;
    hub.totalParkingSlots = 10;
    state.parkingUsageByHub[hub.id] = { occupiedParkingSlots: 9, reservedParkingSlots: 0 };
    state.chargingPorts = state.chargingPorts.filter(port => port.hubId !== hub.id);
    state.chargingPorts.push(...Array.from({ length: 10 }, (_, index) => ({
      id: `test-port-${index}`, hubId: hub.id, code: `P${index}`,
      type: 'STANDARD' as const, status: index === 0 ? 'AVAILABLE' as const : 'CHARGING' as const,
    })));

    expect(getHubAlert(state, hub)).toMatchObject({ freePortPercent: 10, reasons: ['Chỗ đỗ gần đầy', 'Cổng sạc gần hết'] });
    state.chargingPorts.find(port => port.id === 'test-port-1')!.status = 'AVAILABLE';
    expect(getHubAlert(state, hub).reasons).toEqual(['Chỗ đỗ gần đầy']);
  });

  it('skips criteria when the Hub has no parking capacity or charging ports', () => {
    const state = createInitialState();
    const hub = state.hubs.find(item => item.id === 'metro')!;
    hub.totalParkingSlots = 0;
    state.chargingPorts = state.chargingPorts.filter(port => port.hubId !== hub.id);

    expect(getHubAlert(state, hub)).toMatchObject({ freePortPercent: null, reasons: [], isOverloaded: false });
  });
});

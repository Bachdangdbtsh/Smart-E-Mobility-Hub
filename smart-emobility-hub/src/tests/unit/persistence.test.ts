import { describe, expect, it } from 'vitest';
import { demoHubs } from '../../data/demoHubs';
import { demoPorts } from '../../data/demoPorts';
import { demoVehicles } from '../../data/demoVehicles';
import { APP_STORAGE_KEY, createInitialState, loadAppState, saveAppState } from '../../store/persistence';

describe('seed persistence', () => {
  it('clones seed and restores invalid saved data', () => {
    const first = createInitialState();
    first.hubs[0].name = 'Changed';
    expect(createInitialState().hubs[0].name).toBe('Ga Metro ĐHQG');
    saveAppState(first);
    expect(loadAppState().state.hubs[0].name).toBe('Changed');
    localStorage.setItem(APP_STORAGE_KEY, '{broken');
    expect(loadAppState()).toMatchObject({ recovered: true, state: { schemaVersion: 2 } });
    localStorage.setItem(APP_STORAGE_KEY, JSON.stringify({ schemaVersion: 1 }));
    expect(loadAppState().recovered).toBe(true);
  });

  it('adds newly seeded Hubs to an existing saved session', () => {
    const older = createInitialState();
    older.hubs = older.hubs.slice(0, 6);
    older.hubs[0].lat = 1;
    saveAppState(older);

    const loaded = loadAppState().state;
    expect(loaded.hubs).toHaveLength(demoHubs.length);
    expect(loaded.hubs[0].lat).toBe(demoHubs[0].lat);
    expect(loaded.hubs[loaded.hubs.length - 1]?.id).toBe(demoHubs[demoHubs.length - 1]?.id);
  });

  it('adds missing demo ports without resetting existing port status', () => {
    const older = createInitialState();
    older.chargingPorts = older.chargingPorts.filter(port => port.hubId === 'metro');
    older.chargingPorts[0].status = 'RESERVED';
    saveAppState(older);
    const loaded = loadAppState().state;
    expect(loaded.chargingPorts).toHaveLength(demoPorts.length);
    expect(loaded.chargingPorts.find(port => port.id === 'metro-port-1')?.status).toBe('RESERVED');
    expect(loaded.chargingPorts.find(port => port.id === 'dhqt-port-1')?.status).toBe('AVAILABLE');
  });

  it('adds newly seeded vehicles to saved demo data', () => {
    const older = createInitialState();
    older.vehicles = older.vehicles.slice(0, 24);
    older.vehicles[0].batteryPercent = 42;
    saveAppState(older);
    const loaded = loadAppState().state;
    expect(loaded.vehicles).toHaveLength(demoVehicles.length);
    expect(loaded.vehicles[0].batteryPercent).toBe(42);
  });
});

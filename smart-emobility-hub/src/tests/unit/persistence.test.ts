import { describe, expect, it } from 'vitest';
import { demoHubs } from '../../data/demoHubs';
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
});

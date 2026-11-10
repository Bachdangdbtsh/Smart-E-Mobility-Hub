import { describe, expect, it } from 'vitest';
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
});

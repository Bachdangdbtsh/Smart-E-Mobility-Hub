import { createContext, createElement, useCallback, useContext, useEffect, useReducer, useRef, useState, type Dispatch, type ReactNode } from 'react';
import { APP_STORAGE_KEY, createInitialState, loadAppState, saveAppState } from './persistence';
import { executeRentalCommand, expireReservations, type RentalCommand, type RentalResult } from '../services/rentalService';
import { executeChargingCommand, syncChargingSessions, type ChargingCommand, type ChargingResult } from '../services/chargingService';
import { relocateVehicles, type RelocationCommand, type RelocationResult } from '../services/operatorService';
import type { AppState, DemoUser } from '../types/models';

type Action = { type: 'RESET' } | { type: 'ADD_USER'; user: DemoUser };
type ReducerAction = Action | { type: 'APPLY_STATE'; state: AppState };
let fallbackChargingQueue: Promise<unknown> = Promise.resolve();
function withChargingLock<T>(operation: () => T): Promise<T> {
  if (navigator.locks) return navigator.locks.request('smart-hub-mvp:charging', operation);
  // Serialize this tab even when Web Locks is unavailable; cross-tab atomicity requires Web Locks.
  const next = fallbackChargingQueue.then(operation, operation);
  fallbackChargingQueue = next.catch(() => undefined);
  return next;
}
function reducer(state: AppState, action: ReducerAction): AppState {
  switch (action.type) {
    case 'APPLY_STATE': return action.state;
    case 'RESET': return createInitialState();
    case 'ADD_USER':
      if (state.demoUsers.some(user => user.email.toLowerCase() === action.user.email.toLowerCase())) return state;
      return { ...state, demoUsers: [...state.demoUsers, action.user] };
  }
}

type AppStore = { state: AppState; dispatch: Dispatch<Action | { type: 'APPLY_STATE'; state: AppState }>; executeRental: (command: RentalCommand) => RentalResult; executeCharging: (command: ChargingCommand) => Promise<ChargingResult>; executeRelocation: (command: RelocationCommand) => RelocationResult; recoveryMessage: string | null; clearRecoveryMessage: () => void };
const StoreContext = createContext<AppStore | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [loaded] = useState(loadAppState);
  const [state, baseDispatch] = useReducer(reducer, syncChargingSessions(expireReservations(loaded.state)));
  const stateRef = useRef(state);
  const dispatch: Dispatch<ReducerAction> = useCallback(action => {
    const next = reducer(stateRef.current, action);
    if (next === stateRef.current) return;
    stateRef.current = next;
    saveAppState(next);
    baseDispatch({ type: 'APPLY_STATE', state: next });
  }, []);
  const executeRental = useCallback((command: RentalCommand): RentalResult => {
    const result = executeRentalCommand(stateRef.current, command);
    if (result.state !== stateRef.current) {
      stateRef.current = result.state;
      saveAppState(result.state);
      baseDispatch({ type: 'APPLY_STATE', state: result.state });
    }
    return result;
  }, []);
  const executeCharging = useCallback((command: ChargingCommand): Promise<ChargingResult> => withChargingLock(() => {
    const latest = loadAppState().state;
    const result = executeChargingCommand(latest, command);
    if (result.state !== latest) saveAppState(result.state);
    if (JSON.stringify(result.state) !== JSON.stringify(stateRef.current)) {
      stateRef.current = result.state;
      baseDispatch({ type: 'APPLY_STATE', state: result.state });
    }
    return result;
  }), []);
  const executeRelocation = useCallback((command: RelocationCommand): RelocationResult => {
    // Re-read persisted data so a stale operator tab cannot overwrite a newer customer change.
    const latest = loadAppState().state;
    const result = relocateVehicles(latest, command);
    if (result.state !== latest) saveAppState(result.state);
    if (JSON.stringify(result.state) !== JSON.stringify(stateRef.current)) {
      stateRef.current = result.state;
      baseDispatch({ type: 'APPLY_STATE', state: result.state });
    }
    return result;
  }, []);
  const [recoveryMessage, setRecoveryMessage] = useState<string | null>(loaded.recovered ? 'Dữ liệu đã lưu không hợp lệ hoặc khác phiên bản. Đã khôi phục dữ liệu demo.' : null);
  useEffect(() => {
    const latest = loadAppState().state;
    const updated = syncChargingSessions(expireReservations(latest));
    if (updated !== latest) {
      saveAppState(updated);
      stateRef.current = updated;
      baseDispatch({ type: 'APPLY_STATE', state: updated });
    }
  }, []);
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== APP_STORAGE_KEY) return;
      const latest = loadAppState().state;
      stateRef.current = latest;
      baseDispatch({ type: 'APPLY_STATE', state: latest });
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  useEffect(() => {
    const timer = window.setInterval(() => executeRental({ type: 'EXPIRE', now: Date.now() }), 5000);
    return () => window.clearInterval(timer);
  }, [executeRental]);
  useEffect(() => {
    const timer = window.setInterval(() => { void executeCharging({ type: 'TICK', now: Date.now() }); }, 1000);
    return () => window.clearInterval(timer);
  }, [executeCharging]);
  return createElement(StoreContext.Provider, { value: { state, dispatch, executeRental, executeCharging, executeRelocation, recoveryMessage, clearRecoveryMessage: () => setRecoveryMessage(null) } }, children);
}

export function useAppStore(): AppStore {
  const store = useContext(StoreContext);
  if (!store) throw new Error('AppStoreProvider is missing');
  return store;
}

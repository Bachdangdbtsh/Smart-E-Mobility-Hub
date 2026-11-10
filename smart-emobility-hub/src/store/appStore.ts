import { createContext, createElement, useContext, useEffect, useReducer, useState, type Dispatch, type ReactNode } from 'react';
import { createInitialState, loadAppState, saveAppState } from './persistence';
import type { AppState, DemoUser } from '../types/models';

type Action = { type: 'RESET' } | { type: 'ADD_USER'; user: DemoUser };
function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'RESET': return createInitialState();
    case 'ADD_USER':
      if (state.demoUsers.some(user => user.email.toLowerCase() === action.user.email.toLowerCase())) return state;
      return { ...state, demoUsers: [...state.demoUsers, action.user] };
  }
}

type AppStore = { state: AppState; dispatch: Dispatch<Action>; recoveryMessage: string | null; clearRecoveryMessage: () => void };
const StoreContext = createContext<AppStore | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [loaded] = useState(loadAppState);
  const [state, dispatch] = useReducer(reducer, loaded.state);
  const [recoveryMessage, setRecoveryMessage] = useState<string | null>(loaded.recovered ? 'Dữ liệu đã lưu không hợp lệ hoặc khác phiên bản. Đã khôi phục dữ liệu demo.' : null);
  useEffect(() => { saveAppState(state); }, [state]);
  return createElement(StoreContext.Provider, { value: { state, dispatch, recoveryMessage, clearRecoveryMessage: () => setRecoveryMessage(null) } }, children);
}

export function useAppStore(): AppStore {
  const store = useContext(StoreContext);
  if (!store) throw new Error('AppStoreProvider is missing');
  return store;
}

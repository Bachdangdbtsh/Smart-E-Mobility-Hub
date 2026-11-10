import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { clearSession, createSession, loadSession, loginWithGoogleDemo, loginWithPassword, saveSession, type AuthResult } from '../services/authService';
import type { AuthSession, DemoUser } from '../types/models';
import { useAppStore } from './appStore';

interface AuthContextValue {
  session: AuthSession | null;
  user: DemoUser | null;
  notice: string | null;
  dismissNotice: () => void;
  loginPassword: (email: string, password: string, rememberMe: boolean) => AuthResult;
  loginGoogle: (email: string, rememberMe: boolean) => AuthResult;
  logout: () => void;
  validate: () => AuthSession | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { state, dispatch } = useAppStore();
  const [initial] = useState(() => loadSession(state.demoUsers));
  const [session, setSession] = useState<AuthSession | null>(initial.session);
  const [notice, setNotice] = useState<string | null>(initial.expired ? 'Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.' : null);
  const validate = useCallback(() => {
    const result = loadSession(state.demoUsers);
    setSession(result.session);
    if (result.expired) setNotice('Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.');
    return result.session;
  }, [state.demoUsers]);

  useEffect(() => {
    const timer = window.setInterval(validate, 30_000);
    return () => window.clearInterval(timer);
  }, [validate]);

  const finishLogin = (result: AuthResult, rememberMe: boolean): AuthResult => {
    if ('user' in result) {
      const created = createSession(result.user, rememberMe);
      saveSession(created);
      setSession(created);
      setNotice(null);
    }
    return result;
  };

  const loginPassword = (email: string, password: string, rememberMe: boolean) =>
    finishLogin(loginWithPassword(state.demoUsers, email, password), rememberMe);

  const loginGoogle = (email: string, rememberMe: boolean) => {
    const result = loginWithGoogleDemo(state.demoUsers, email);
    if ('user' in result && !state.demoUsers.some(user => user.id === result.user.id)) {
      dispatch({ type: 'ADD_USER', user: result.user });
    }
    return finishLogin(result, rememberMe);
  };

  const logout = () => { clearSession(); setSession(null); setNotice(null); };
  const user = session ? state.demoUsers.find(item => item.id === session.userId) ?? null : null;
  return <AuthContext.Provider value={{ session, user, notice, dismissNotice: () => setNotice(null), loginPassword, loginGoogle, logout, validate }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider is missing');
  return value;
}

import { allowedVnuDomains } from '../data/demoGoogleAccounts';
import type { AuthSession, DemoUser, Role } from '../types/models';

export const SESSION_KEY = 'smart-hub-mvp:session';
const ATTEMPTS_KEY = 'smart-hub-mvp:login-attempts';
const SHORT_SESSION_MS = 2 * 60 * 60 * 1000;
const LONG_SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const LOCK_MS = 60 * 1000;

export type AuthResult = { user: DemoUser } | { error: string };

export function hasRole(role: Role | undefined, allowed: readonly Role[]): boolean {
  return role !== undefined && allowed.includes(role);
}

type Attempt = { count: number; blockedUntil: number };
function readAttempts(storage: Storage): Record<string, Attempt> {
  try { return JSON.parse(storage.getItem(ATTEMPTS_KEY) ?? '{}') as Record<string, Attempt>; }
  catch { storage.removeItem(ATTEMPTS_KEY); return {}; }
}

export function loginWithPassword(users: DemoUser[], email: string, password: string, storage: Storage = sessionStorage, now = Date.now()): AuthResult {
  const key = email.trim().toLowerCase();
  const attempts = readAttempts(storage);
  const attempt = attempts[key];
  if (attempt?.blockedUntil > now) return { error: `Đăng nhập thử bị khóa. Vui lòng chờ ${Math.ceil((attempt.blockedUntil - now) / 1000)} giây.` };
  const user = users.find(candidate => candidate.email.toLowerCase() === key);
  if (!user || user.demoPassword !== password) {
    const count = attempt && attempt.blockedUntil > 0 && attempt.blockedUntil <= now ? 1 : (attempt?.count ?? 0) + 1;
    attempts[key] = { count, blockedUntil: count >= 5 ? now + LOCK_MS : 0 };
    storage.setItem(ATTEMPTS_KEY, JSON.stringify(attempts));
    return { error: count >= 5 ? 'Đăng nhập thử bị khóa. Vui lòng chờ 60 giây.' : 'Email hoặc mật khẩu không chính xác' };
  }
  if (user.status === 'LOCKED') return { error: 'Tài khoản đã bị khóa. Vui lòng liên hệ người vận hành.' };
  delete attempts[key];
  storage.setItem(ATTEMPTS_KEY, JSON.stringify(attempts));
  return { user };
}

export function loginWithGoogleDemo(users: DemoUser[], email: string): AuthResult {
  const normalized = email.trim().toLowerCase();
  const parts = normalized.split('@');
  if (parts.length !== 2 || !parts[0] || /\s/u.test(normalized)) return { error: 'Email mô phỏng không hợp lệ.' };
  const existing = users.find(user => user.email.toLowerCase() === normalized);
  if (existing) return existing.status === 'LOCKED' ? { error: 'Tài khoản đã bị khóa. Vui lòng liên hệ người vận hành.' } : { user: existing };
  const domain = parts[1];
  if (!domain || !allowedVnuDomains.includes(domain)) return { error: 'Email không thuộc miền trường thành viên được cấu hình cho bản demo.' };
  return { user: { id: `google-${normalized}`, name: normalized.split('@')[0], email: normalized, role: 'STUDENT', status: 'ACTIVE' } };
}

export function createSession(user: DemoUser, rememberMe: boolean, now = Date.now()): AuthSession {
  return { userId: user.id, role: user.role, loginAt: new Date(now).toISOString(), expiresAt: new Date(now + (rememberMe ? LONG_SESSION_MS : SHORT_SESSION_MS)).toISOString(), rememberMe };
}

export function saveSession(session: AuthSession, persistent: Storage = localStorage, tab: Storage = sessionStorage): void {
  persistent.removeItem(SESSION_KEY);
  tab.removeItem(SESSION_KEY);
  (session.rememberMe ? persistent : tab).setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession(persistent: Storage = localStorage, tab: Storage = sessionStorage): void {
  persistent.removeItem(SESSION_KEY);
  tab.removeItem(SESSION_KEY);
}

export function loadSession(users: DemoUser[], persistent: Storage = localStorage, tab: Storage = sessionStorage, now = Date.now()): { session: AuthSession | null; expired: boolean } {
  let expired = false;
  const candidates: AuthSession[] = [];
  for (const storage of [tab, persistent]) {
    const raw = storage.getItem(SESSION_KEY);
    if (!raw) continue;
    try {
      const session = JSON.parse(raw) as AuthSession;
      const user = users.find(item => item.id === session.userId);
      const expectedStorage = session.rememberMe ? persistent : tab;
      const valid = user?.status === 'ACTIVE' && user.role === session.role
        && Number.isFinite(Date.parse(session.loginAt)) && Number.isFinite(Date.parse(session.expiresAt))
        && Date.parse(session.expiresAt) > now && Date.parse(session.loginAt) <= now
        && storage === expectedStorage;
      if (valid) candidates.push(session);
      else if (Date.parse(session.expiresAt) <= now) expired = true;
    } catch { /* discard invalid record */ }
    storage.removeItem(SESSION_KEY);
  }
  const session = candidates.sort((a, b) => Date.parse(b.loginAt) - Date.parse(a.loginAt))[0] ?? null;
  if (session) saveSession(session, persistent, tab);
  return { session, expired: !session && expired };
}

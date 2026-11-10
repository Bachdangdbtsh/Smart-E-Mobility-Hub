import { describe, expect, it } from 'vitest';
import { demoUsers } from '../../data/demoUsers';
import { clearSession, createSession, hasRole, loadSession, loginWithGoogleDemo, loginWithPassword, saveSession, SESSION_KEY } from '../../services/authService';

describe('demo authentication', () => {
  it('checks credentials, locked users and a 5-attempt cooldown', () => {
    expect(loginWithPassword(demoUsers, 'STUDENT@HCMUT.EDU.VN', 'Demo123!')).toHaveProperty('user.role', 'STUDENT');
    expect(loginWithPassword(demoUsers, 'locked@hcmut.edu.vn', 'Demo123!')).toHaveProperty('error');
    for (let attempt = 0; attempt < 5; attempt++) loginWithPassword(demoUsers, 'student@hcmut.edu.vn', 'wrong', sessionStorage, 1000);
    expect(loginWithPassword(demoUsers, 'student@hcmut.edu.vn', 'Demo123!', sessionStorage, 1001)).toHaveProperty('error');
    expect(loginWithPassword(demoUsers, 'student@hcmut.edu.vn', 'Demo123!', sessionStorage, 61_001)).toHaveProperty('user.role', 'STUDENT');
  });

  it('preserves existing Google roles and only creates students for exact configured domains', () => {
    expect(loginWithGoogleDemo(demoUsers, 'operator@example.com')).toHaveProperty('user.role', 'OPERATOR');
    expect(loginWithGoogleDemo(demoUsers, 'owner@example.com')).toHaveProperty('user.role', 'PERSONAL_OWNER');
    expect(loginWithGoogleDemo(demoUsers, 'new@hcmus.edu.vn')).toHaveProperty('user.role', 'STUDENT');
    expect(loginWithGoogleDemo(demoUsers, 'new@fakehcmus.edu.vn')).toHaveProperty('error');
    expect(loginWithGoogleDemo(demoUsers, 'new@hcmus.edu.vn@hcmus.edu.vn')).toHaveProperty('error');
    expect(loginWithGoogleDemo(demoUsers, 'locked@hcmut.edu.vn')).toHaveProperty('error');
    expect(hasRole('OPERATOR', ['STUDENT'])).toBe(false);
  });

  it('stores short and remembered sessions separately and expires them', () => {
    const short = createSession(demoUsers[0], false, 1000);
    expect(Date.parse(short.expiresAt) - 1000).toBe(2 * 60 * 60 * 1000);
    saveSession(short);
    expect(sessionStorage.getItem(SESSION_KEY)).not.toBeNull();
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
    expect(loadSession(demoUsers, localStorage, sessionStorage, 2000).session?.userId).toBe(demoUsers[0].id);
    expect(loadSession(demoUsers, localStorage, sessionStorage, Date.parse(short.expiresAt)).expired).toBe(true);
    const remembered = createSession(demoUsers[0], true, 1000);
    expect(Date.parse(remembered.expiresAt) - 1000).toBe(7 * 24 * 60 * 60 * 1000);
    saveSession(remembered);
    expect(localStorage.getItem(SESSION_KEY)).not.toBeNull();
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull();
    clearSession();
    expect(loadSession(demoUsers, localStorage, sessionStorage, 2000).session).toBeNull();
  });
});

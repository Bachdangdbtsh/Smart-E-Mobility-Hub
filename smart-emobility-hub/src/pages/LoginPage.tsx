import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LockKeyhole, Mail, ShieldCheck, X } from 'lucide-react';
import { demoGoogleAccounts } from '../data/demoGoogleAccounts';
import { hasRole } from '../services/authService';
import { useAuth } from '../store/authContext';
import type { Role } from '../types/models';

function allowedDestination(path: string, role: Role): boolean {
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) return false;
  if (path.startsWith('/operator')) return hasRole(role, ['OPERATOR']);
  if (path.startsWith('/rentals')) return hasRole(role, ['STUDENT']);
  if (path.startsWith('/charging') || path.startsWith('/my-activity')) return hasRole(role, ['STUDENT', 'PERSONAL_OWNER']);
  return path === '/' || path.startsWith('/hubs/') || path === '/routes';
}

function destinationFor(returnTo: string, role: Role): string {
  if (allowedDestination(returnTo, role)) return returnTo;
  return role === 'OPERATOR' ? '/operator' : '/';
}

function validEmail(value: string): boolean {
  const parts = value.trim().split('@');
  if (parts.length !== 2 || !parts[0] || /\s/u.test(value)) return false;
  const domainParts = parts[1].split('.');
  return domainParts.length >= 2 && domainParts.every(part => part.length > 0);
}

export default function LoginPage() {
  const { session, loginPassword, loginGoogle } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [error, setError] = useState('');
  const [googleOpen, setGoogleOpen] = useState(false);
  const returnTo = params.get('returnTo') ?? '/';
  useEffect(() => { if (session) navigate(destinationFor(returnTo, session.role), { replace: true }); }, [session, navigate, returnTo]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const invalidEmail = !validEmail(email);
    const invalidPassword = password.length === 0;
    setEmailError(invalidEmail ? 'Vui lòng nhập email hợp lệ.' : '');
    setPasswordError(invalidPassword ? 'Vui lòng nhập mật khẩu.' : '');
    setError('');
    if (invalidEmail || invalidPassword) return;
    const result = loginPassword(email, password, rememberMe);
    if ('error' in result) setError(result.error);
    else navigate(destinationFor(returnTo, result.user.role), { replace: true });
  };

  const selectGoogle = (account: string) => {
    setGoogleOpen(false);
    const result = loginGoogle(account, rememberMe);
    if ('error' in result) setError(result.error);
    else navigate(destinationFor(returnTo, result.user.role), { replace: true });
  };

  return <div className="login-layout"><div className="login-intro"><span className="eyebrow">TÀI KHOẢN DEMO · UC01/UC02</span><h1>Chào mừng trở lại</h1><p>Đăng nhập để trải nghiệm phân quyền và phiên làm việc của Smart E-Mobility Hub. Đây là tài khoản minh họa chạy hoàn toàn trong trình duyệt.</p><div className="login-feature"><ShieldCheck size={24} /><span>3 vai trò: Sinh viên, Chủ xe cá nhân, Người vận hành</span></div><div className="login-feature"><LockKeyhole size={24} /><span>Phiên mặc định 2 giờ; ghi nhớ đăng nhập 7 ngày</span></div></div><div className="login-card"><div className="login-card-heading"><div className="login-icon"><LockKeyhole size={24} /></div><h2>Đăng nhập</h2><p>Nhập tài khoản demo hoặc chọn Google mô phỏng</p></div><form onSubmit={submit} noValidate><label htmlFor="email">Email</label><div className="input-wrap"><Mail size={18} /><input id="email" type="email" autoComplete="email" value={email} onChange={event => { setEmail(event.target.value); setEmailError(''); }} placeholder="ten@truong.edu.vn" aria-invalid={!!emailError} /></div>{emailError && <span className="field-error">{emailError}</span>}<label htmlFor="password">Mật khẩu</label><div className="input-wrap"><LockKeyhole size={18} /><input id="password" type="password" autoComplete="current-password" value={password} onChange={event => { setPassword(event.target.value); setPasswordError(''); }} placeholder="Mật khẩu demo" aria-invalid={!!passwordError} /></div>{passwordError && <span className="field-error">{passwordError}</span>}<label className="check-row"><input type="checkbox" checked={rememberMe} onChange={event => setRememberMe(event.target.checked)} /> Ghi nhớ đăng nhập <span>(7 ngày)</span></label>{error && <div className="form-error" role="alert">{error}</div>}<button type="submit" className="button full-width">Đăng nhập</button></form><div className="divider">hoặc</div><button type="button" className="button button-outline full-width" onClick={() => { setError(''); setGoogleOpen(true); }}><span className="google-mark">G</span> Đăng nhập bằng Google</button><p className="simulation-note">Đăng nhập Google mô phỏng — không xác thực tài khoản thật</p><div className="demo-accounts"><strong>Tài khoản mẫu · mật khẩu: Demo123!</strong><span>Sinh viên: student@hcmut.edu.vn</span><span>Chủ xe: owner@example.com</span><span>Vận hành: operator@example.com</span><span>Bị khóa: locked@hcmut.edu.vn</span></div></div>{googleOpen && <div className="modal-backdrop" role="presentation"><div className="modal google-modal" role="dialog" aria-modal="true" aria-labelledby="google-title"><button type="button" className="close-button" aria-label="Đóng" onClick={() => { setGoogleOpen(false); setError('Đã hủy đăng nhập Google mô phỏng.'); }}><X size={19} /></button><span className="google-mark big">G</span><h2 id="google-title">Chọn tài khoản mô phỏng</h2><p>Danh sách minh họa nội bộ, không kết nối Google.</p><div className="google-options">{demoGoogleAccounts.map(account => <button key={account.email} type="button" onClick={() => selectGoogle(account.email)}><strong>{account.email}</strong><span>{account.label}</span></button>)}</div><button type="button" className="text-button" onClick={() => { setGoogleOpen(false); setError('Không thể hoàn tất đăng nhập Google mô phỏng. Vui lòng thử lại.'); }}>Giả lập lỗi đăng nhập</button><button type="button" className="button button-light full-width" onClick={() => { setGoogleOpen(false); setError('Đã hủy đăng nhập Google mô phỏng.'); }}>Hủy</button></div></div>}</div>;
}

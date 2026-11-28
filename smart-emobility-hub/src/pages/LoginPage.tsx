import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  X,
  Zap,
} from "lucide-react";
import { demoGoogleAccounts } from "../data/demoGoogleAccounts";
import { hasRole } from "../services/authService";
import { useAuth } from "../store/authContext";
import type { Role } from "../types/models";

function allowedDestination(path: string, role: Role): boolean {
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\"))
    return false;
  if (path.startsWith("/operator")) return hasRole(role, ["OPERATOR"]);
  if (path.startsWith("/rentals")) return hasRole(role, ["STUDENT"]);
  if (path.startsWith("/charging") || path.startsWith("/my-activity"))
    return hasRole(role, ["STUDENT", "PERSONAL_OWNER"]);
  return path === "/" || path.startsWith("/hubs/") || path === "/routes";
}

function destinationFor(returnTo: string, role: Role): string {
  if (allowedDestination(returnTo, role)) return returnTo;
  return role === "OPERATOR" ? "/operator" : "/";
}

function validEmail(value: string): boolean {
  const parts = value.trim().split("@");
  if (parts.length !== 2 || !parts[0] || /\s/u.test(value)) return false;
  const domainParts = parts[1].split(".");
  return (
    domainParts.length >= 2 && domainParts.every((part) => part.length > 0)
  );
}

const AUTH_TRANSITION_MS = 2000;

export default function LoginPage() {
  const { session, loginPassword, loginGoogle } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [error, setError] = useState("");
  const [googleOpen, setGoogleOpen] = useState(false);
  const [pendingDestination, setPendingDestination] = useState<string | null>(
    null,
  );
  const returnTo = params.get("returnTo") ?? "/";
  useEffect(() => {
    if (session && !pendingDestination)
      navigate(destinationFor(returnTo, session.role), { replace: true });
  }, [session, pendingDestination, navigate, returnTo]);

  useEffect(() => {
    if (!pendingDestination) return;
    const timer = window.setTimeout(() => {
      navigate(pendingDestination, { replace: true });
    }, AUTH_TRANSITION_MS);
    return () => window.clearTimeout(timer);
  }, [pendingDestination, navigate]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (pendingDestination) return;
    const invalidEmail = !validEmail(email);
    const invalidPassword = password.length === 0;
    setEmailError(invalidEmail ? "Vui lòng nhập email hợp lệ." : "");
    setPasswordError(invalidPassword ? "Vui lòng nhập mật khẩu." : "");
    setError("");
    if (invalidEmail || invalidPassword) return;
    const result = loginPassword(email, password, rememberMe);
    if ("error" in result) setError(result.error);
    else setPendingDestination(destinationFor(returnTo, result.user.role));
  };

  const selectGoogle = (account: string) => {
    if (pendingDestination) return;
    setGoogleOpen(false);
    const result = loginGoogle(account, rememberMe);
    if ("error" in result) setError(result.error);
    else setPendingDestination(destinationFor(returnTo, result.user.role));
  };

  return (
    <div className="login-layout">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-brand">
          <span className="login-icon">
            <Zap size={27} />
          </span>
          <div>
            <strong>
              <center>
                {" "}
                <big>SMART E-MOBILITY HUB</big>{" "}
              </center>
            </strong>
            <big>Hệ thống điều phối phương tiện điện Khu đô thị ĐHQG-HCM</big>
          </div>
        </div>
        <div className="login-card-heading">
          <h1 id="login-title">Đăng nhập</h1>
          <p>Sử dụng tài khoản email để đăng nhập</p>
        </div>
        <form onSubmit={submit} noValidate>
          <label htmlFor="email">EMAIL ĐHQG-HCM</label>
          <div className="input-wrap">
            <Mail size={17} />
            <input
              id="email"
              type="email"
              aria-label="Email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setEmailError("");
              }}
              placeholder="student@hcmut.edu.vn"
              aria-invalid={!!emailError}
            />
          </div>
          {emailError && <span className="field-error">{emailError}</span>}
          <p className="field-hint">
            Chấp nhận tài khoản email .edu của các trường Đại học thuộc ĐHQG
            Tp.HCM.
          </p>
          <label htmlFor="password">MẬT KHẨU</label>
          <div className="input-wrap">
            <LockKeyhole size={17} />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              aria-label="Mật khẩu"
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setPasswordError("");
              }}
              placeholder="Nhập mật khẩu"
              aria-invalid={!!passwordError}
            />
            <button
              type="button"
              className="password-toggle"
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              onClick={() => setShowPassword((value) => !value)}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          {passwordError && (
            <span className="field-error">{passwordError}</span>
          )}
          <div className="login-options">
            <label className="check-row">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
              />{" "}
              Ghi nhớ đăng nhập
            </label>
          </div>
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          <button
            type="submit"
            className="button full-width"
            aria-label="Đăng nhập"
          >
            Đăng nhập <ArrowRight size={17} />
          </button>
        </form>
        <div className="divider">HOẶC TIẾP TỤC VỚI</div>
        <button
          type="button"
          className="button button-outline full-width"
          onClick={() => {
            setError("");
            setGoogleOpen(true);
          }}
        >
          <span className="google-mark">G</span> Đăng nhập bằng tài khoản Google
        </button>
        <div className="security-note">
          <ShieldCheck size={18} />
          <div>
            <strong>BẢO MẬT & ĐIỀU KHOẢN</strong>
            <p>
              Vui lòng đọc và kiểm tra các Chính sách & Điều khoản. Phiên đăng
              nhập sẽ được duy trì sau khi đăng nhập.
            </p>
          </div>
        </div>
        <details className="demo-accounts">
          <summary>Tài khoản dùng thử</summary>
          <div>
            <strong>Mật khẩu chung: Demo123!</strong>
            <span>Sinh viên: student@hcmut.edu.vn</span>
            <span>Chủ xe: owner@example.com</span>
            <span>Vận hành: operator@example.com</span>
            <span>Bị khóa: locked@hcmut.edu.vn</span>
          </div>
        </details>
      </section>
      {googleOpen && (
        <div className="modal-backdrop" role="presentation">
          <div
            className="modal google-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="google-title"
          >
            <button
              type="button"
              className="close-button"
              aria-label="Đóng"
              onClick={() => {
                setGoogleOpen(false);
                setError("Đã hủy đăng nhập Google mô phỏng.");
              }}
            >
              <X size={19} />
            </button>
            <span className="google-mark big">G</span>
            <h2 id="google-title">Chọn tài khoản mô phỏng</h2>
            <p>Danh sách minh họa nội bộ, không kết nối Google.</p>
            <div className="google-options">
              {demoGoogleAccounts.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  onClick={() => selectGoogle(account.email)}
                >
                  <strong>{account.email}</strong>
                  <span>{account.label}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              className="text-button"
              onClick={() => {
                setGoogleOpen(false);
                setError(
                  "Không thể hoàn tất đăng nhập Google mô phỏng. Vui lòng thử lại.",
                );
              }}
            >
              Giả lập lỗi đăng nhập
            </button>
            <button
              type="button"
              className="button button-light full-width"
              onClick={() => {
                setGoogleOpen(false);
                setError("Đã hủy đăng nhập Google mô phỏng.");
              }}
            >
              Hủy
            </button>
          </div>
        </div>
      )}
      {pendingDestination && (
        <div className="auth-loading-overlay" role="status" aria-live="polite">
          <div className="auth-loading-card">
            <Loader2
              className="auth-loading-spinner"
              size={38}
              aria-hidden="true"
            />
            <p>Đang xác thực tài khoản</p>
          </div>
        </div>
      )}
    </div>
  );
}

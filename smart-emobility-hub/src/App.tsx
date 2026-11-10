import { useEffect, useState, type ReactNode } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Bike, LockKeyhole, MapPinned, RotateCcw, Zap } from 'lucide-react';
import type { Role } from './types/models';
import { hasRole } from './services/authService';
import { useAppStore } from './store/appStore';
import { useAuth } from './store/authContext';
import LoginPage from './pages/LoginPage';
import Navbar from './components/Navbar';
import ConfirmDialog from './components/ConfirmDialog';

function RequireAuth({ children, roles }: { children: ReactNode; roles: readonly Role[] }) {
  const { session, validate } = useAuth();
  const location = useLocation();
  useEffect(() => { validate(); }, [location.pathname, validate]);
  if (!session || Date.parse(session.expiresAt) <= Date.now()) return <Navigate to={`/login?returnTo=${encodeURIComponent(location.pathname)}`} replace />;
  if (!hasRole(session.role, roles)) return <section className="card"><h1>Không có quyền truy cập</h1><p>Tài khoản hiện tại không được sử dụng chức năng này trong bản demo.</p><Link to="/">Về trang chủ</Link></section>;
  return <>{children}</>;
}

function ExploreHome() {
  const { state } = useAppStore();
  const available = state.vehicles.filter(vehicle => vehicle.status === 'AVAILABLE' && vehicle.batteryPercent >= 20).length;
  return <>
    <div className="hero"><div><span className="eyebrow">SMART E-MOBILITY HUB · PHASE 1</span><h1>Di chuyển xanh trong khu đô thị ĐHQG-HCM</h1><p>Khung ứng dụng và đăng nhập demo đã sẵn sàng. Dữ liệu Hub và phương tiện bên dưới là minh họa; bản đồ, lộ trình và giao dịch sẽ được triển khai ở các phase tiếp theo.</p><div className="hero-actions"><Link className="button" to="/login">Đăng nhập demo</Link><Link className="button button-light" to="/routes">Lộ trình (Phase 2)</Link></div></div><div className="hero-art"><MapPinned size={82} strokeWidth={1.2} /><span>Campus ĐHQG-HCM</span></div></div>
    <div className="stats"><div className="stat"><MapPinned /><strong>{state.hubs.length}</strong><span>Hub minh họa</span></div><div className="stat"><Bike /><strong>{available}</strong><span>Xe khả dụng đủ pin</span></div><div className="stat"><Zap /><strong>{state.chargingPorts.length}</strong><span>Cổng sạc minh họa</span></div></div>
    <section className="section"><div className="section-title"><h2>Mạng lưới Hub minh họa</h2><span>Sơ đồ tương tác ở Phase 2</span></div><div className="hub-grid">{state.hubs.map(hub => <article className="hub-card" key={hub.id}><div className="hub-icon"><MapPinned size={21} /></div><h3>{hub.name}</h3><p>{hub.description}</p><span>{hub.totalParkingSlots} chỗ đỗ · dữ liệu mô phỏng</span></article>)}</div></section>
  </>;
}

function PhasePlaceholder({ title, phase }: { title: string; phase: number }) {
  return <section className="card placeholder"><LockKeyhole size={34} /><h1>{title}</h1><p>Chức năng này thuộc Phase {phase} theo đặc tả. Phase 1 chỉ triển khai khung ứng dụng, xác thực demo, phân quyền, dữ liệu seed và CI.</p><Link className="button" to="/">Về trang chủ</Link></section>;
}

function AppContent() {
  const { state, dispatch, recoveryMessage, clearRecoveryMessage } = useAppStore();
  const { notice, dismissNotice, validate } = useAuth();
  const [resetOpen, setResetOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => { validate(); }, [location.pathname, validate]);
  const reset = () => {
    dispatch({ type: 'RESET' });
    setResetOpen(false);
    setMessage('Đã khôi phục dữ liệu demo.');
    navigate('/');
  };
  const activeNotice = recoveryMessage ?? notice ?? message;
  return <div className="site-shell">
    <Navbar />
    {activeNotice && <div role="status" className="notice"><span>{activeNotice}</span><button type="button" onClick={() => { clearRecoveryMessage(); dismissNotice(); setMessage(null); }}>Đóng</button></div>}
    <main className="container"><Routes>
      <Route path="/" element={<ExploreHome />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/hubs/:id" element={<PhasePlaceholder title="Chi tiết Hub" phase={2} />} />
      <Route path="/routes" element={<PhasePlaceholder title="Gợi ý lộ trình" phase={2} />} />
      <Route path="/rentals/new/:vehicleId" element={<RequireAuth roles={['STUDENT']}><PhasePlaceholder title="Đặt xe" phase={3} /></RequireAuth>} />
      <Route path="/rentals/:id" element={<RequireAuth roles={['STUDENT']}><PhasePlaceholder title="Lượt thuê xe" phase={3} /></RequireAuth>} />
      <Route path="/my-activity" element={<RequireAuth roles={['STUDENT', 'PERSONAL_OWNER']}><PhasePlaceholder title="Hoạt động của tôi" phase={3} /></RequireAuth>} />
      <Route path="/charging" element={<RequireAuth roles={['STUDENT', 'PERSONAL_OWNER']}><PhasePlaceholder title="Đăng ký sạc" phase={4} /></RequireAuth>} />
      <Route path="/charging/:id" element={<RequireAuth roles={['STUDENT', 'PERSONAL_OWNER']}><PhasePlaceholder title="Phiên sạc" phase={4} /></RequireAuth>} />
      <Route path="/operator" element={<RequireAuth roles={['OPERATOR']}><PhasePlaceholder title="Bảng điều hành" phase={5} /></RequireAuth>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes></main>
    <footer className="footer"><div className="container"><span>Dữ liệu mô phỏng phục vụ đồ án — không kết nối xe/trạm sạc thực</span><button className="reset-button" type="button" onClick={() => setResetOpen(true)}><RotateCcw size={15} /> Khôi phục dữ liệu demo</button></div></footer>
    <ConfirmDialog open={resetOpen} title="Khôi phục dữ liệu demo?" description={`Thao tác sẽ xóa thay đổi dữ liệu trong trình duyệt và nạp lại ${state.hubs.length} Hub mẫu. Phiên đăng nhập hiện tại được giữ nguyên.`} confirmLabel="Khôi phục" onCancel={() => setResetOpen(false)} onConfirm={reset} />
  </div>;
}

export default function App() { return <AppContent />; }

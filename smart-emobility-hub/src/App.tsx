import { useEffect, useState, type ReactNode } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { LockKeyhole, RotateCcw } from 'lucide-react';
import type { Role } from './types/models';
import { hasRole } from './services/authService';
import { useAppStore } from './store/appStore';
import { useAuth } from './store/authContext';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import ExplorePage from './pages/ExplorePage';
import HubDetailPage from './pages/HubDetailPage';
import RoutePlannerPage from './pages/RoutePlannerPage';
import BookingPage from './pages/BookingPage';
import RentalDetailPage from './pages/RentalDetailPage';
import MyActivityPage from './pages/MyActivityPage';
import ChargingPage from './pages/ChargingPage';
import ChargingSessionPage from './pages/ChargingSessionPage';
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

function PhasePlaceholder({ title, phase }: { title: string; phase: number }) {
  return <section className="card placeholder"><LockKeyhole size={34} /><h1>{title}</h1><p>Chức năng này thuộc Phase {phase} theo đặc tả. Phase 3 đã triển khai đặt, nhận và trả xe; các nghiệp vụ còn lại sẽ được bổ sung ở phase sau.</p><Link className="button" to="/hubs">Về bản đồ Hub</Link></section>;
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
      <Route path="/" element={<HomePage />} />
      <Route path="/hubs" element={<ExplorePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/hubs/:id" element={<HubDetailPage />} />
      <Route path="/routes" element={<RoutePlannerPage />} />
      <Route path="/rentals/new/:vehicleId" element={<RequireAuth roles={['STUDENT']}><BookingPage /></RequireAuth>} />
      <Route path="/rentals/:id" element={<RequireAuth roles={['STUDENT']}><RentalDetailPage /></RequireAuth>} />
      <Route path="/my-activity" element={<RequireAuth roles={['STUDENT', 'PERSONAL_OWNER']}><MyActivityPage /></RequireAuth>} />
      <Route path="/charging" element={<RequireAuth roles={['STUDENT', 'PERSONAL_OWNER']}><ChargingPage /></RequireAuth>} />
      <Route path="/charging/:id" element={<RequireAuth roles={['STUDENT', 'PERSONAL_OWNER']}><ChargingSessionPage /></RequireAuth>} />
      <Route path="/operator" element={<RequireAuth roles={['OPERATOR']}><PhasePlaceholder title="Bảng điều hành" phase={5} /></RequireAuth>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes></main>
    <footer className="footer"><div className="container"><span>Dữ liệu mô phỏng phục vụ đồ án — không kết nối xe/trạm sạc thực</span><button className="reset-button" type="button" onClick={() => setResetOpen(true)}><RotateCcw size={15} /> Khôi phục dữ liệu demo</button></div></footer>
    <ConfirmDialog open={resetOpen} title="Khôi phục dữ liệu demo?" description={`Thao tác sẽ xóa thay đổi dữ liệu trong trình duyệt và nạp lại ${state.hubs.length} Hub mẫu. Phiên đăng nhập hiện tại được giữ nguyên.`} confirmLabel="Khôi phục" onCancel={() => setResetOpen(false)} onConfirm={reset} />
  </div>;
}

export default function App() { return <AppContent />; }

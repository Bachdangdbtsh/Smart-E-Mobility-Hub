import { useEffect, useState, type ReactNode } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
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
import OperatorPage from './pages/OperatorPage';
import WhatIfPage from './pages/WhatIfPage';
import Navbar from './components/Navbar';
import ConfirmDialog from './components/ConfirmDialog';
import Toast from './components/Toast';

function RequireAuth({ children, roles }: { children: ReactNode; roles: readonly Role[] }) {
  const { session, validate } = useAuth();
  const location = useLocation();
  useEffect(() => { validate(); }, [location.pathname, validate]);
  if (!session || Date.parse(session.expiresAt) <= Date.now()) return <Navigate to={`/login?returnTo=${encodeURIComponent(location.pathname)}`} replace />;
  if (!hasRole(session.role, roles)) return <section className="card"><h1>Không có quyền truy cập</h1><p>Tài khoản hiện tại không được sử dụng chức năng này trong bản demo.</p><Link to="/">Về trang chủ</Link></section>;
  return <>{children}</>;
}

type SlideDirection = 'none' | 'left-to-right' | 'right-to-left';

const OPERATOR_ROUTES: readonly [string, number][] = [
  ['/operator', 0],
  ['/whatif', 1],
  ['/', 2],
];

const CUSTOMER_ROUTES: readonly [string, number][] = [
  ['/rentals/new/', 1.5],
  ['/rentals/', 1.8],
  ['/hubs/', 1.2],
  ['/hubs', 1],
  ['/routes', 2],
  ['/charging/', 3.5],
  ['/charging', 3],
  ['/my-activity', 4],
  ['/', 0],
];

function matchesPrefix(pathname: string, prefix: string): boolean {
  if (prefix === '/') return pathname === '/';
  if (prefix.endsWith('/')) return pathname.startsWith(prefix);
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function getRouteOrder(pathname: string, role?: Role): number | null {
  if (pathname === '/login') return null;
  const routes = role === 'OPERATOR' ? OPERATOR_ROUTES : CUSTOMER_ROUTES;
  const matched = routes.find(([prefix]) => matchesPrefix(pathname, prefix));
  return matched ? matched[1] : null;
}

function getSlideDirection(prevPath: string, nextPath: string, role?: Role): SlideDirection {
  const prevOrder = getRouteOrder(prevPath, role);
  const nextOrder = getRouteOrder(nextPath, role);
  if (prevOrder === null || nextOrder === null || prevOrder === nextOrder) return 'none';
  return nextOrder < prevOrder ? 'left-to-right' : 'right-to-left';
}

function AppContent() {
  const { state, dispatch, recoveryMessage, clearRecoveryMessage } = useAppStore();
  const { session, notice, dismissNotice, validate } = useAuth();
  const [resetOpen, setResetOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const [transition, setTransition] = useState<{ pathname: string; direction: SlideDirection }>({
    pathname: location.pathname,
    direction: 'none',
  });
  if (transition.pathname !== location.pathname) {
    setTransition({
      pathname: location.pathname,
      direction: getSlideDirection(transition.pathname, location.pathname, session?.role),
    });
  }
  useEffect(() => { validate(); }, [location.pathname, validate]);
  const reset = () => {
    dispatch({ type: 'RESET' });
    setResetOpen(false);
    setMessage('Đã khôi phục dữ liệu demo.');
    navigate('/');
  };
  const activeNotice = recoveryMessage ?? notice ?? message;
  const routeClassName = transition.direction === 'none'
    ? 'route-transition'
    : `route-transition route-slide-${transition.direction}`;
  return <div className="site-shell">
    <Navbar />
    {activeNotice && <Toast message={activeNotice} onDismiss={() => { clearRecoveryMessage(); dismissNotice(); setMessage(null); }} />}
    <main className="container">
      <div key={location.pathname} className={routeClassName} data-slide-direction={transition.direction}>
        <Routes>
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
          <Route path="/operator" element={<RequireAuth roles={['OPERATOR']}><OperatorPage /></RequireAuth>} />
          <Route path="/whatif" element={<RequireAuth roles={['OPERATOR']}><WhatIfPage /></RequireAuth>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </main>
    <footer className="footer"><div className="container"><span>Dữ liệu mô phỏng phục vụ đồ án — không kết nối xe/trạm sạc thực</span><button className="reset-button" type="button" onClick={() => setResetOpen(true)}><RotateCcw size={15} /> Khôi phục dữ liệu demo</button></div></footer>
    <ConfirmDialog open={resetOpen} title="Khôi phục dữ liệu demo?" description={`Thao tác sẽ xóa thay đổi dữ liệu trong trình duyệt và nạp lại ${state.hubs.length} Hub mẫu. Phiên đăng nhập hiện tại được giữ nguyên.`} confirmLabel="Khôi phục" onCancel={() => setResetOpen(false)} onConfirm={reset} />
  </div>;
}

export default function App() { return <AppContent />; }

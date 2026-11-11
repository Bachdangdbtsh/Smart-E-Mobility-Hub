import { useEffect, useState, type ReactNode } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, LockKeyhole, RotateCcw } from 'lucide-react';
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

const galleryImages = [
  { src: '/mobiebike.jpg', title: 'MobieBike', alt: 'Người dùng xe đạp chia sẻ tại trạm' },
  { src: '/base64-177357155125875677431-17736363531991931562108.jpeg', title: 'Xe điện chia sẻ', alt: 'Người dùng xe điện trong khuôn viên' },
  { src: '/z76265589770556ea457396b97cb52bed37e3953c70abf-1773905180555337002561.jpg', title: 'Di chuyển cùng xe điện', alt: 'Sinh viên sử dụng xe điện chia sẻ' },
  { src: '/1-tram-sac-16959629007291552956766.jpg', title: 'Trạm sạc điện', alt: 'Dãy trụ sạc xe điện' },
  { src: '/edit-edit-toan-canh-lang-dai-hoc-tphcm-17843880552772137654224.webp', title: 'Toàn cảnh ĐHQG-HCM', alt: 'Toàn cảnh khu đô thị ĐHQG-HCM' },
] as const;

function ExploreHome() {
  const [activeImage, setActiveImage] = useState(0);
  const [galleryPaused, setGalleryPaused] = useState(false);
  useEffect(() => {
    if (galleryPaused) return;
    const timer = window.setInterval(() => setActiveImage(index => (index + 1) % galleryImages.length), 4000);
    return () => window.clearInterval(timer);
  }, [activeImage, galleryPaused]);

  return <>
    <section className="home-intro"><span className="eyebrow">SMART E-MOBILITY HUB / CAMPUS ĐHQG-HCM</span><h1>Di chuyển thông minh<br />cho một campus xanh.</h1><p>Khám phá nền tảng kết nối phương tiện điện, điểm đỗ và trạm sạc trong khu đô thị ĐHQG-HCM.</p><Link className="button" to="/login">Bắt đầu trải nghiệm <ArrowRight size={17} /></Link></section>
    <section className="home-gallery" aria-label="Hình ảnh di chuyển xanh tại campus">
      <div className="gallery-heading"><div><span className="eyebrow">KHÔNG GIAN DI CHUYỂN XANH</span><h2>Campus trong chuyển động</h2></div><span>{String(activeImage + 1).padStart(2, '0')} / {String(galleryImages.length).padStart(2, '0')}</span></div>
      <div className="gallery-track" onMouseEnter={() => setGalleryPaused(true)} onMouseLeave={() => setGalleryPaused(false)} onFocusCapture={() => setGalleryPaused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setGalleryPaused(false); }}>
        {galleryImages.map((photo, index) => <figure className={`gallery-photo${activeImage === index ? ' is-active' : ''}`} key={photo.src}>
          <button type="button" aria-label={`Xem ảnh ${index + 1}: ${photo.title}`} aria-pressed={activeImage === index} onClick={() => setActiveImage(index)}>
            <img src={photo.src} alt={photo.alt} />
            <span className="gallery-caption"><span>{String(index + 1).padStart(2, '0')}</span><strong>{photo.title}</strong></span>
          </button>
        </figure>)}
      </div>
    </section>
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

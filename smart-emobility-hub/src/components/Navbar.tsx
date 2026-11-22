import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { FlaskConical, LogOut, UserRound, Zap } from 'lucide-react';
import { useAuth } from '../store/authContext';
import { useAppStore } from '../store/appStore';
import ConfirmDialog from './ConfirmDialog';

const roleNames = { STUDENT: 'Sinh viên', PERSONAL_OWNER: 'Chủ xe cá nhân', OPERATOR: 'Người vận hành' };

export default function Navbar() {
  const { session, user, logout } = useAuth();
  const { state } = useAppStore();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const navigate = useNavigate();
  const hasOpenActivity = !!session && (state.rentals.some(rental => rental.userId === session.userId && ['RESERVED', 'ACTIVE'].includes(rental.status)) || state.chargingSessions.some(charging => charging.userId === session.userId && ['SCHEDULED', 'RESERVED', 'CHARGING'].includes(charging.status)));
  const confirmLogout = () => { logout(); setConfirmOpen(false); navigate('/login'); };
  return <>
    <header className="navbar">
      <div className="container nav-inner">
        <Link className="brand" to="/">
          <span className="brand-icon"><Zap size={20} />
          </span>
          <span className="brand-copy">
            <strong>Smart E-Mobility Hub</strong>
            <small>Hệ thống trạm xe điện thông minh</small>
          </span>
        </Link>
        <nav aria-label="Điều hướng chính">{session?.role === 'OPERATOR' ? 
          <>
            <NavLink to="/operator">Tổng quan</NavLink>
            <NavLink to="/whatif"><FlaskConical size={15} /> Mô phỏng kịch bản</NavLink>
            <NavLink to="/" end>Trang chủ</NavLink>
          </> 
          : 
          <>
            <NavLink to="/" end>Trang chủ</NavLink>
            <NavLink to="/hubs" end>Tìm Hub</NavLink>
            <NavLink to="/routes">Lộ trình</NavLink>
            {session && 
            <>
              <NavLink to="/whatif"><FlaskConical size={15} /> Mô phỏng kịch bản</NavLink>
              <NavLink to="/charging">Chỗ đỗ & Sạc</NavLink>
              <NavLink to="/my-activity">Lịch sử đặt xe</NavLink>
            </>}
          </>}
        </nav>
        <div className="account">{session && user ? 
          <>
            <span className="account-name"><UserRound size={16} /> {user.name}
              <small>{roleNames[session.role]}</small>
            </span>
            <button type="button" className="icon-button" title="Đăng xuất" aria-label="Đăng xuất" onClick={() => setConfirmOpen(true)}><LogOut size={19} />
            </button>
          </> 
          : 
          <Link className="button button-small" to="/login">Đăng nhập</Link>}
        </div>
      </div>
    </header>
    <ConfirmDialog 
      open={confirmOpen} title="Đăng xuất?" description={hasOpenActivity ? 'Bạn đang có giao dịch chưa hoàn tất. Bạn có muốn tiếp tục đăng xuất không? Dữ liệu giao dịch sẽ được giữ lại.' 
        : 'Bạn muốn kết thúc phiên đăng nhập demo?'} confirmLabel="Đăng xuất" onCancel={() => setConfirmOpen(false)} onConfirm={confirmLogout} /></>;
}

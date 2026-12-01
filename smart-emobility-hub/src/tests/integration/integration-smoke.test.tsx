import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import App from '../../App';
import { SESSION_KEY, createSession, saveSession } from '../../services/authService';
import { demoUsers } from '../../data/demoUsers';
import { AppStoreProvider } from '../../store/appStore';
import { AuthProvider } from '../../store/authContext';

function renderApp(path: string) {
  return render(<AppStoreProvider><AuthProvider><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></AuthProvider></AppStoreProvider>);
}

describe('login flow', () => {
  it.each(['STUDENT', 'PERSONAL_OWNER'] as const)('hides What-If from %s navigation but still blocks its direct URL', role => {
    saveSession(createSession(demoUsers.find(user => user.role === role)!, false));
    renderApp('/whatif');
    expect(within(screen.getByRole('navigation', { name: 'Điều hướng chính' })).queryByRole('link', { name: 'Mô phỏng kịch bản' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Không có quyền truy cập' })).toBeInTheDocument();
  });

  it('keeps What-If in operator navigation', () => {
    saveSession(createSession(demoUsers.find(user => user.role === 'OPERATOR')!, false));
    renderApp('/operator');
    expect(within(screen.getByRole('navigation', { name: 'Điều hướng chính' })).getByRole('link', { name: 'Mô phỏng kịch bản' })).toHaveAttribute('href', '/whatif');
    expect(within(screen.getByRole('navigation', { name: 'Điều hướng chính' })).getByRole('link', { name: 'Quản lý Hub Network' }).querySelector('img')).toHaveAttribute('src', '/icons/management.webp');
    expect(within(screen.getByRole('navigation', { name: 'Điều hướng chính' })).getByRole('link', { name: 'Trang chủ' }).querySelector('img')).toHaveAttribute('src', '/icons/home.png');
  });

  it('shows an icon before every customer navigation feature', () => {
    saveSession(createSession(demoUsers.find(user => user.role === 'STUDENT')!, false));
    renderApp('/');
    const navigation = screen.getByRole('navigation', { name: 'Điều hướng chính' });
    for (const [label, icon] of [['Trang chủ', 'home'], ['Tìm Hub', 'search'], ['Lộ trình', 'route'], ['Lịch sử đặt xe', 'history']]) {
      expect(within(navigation).getByRole('link', { name: label }).querySelector('img')).toHaveAttribute('src', `/icons/${icon}.png`);
    }
    expect(within(navigation).getByRole('link', { name: 'Chỗ đỗ & Sạc' }).querySelector('svg')).not.toBeNull();
  });

  it('rejects an expired remembered session on a guarded route', async () => {
    saveSession(createSession(demoUsers[0], true, Date.now() - 8 * 24 * 60 * 60 * 1000));
    renderApp('/my-activity');
    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Phiên làm việc đã hết hạn');
    expect(localStorage.getItem(SESSION_KEY)).toBeNull();
  });

  it('redirects guest, logs in by password, persists session and blocks after logout', async () => {
    const view = renderApp('/charging');
    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'student@hcmut.edu.vn' } });
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'Demo123!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    expect(screen.getByText('Đang xác thực tài khoản')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Đăng ký sạc' }, { timeout: 3000 })).toBeInTheDocument();
    expect(sessionStorage.getItem(SESSION_KEY)).not.toBeNull();
    view.unmount();
    renderApp('/charging');
    expect(await screen.findByRole('heading', { name: 'Đăng ký sạc' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Đăng xuất' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Đăng xuất' }));
    await waitFor(() => expect(sessionStorage.getItem(SESSION_KEY)).toBeNull());
    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
  });

  it('links HomePage CTA to /login for guest, /hubs for customer roles, and /operator for operator', () => {
    const guestView = renderApp('/');
    expect(screen.getByRole('link', { name: 'Bắt đầu trải nghiệm' })).toHaveAttribute('href', '/login');
    guestView.unmount();

    for (const [role, expectedHref] of [
      ['STUDENT', '/hubs'],
      ['PERSONAL_OWNER', '/hubs'],
      ['OPERATOR', '/operator'],
    ] as const) {
      saveSession(createSession(demoUsers.find(user => user.role === role)!, false));
      const view = renderApp('/');
      expect(screen.getByRole('link', { name: 'Bắt đầu trải nghiệm' })).toHaveAttribute('href', expectedHref);
      view.unmount();
    }
  });

  it('applies directional sliding transitions for customer and operator navigation', () => {
    saveSession(createSession(demoUsers.find(user => user.role === 'STUDENT')!, false));
    const customerView = renderApp('/');
    const getTransitionContainer = () => document.querySelector('.route-transition');
    expect(getTransitionContainer()).toHaveAttribute('data-slide-direction', 'none');

    fireEvent.click(within(screen.getByRole('navigation', { name: 'Điều hướng chính' })).getByRole('link', { name: 'Lịch sử đặt xe' }));
    expect(getTransitionContainer()).toHaveAttribute('data-slide-direction', 'right-to-left');

    fireEvent.click(within(screen.getByRole('navigation', { name: 'Điều hướng chính' })).getByRole('link', { name: 'Tìm Hub' }));
    expect(getTransitionContainer()).toHaveAttribute('data-slide-direction', 'left-to-right');
    customerView.unmount();

    saveSession(createSession(demoUsers.find(user => user.role === 'OPERATOR')!, false));
    const operatorView = renderApp('/');
    expect(getTransitionContainer()).toHaveAttribute('data-slide-direction', 'none');

    fireEvent.click(within(screen.getByRole('navigation', { name: 'Điều hướng chính' })).getByRole('link', { name: 'Quản lý Hub Network' }));
    expect(getTransitionContainer()).toHaveAttribute('data-slide-direction', 'left-to-right');

    fireEvent.click(within(screen.getByRole('navigation', { name: 'Điều hướng chính' })).getByRole('link', { name: 'Trang chủ' }));
    expect(getTransitionContainer()).toHaveAttribute('data-slide-direction', 'right-to-left');
    operatorView.unmount();
  });
});

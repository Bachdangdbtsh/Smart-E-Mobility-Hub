import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import App from '../../App';
import { demoUsers } from '../../data/demoUsers';
import { createSession, saveSession } from '../../services/authService';
import { executeRentalCommand } from '../../services/rentalService';
import { APP_STORAGE_KEY, createInitialState, saveAppState } from '../../store/persistence';
import { AppStoreProvider } from '../../store/appStore';
import { AuthProvider } from '../../store/authContext';

function renderAt(path: string) {
  return render(<AppStoreProvider><AuthProvider><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></AuthProvider></AppStoreProvider>);
}

describe('rental screens', () => {
  it('books, unlocks, returns and restores history after remount', async () => {
    saveSession(createSession(demoUsers[0], false));
    const view = renderAt('/hubs/metro');
    fireEvent.click(screen.getAllByRole('link', { name: 'Đặt phương tiện này' })[0]);
    expect(screen.getByRole('heading', { name: 'Đặt giữ chỗ phương tiện' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận đặt xe' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Xác nhận đặt xe' }));
    expect(await screen.findByText(/Đặt xe thành công — Mã mở khóa xe của bạn/)).toBeInTheDocument();
    const passcode = screen.getByText(/Đặt xe thành công — Mã mở khóa xe của bạn/).textContent?.match(/\d{5}/)?.[0];
    expect(passcode).toMatch(/^\d{5}$/);
    fireEvent.click(screen.getByRole('button', { name: 'Yêu cầu mở khóa phương tiện' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Mã passcode 5 chữ số' }), { target: { value: passcode } });
    fireEvent.click(screen.getByRole('button', { name: 'Mở khóa xe' }));
    expect(await screen.findByText('Mở khóa thành công (mô phỏng).')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Mức pin khi trả/), { target: { value: '50' } });
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận trả xe & khóa xe ngay' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Xác nhận trả xe' }));
    expect(await screen.findByText('Trả xe hoàn tất (mô phỏng).')).toBeInTheDocument();
    await waitFor(() => expect(JSON.parse(localStorage.getItem(APP_STORAGE_KEY)!).rentals[0].status).toBe('COMPLETED'));
    view.unmount();
    renderAt('/my-activity');
    expect(screen.getByRole('heading', { name: 'Lịch sử lượt thuê' })).toBeInTheDocument();
    expect(screen.getAllByText('Đã hoàn thành').length).toBeGreaterThan(0);
  });

  it('keeps booking when simulated hardware unlock fails', async () => {
    saveSession(createSession(demoUsers[0], false));
    const reserved = executeRentalCommand(createInitialState(), { type: 'RESERVE', userId: 'student-1', vehicleId: 'vehicle-1', returnHubId: 'ktx-a', rentalId: 'demo-rental', passcode: '04217', now: Date.now() });
    saveAppState(reserved.state);
    renderAt('/rentals/demo-rental');
    expect(screen.queryByText('04217')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Hiện mã' }));
    expect(screen.getByText('04217')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Yêu cầu mở khóa phương tiện' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Mã passcode 5 chữ số' }), { target: { value: '04217' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Mô phỏng lỗi mở khóa' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mở khóa xe' }));
    expect(await screen.findByText('Không thể mở khóa xe, liên hệ Operator tại Hub.')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(APP_STORAGE_KEY)!).rentals[0].status).toBe('RESERVED');
  });

  it('expires a saved reservation when the app loads', async () => {
    saveSession(createSession(demoUsers[0], false));
    const past = Date.now() - 16 * 60 * 1000;
    const reserved = executeRentalCommand(createInitialState(), { type: 'RESERVE', userId: 'student-1', vehicleId: 'vehicle-1', returnHubId: 'ktx-a', rentalId: 'expired-rental', passcode: '00012', now: past });
    saveAppState(reserved.state);
    renderAt('/my-activity');
    expect(screen.getAllByText('Đã hết hạn').length).toBeGreaterThan(0);
    await waitFor(() => expect(JSON.parse(localStorage.getItem(APP_STORAGE_KEY)!).rentals[0].status).toBe('EXPIRED'));
  });
});

import { fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import App from '../../App';
import { demoUsers } from '../../data/demoUsers';
import { createSession, saveSession } from '../../services/authService';
import { APP_STORAGE_KEY } from '../../store/persistence';
import { AppStoreProvider, useAppStore } from '../../store/appStore';
import type { ReactNode } from 'react';
import { AuthProvider } from '../../store/authContext';

function renderAt(path: string) {
  return render(<AppStoreProvider><AuthProvider><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></AuthProvider></AppStoreProvider>);
}

describe('charging screens', () => {
  it('lets a user choose an hour, then keeps the scheduled port free until that hour', async () => {
    saveSession(createSession(demoUsers[0], false));
    renderAt('/charging?hub=metro&port=metro-port-1');
    fireEvent.click(screen.getByRole('radio', { name: 'Đặt lịch theo khung giờ' }));
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const day = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;
    fireEvent.change(screen.getByLabelText('Ngày sạc'), { target: { value: day } });
    const slotSelect = screen.getByLabelText('Khung giờ sạc (60 phút, 07:00–22:00)') as HTMLSelectElement;
    const available = Array.from(slotSelect.options).find(option => option.value && !option.disabled);
    expect(available).toBeDefined();
    fireEvent.change(slotSelect, { target: { value: available!.value } });
    fireEvent.click(screen.getByRole('button', { name: 'Đặt lịch sạc' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Đặt lịch sạc' }));
    expect(await screen.findByText('Đã đặt lịch')).toBeInTheDocument();
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem(APP_STORAGE_KEY)!);
      expect(saved.chargingSessions[0].scheduledEndAt).toBeDefined();
      expect(saved.chargingPorts[0].status).toBe('AVAILABLE');
    });
    fireEvent.click(screen.getByRole('button', { name: 'Hủy phiên sạc' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Hủy phiên sạc' }));
    expect(await screen.findByText('Đã hủy')).toBeInTheDocument();
  });

  it('serializes simultaneous bookings from two independently mounted stores', async () => {
    const wrapper = ({ children }: { children: ReactNode }) => <AppStoreProvider>{children}</AppStoreProvider>;
    const one = renderHook(() => useAppStore(), { wrapper });
    const two = renderHook(() => useAppStore(), { wrapper });
    const now = Date.now();
    const slot = new Date(now);
    slot.setDate(slot.getDate() + 1);
    slot.setHours(10, 0, 0, 0);
    const base = { type: 'RESERVE' as const, hubId: 'metro', portId: 'metro-port-1', targetBatteryPercent: 80 as const, scheduledAt: slot.toISOString(), now };
    const results = await Promise.all([
      one.result.current.executeCharging({ ...base, userId: 'student-1', sessionId: 'concurrent-1' }),
      two.result.current.executeCharging({ ...base, userId: 'owner-1', sessionId: 'concurrent-2' }),
    ]);
    expect(results.filter(result => result.error === undefined)).toHaveLength(1);
    expect(results.filter(result => result.error !== undefined)).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem(APP_STORAGE_KEY)!).chargingSessions).toHaveLength(1);
  });

  it('registers from a Hub, starts, completes, and shows the freed port on return', async () => {
    saveSession(createSession(demoUsers[0], false));
    renderAt('/charging?hub=metro&port=metro-port-1');
    expect(screen.getByLabelText('Hub sạc')).toHaveValue('metro');
    expect(screen.getByLabelText('Cổng sạc')).toHaveValue('metro-port-1');
    fireEvent.click(screen.getByRole('button', { name: 'Đăng ký sạc' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Đăng ký sạc' }));
    expect(await screen.findByRole('heading', { name: 'Chi tiết phiên sạc' })).toBeInTheDocument();
    expect(screen.getByText('Đã giữ cổng')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu sạc (mô phỏng)' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Bắt đầu sạc (mô phỏng)' }));
    expect(await screen.findByText('Đang sạc')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Mô phỏng sạc hoàn tất' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Mô phỏng sạc hoàn tất' }));
    expect(await screen.findByText('Đã hoàn thành')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Tiến trình sạc' })).toHaveAttribute('aria-valuenow', '80');
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem(APP_STORAGE_KEY)!);
      expect(saved.chargingSessions[0].status).toBe('COMPLETED');
      expect(saved.chargingPorts.find((port: { id: string }) => port.id === 'metro-port-1').status).toBe('AVAILABLE');
    });
    fireEvent.click(screen.getByRole('link', { name: 'Đăng ký phiên mới' }));
    expect(screen.getByLabelText('Mức pin mục tiêu')).toHaveValue('100');
  });
});

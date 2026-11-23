import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import App from '../../App';
import { demoUsers } from '../../data/demoUsers';
import { createSession, saveSession } from '../../services/authService';
import { AppStoreProvider } from '../../store/appStore';
import { AuthProvider } from '../../store/authContext';
import { APP_STORAGE_KEY, createInitialState, saveAppState } from '../../store/persistence';

vi.mock('react-leaflet', async importOriginal => ({
  ...await importOriginal<typeof import('react-leaflet')>(),
  CircleMarker: () => null,
  Polyline: () => null,
}));

function renderOperator() {
  return render(<AppStoreProvider><AuthProvider><MemoryRouter initialEntries={['/operator']}><App /></MemoryRouter></AuthProvider></AppStoreProvider>);
}

describe('operator dashboard', () => {
  it('shows derived warnings, filters Hub rows, and reflects saved state updates', async () => {
    saveSession(createSession(demoUsers.find(user => user.role === 'OPERATOR')!, false));
    renderOperator();
    expect(screen.getByRole('heading', { name: 'Tổng quan mạng lưới Hub' })).toBeInTheDocument();
    expect(screen.getByText('Hub có cảnh báo').parentElement).toHaveTextContent('1');

    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(createInitialState().hubs.length + 1);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Chỉ hiện Hub có cảnh báo' }));
    expect(within(table).getAllByRole('row')).toHaveLength(2);
    expect(within(table).getByRole('button', { name: 'Ký túc xá Khu A' })).toBeInTheDocument();

    const updated = createInitialState();
    updated.parkingUsageByHub.metro = { occupiedParkingSlots: 54, reservedParkingSlots: 0 };
    saveAppState(updated);
    window.dispatchEvent(new StorageEvent('storage', { key: APP_STORAGE_KEY }));
    await waitFor(() => expect(screen.getByText('Hub có cảnh báo').parentElement).toHaveTextContent('2'));
    expect(within(table).getAllByRole('row')).toHaveLength(3);
  });

  it('blocks non-operator accounts from the dashboard', () => {
    saveSession(createSession(demoUsers.find(user => user.role === 'STUDENT')!, false));
    renderOperator();
    expect(screen.getByRole('heading', { name: 'Không có quyền truy cập' })).toBeInTheDocument();
  });

  it('opens relocation, validates capacity, and updates the dashboard and stored customer data', () => {
    saveSession(createSession(demoUsers.find(user => user.role === 'OPERATOR')!, false));
    renderOperator();
    fireEvent.click(screen.getByRole('button', { name: 'Điều phối phương tiện' }));
    const dialog = screen.getByRole('dialog', { name: 'Điều phối phương tiện' });
    fireEvent.change(within(dialog).getByLabelText('Hub gửi'), { target: { value: 'bach-khoa' } });
    fireEvent.change(within(dialog).getByLabelText('Hub nhận'), { target: { value: 'metro' } });
    fireEvent.change(within(dialog).getByLabelText('Số xe chuyển'), { target: { value: '2' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Xác nhận' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent('chỉ có 1 xe khả dụng');
    expect(JSON.parse(localStorage.getItem(APP_STORAGE_KEY) ?? 'null')).toBeNull();

    fireEvent.change(within(dialog).getByLabelText('Hub gửi'), { target: { value: 'ktx-a' } });
    fireEvent.change(within(dialog).getByLabelText('Số xe chuyển'), { target: { value: '1' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Xác nhận' }));
    expect(screen.queryByRole('dialog', { name: 'Điều phối phương tiện' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Đã điều phối 1 xe');
    expect(screen.getByText('Hub có cảnh báo').parentElement).toHaveTextContent('0');
    const saved = JSON.parse(localStorage.getItem(APP_STORAGE_KEY)!);
    expect(saved.parkingUsageByHub['ktx-a'].occupiedParkingSlots).toBe(14);
    expect(saved.parkingUsageByHub.metro.occupiedParkingSlots).toBe(37);
    expect(saved.vehicles.filter((vehicle: { currentHubId: string }) => vehicle.currentHubId === 'metro')).toHaveLength(6);
  });
});

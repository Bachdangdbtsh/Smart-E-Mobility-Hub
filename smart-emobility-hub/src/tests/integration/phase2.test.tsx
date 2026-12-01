import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import App from '../../App';
import { demoHubs } from '../../data/demoHubs';
import { AppStoreProvider } from '../../store/appStore';
import { AuthProvider } from '../../store/authContext';

// jsdom cannot render Leaflet's SVG paths, while the real browser can.
vi.mock('react-leaflet', async importOriginal => ({
  ...await importOriginal<typeof import('react-leaflet')>(),
  CircleMarker: () => null,
  Polyline: () => null,
}));

function renderAt(path: string) {
  return render(<AppStoreProvider><AuthProvider><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></AuthProvider></AppStoreProvider>);
}

describe('Phase 2 screens', () => {
  it('keeps the animated Phase 1 home gallery and links to Hub discovery', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { name: /Di chuyển xanh/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Xem ảnh 1: Smart E - Mobility Hub' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Xem ảnh 2: Người dùng hài lòng với chất lượng xe điện' }));
    expect(screen.getByRole('button', { name: 'Xem ảnh 2: Người dùng hài lòng với chất lượng xe điện' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: 'Tìm Hub' })).toHaveAttribute('href', '/hubs');
  });

  it('filters Hub cards and opens a detail tab', () => {
    renderAt('/hubs');
    expect(document.querySelectorAll('.hub-map-icon')).toHaveLength(demoHubs.length);
    fireEvent.change(screen.getByRole('textbox', { name: 'Tìm theo tên Hub' }), { target: { value: 'Metro' } });
    expect(screen.getByText(`Hiển thị 1/${demoHubs.length} Hub`)).toBeInTheDocument();
    expect(document.querySelectorAll('.hub-map-icon')).toHaveLength(1);
    expect(screen.getAllByRole('link', { name: 'Chỉ đường ngay!' })[0]).toHaveAttribute('href', '/routes?to=metro');
    fireEvent.click(screen.getByRole('link', { name: 'Xem chi tiết Hub →' }));
    expect(screen.getByRole('heading', { name: /Ga Metro ĐHQG/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Chỗ đỗ/ }));
    expect(screen.getByText('Tình trạng chỗ đỗ')).toBeInTheDocument();
  });

  it('selects a current location before drawing the requested Hub route on OpenStreetMap', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ code: 'Ok', routes: [{ distance: 650, duration: 480,
        geometry: { coordinates: [[106.800539, 10.875248], [106.803028, 10.870211]] },
        legs: [{ steps: [{ name: 'Đường số 1', distance: 400 }, { name: 'Đường số 2', distance: 250 }] }],
      }] }),
    } as Response);
    try {
      renderAt('/routes?to=thu-vien');
      expect(screen.getByLabelText('Bản đồ các Hub trong khu đô thị ĐHQG-HCM')).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Địa điểm hiện tại của bạn' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Xác nhận vị trí và tiếp tục/ })).toBeDisabled();
      fireEvent.click(screen.getByRole('button', { name: 'Ga Metro ĐHQG' }));
      fireEvent.click(screen.getByRole('button', { name: /Xác nhận vị trí và tiếp tục/ }));
      expect(screen.getByLabelText('Hub đích')).toHaveValue('thu-vien');
      fireEvent.click(screen.getByRole('button', { name: 'Chỉ đường' }));
      await waitFor(() => expect(screen.getByText('Đường số 1')).toBeInTheDocument());
      expect(screen.getByRole('heading', { name: 'Chặng 1 · Đến Hub gần nhất' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Chặng 2 · Đến Hub đích' })).toBeInTheDocument();
      expect(screen.getByText('Đường số 2')).toBeInTheDocument();
      expect(fetchMock).toHaveBeenCalledOnce();
    } finally {
      fetchMock.mockRestore();
    }
  });
});

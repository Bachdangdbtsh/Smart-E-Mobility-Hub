import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import type { FeatureCollection, LineString } from 'geojson';
import type { Layer, StyleFunction } from 'leaflet';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import App from '../../App';
import { demoUsers } from '../../data/demoUsers';
import { createSession, saveSession } from '../../services/authService';
import { defaultPolicyConfig } from '../../services/policyEngine';
import { CUSTOM_SCENARIOS_KEY } from '../../services/customScenarios';
import { SIMULATION_STORAGE_KEY } from '../../services/simulationStorage';
import { AppStoreProvider } from '../../store/appStore';
import { AuthProvider } from '../../store/authContext';
import { APP_STORAGE_KEY, createInitialState } from '../../store/persistence';
import { SimulationProvider } from '../../store/simulationContext';
import type { RoadProperties } from '../../services/roadNetwork';

vi.mock('../../components/CampusRealMap', () => ({ default: ({ children }: { children: ReactNode }) => <div>{children}</div> }));
vi.mock('react-leaflet', () => ({
  CircleMarker: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  Tooltip: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  GeoJSON: ({ data, style, onEachFeature }: {
    data: FeatureCollection<LineString, RoadProperties>;
    style: StyleFunction;
    onEachFeature: (feature: FeatureCollection<LineString, RoadProperties>['features'][number], layer: Layer) => void;
  }) => <div>{data.features.map(feature => {
    let onClick: () => void = () => {};
    onEachFeature(feature, { on: (_event: string, listener: () => void) => { onClick = listener; }, bindTooltip: () => undefined } as unknown as Layer);
    return <button type="button" key={feature.properties.id} onClick={() => onClick()} data-color={style(feature)?.color}>Tuyến {feature.properties.id}</button>;
  })}</div>,
}));

function renderWhatIf() {
  saveSession(createSession(demoUsers.find(user => user.role === 'OPERATOR')!, false));
  return render(<AppStoreProvider><AuthProvider><MemoryRouter initialEntries={['/whatif']}><SimulationProvider><App /></SimulationProvider></MemoryRouter></AuthProvider></AppStoreProvider>);
}

describe('What-If page rendering with saved snapshots', () => {
  it('starts a fresh run without the previous run records or fees', () => {
    const state = createInitialState();
    state.violationLog = [{ id: 'old', action: 'transfer', message: 'Previous run', fee: 50000, createdAt: new Date().toISOString() }];
    state.totalViolationFee = 50000;
    localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(state));
    localStorage.setItem(SIMULATION_STORAGE_KEY, JSON.stringify({ beforeState: state, simState: state, policyConfig: defaultPolicyConfig, mode: 'manual' }));
    renderWhatIf();
    fireEvent.click(screen.getByRole('button', { name: /Bắt đầu/ }));
    const saved = JSON.parse(localStorage.getItem(SIMULATION_STORAGE_KEY) ?? '{}');
    expect(saved.beforeState.violationLog).toEqual([]);
    expect(saved.simState.violationLog).toEqual([]);
    expect(saved.simState.totalViolationFee).toBe(0);
    expect(saved.runtime.journeyLog).toEqual([]);
    expect(saved.runtime.completedTrips).toBe(0);
  });
  it('restores an older snapshot whose policy lacks recently added route fields', () => {
    const state = createInitialState();
    const olderPolicy = Object.fromEntries(Object.entries(defaultPolicyConfig).filter(([key]) => !['forbiddenZones', 'highTrafficRoutes'].includes(key)));
    localStorage.setItem(SIMULATION_STORAGE_KEY, JSON.stringify({ beforeState: state, simState: state, policyConfig: olderPolicy, mode: 'manual' }));
    renderWhatIf();
    expect(screen.getByRole('heading', { name: 'Mô phỏng Kịch bản' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Bản đồ Hub Campus' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mô phỏng các kịch bản' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Giới hạn vận hành' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Phí vi phạm' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Chọn tuyến cấm' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: 'Chọn tuyến đông đúc' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('Đường cấm (0)')).toBeInTheDocument();
    expect(screen.getByText('Đường đông (0)')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Before / After' })).toBeInTheDocument();
  });

  it('ignores an invalid snapshot and still renders controls', () => {
    localStorage.setItem(SIMULATION_STORAGE_KEY, JSON.stringify({ policyConfig: defaultPolicyConfig }));
    renderWhatIf();
    expect(screen.getByRole('heading', { name: 'Mô phỏng Kịch bản' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bắt đầu' })).toBeInTheDocument();
  });

  it('lets the operator change the forbidden-road fine before starting', () => {
    renderWhatIf();
    const fine = screen.getByRole('spinbutton', { name: 'Phí phạt đi vào đường cấm (₫)' });
    expect(fine).toHaveValue(250000);
    fireEvent.change(fine, { target: { value: '275000' } });
    expect(fine).toHaveValue(275000);
    expect(screen.getByText('275.000 ₫')).toBeInTheDocument();
  });

  it('adds a complete custom scenario after the presets and restores it after reload', () => {
    const view = renderWhatIf();
    fireEvent.click(screen.getByRole('button', { name: 'Thêm kịch bản' }));
    const dialog = screen.getByRole('dialog', { name: 'Thêm kịch bản tùy chỉnh' });
    fireEvent.change(within(dialog).getByRole('textbox', { name: 'Tên kịch bản' }), { target: { value: 'Giờ tan học' } });
    fireEvent.change(within(dialog).getByRole('spinbutton', { name: 'Chuyển xe tối đa / lần' }), { target: { value: '7' } });
    fireEvent.change(within(dialog).getByRole('spinbutton', { name: 'Phí phạt đi vào đường cấm (₫)' }), { target: { value: '300000' } });
    fireEvent.change(within(dialog).getByRole('combobox', { name: 'Trạng thái tuyến R3' }), { target: { value: 'forbidden' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Xác nhận thêm' }));

    const customButton = screen.getByRole('button', { name: 'Giờ tan học' });
    expect(customButton.parentElement?.nextElementSibling).toBe(screen.getByRole('button', { name: 'Thêm kịch bản' }));
    expect(customButton.parentElement).toHaveClass('active');
    expect(screen.getByRole('button', { name: 'Xóa kịch bản Giờ tan học' })).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: 'Chuyển xe tối đa / lần' })).toHaveValue(7);
    expect(screen.getByRole('spinbutton', { name: 'Phí phạt đi vào đường cấm (₫)' })).toHaveValue(300000);
    expect(screen.getByText('Đường cấm (1)')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(CUSTOM_SCENARIOS_KEY) ?? '[]')).toHaveLength(1);

    view.unmount();
    renderWhatIf();
    fireEvent.click(screen.getByRole('button', { name: 'Giờ tan học' }));
    expect(screen.getByRole('spinbutton', { name: 'Chuyển xe tối đa / lần' })).toHaveValue(7);
    expect(screen.getByText('Đường cấm (1)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Xóa kịch bản Giờ tan học' }));
    expect(screen.queryByRole('button', { name: 'Giờ tan học' })).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(CUSTOM_SCENARIOS_KEY) ?? '[]')).toHaveLength(0);
    expect(screen.getByRole('spinbutton', { name: 'Chuyển xe tối đa / lần' })).toHaveValue(3);
  });

  it('toggles a sample road between forbidden, congested, and unmarked on the map', () => {
    renderWhatIf();
    const road = () => screen.getByRole('button', { name: 'Tuyến R3' });
    expect(road()).toHaveAttribute('data-color', '#2563a5');
    fireEvent.click(road());
    expect(screen.getByText('Đường cấm (0)')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Chọn tuyến cấm' }));
    fireEvent.click(road());
    expect(screen.getByText('Đường cấm (1)')).toBeInTheDocument();
    expect(road()).toHaveAttribute('data-color', '#df3348');
    fireEvent.click(road());
    expect(screen.getByText('Đường cấm (0)')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Chọn tuyến đông đúc' }));
    fireEvent.click(road());
    expect(screen.getByText('Đường đông (1)')).toBeInTheDocument();
    expect(road()).toHaveAttribute('data-color', '#e3a008');
    fireEvent.click(screen.getByRole('button', { name: 'Thoát chế độ chọn' }));
    fireEvent.click(road());
    expect(screen.getByText('Đường đông (1)')).toBeInTheDocument();
  });

  it('marks an added Hub link from the route list even when lines overlap on the map', () => {
    renderWhatIf();
    fireEvent.change(screen.getByLabelText('Danh sách tuyến nối Hub (27)'), { target: { value: 'R12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Đánh dấu cấm' }));
    expect(screen.getByText('Đường cấm (1)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tuyến R12' })).toHaveAttribute('data-color', '#df3348');
    fireEvent.click(screen.getByRole('button', { name: 'Đánh dấu đông đúc' }));
    expect(screen.getByText('Đường cấm (0)')).toBeInTheDocument();
    expect(screen.getByText('Đường đông (1)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tuyến R12' })).toHaveAttribute('data-color', '#e3a008');
  });

  it('starts autonomous simulation and still allows a manual dispatch', () => {
    renderWhatIf();
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Xe đang di chuyển')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Áp dụng (Apply)' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Điều phối thử' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByRole('combobox', { name: 'Hub gửi' }), { target: { value: 'ktx-a' } });
    fireEvent.change(within(dialog).getByRole('combobox', { name: 'Hub nhận' }), { target: { value: 'metro' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Chạy thử' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText(/Đã điều phối thử 1 xe/)).toBeInTheDocument();
    expect(screen.getAllByRole('table')).toHaveLength(2);
    const comparison = screen.getAllByRole('table')[1];
    expect(within(comparison).getByRole('row', { name: /Ký túc xá Khu A/ })).toBeInTheDocument();
    expect(within(comparison).getByRole('row', { name: /Ga Metro ĐHQG/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Dừng \(/ }));
    expect(screen.getByText(/Mô phỏng đã kết thúc/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Áp dụng (Apply)' })).toBeEnabled();
  });

  it('advances the persisted virtual clock without opening dispatch', async () => {
    renderWhatIf();
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu' }));
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem(SIMULATION_STORAGE_KEY) ?? '{}');
      expect(saved.runtime?.virtualSeconds).toBeGreaterThan(7 * 3600);
      expect(saved.runtime?.journeyLog.length).toBeGreaterThan(0);
    }, { timeout: 3000 });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Nhật ký hành trình')).toBeInTheDocument();
  });

  it('shows a policy violation immediately while running without changing any Hub', () => {
    renderWhatIf();
    fireEvent.click(screen.getByRole('button', { name: 'Chọn tuyến cấm' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tuyến R3' }));
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Điều phối thử' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByRole('combobox', { name: 'Hub gửi' }), { target: { value: 'ktx-a' } });
    fireEvent.change(within(dialog).getByRole('combobox', { name: 'Hub nhận' }), { target: { value: 'bach-khoa' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Chạy thử' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent('tuyến cấm R3');
    expect(screen.getByText('250.000 ₫ phí vi phạm')).toBeInTheDocument();
    expect(screen.getAllByRole('table')).toHaveLength(1);
  });

  it('does not charge a policy fee for an incomplete dispatch form', () => {
    renderWhatIf();
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Điều phối thử' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Chạy thử' }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Hub gửi và Hub nhận hợp lệ');
    expect(screen.getByText('0 ₫ phí vi phạm')).toBeInTheDocument();
    expect(screen.getByText('Xe đang di chuyển')).toBeInTheDocument();
  });
});

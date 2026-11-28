import { useState } from 'react';
import { AlertTriangle, ArrowRightLeft, BatteryCharging, Bike, CircleParking, MapPin } from 'lucide-react';
import CampusRealMap from '../components/CampusRealMap';
import RelocationDialog from '../components/RelocationDialog';
import { getHubAlert } from '../services/alertService';
import { getHubSummary } from '../services/hubService';
import { useAppStore } from '../store/appStore';
import type { ChargingPortStatus } from '../types/models';

const portStatusLabels: Record<ChargingPortStatus, string> = {
  AVAILABLE: 'Trống',
  RESERVED: 'Đã đặt trước',
  CHARGING: 'Đang sạc',
  OUT_OF_SERVICE: 'Ngừng hoạt động',
};

export default function OperatorPage() {
  const { state, executeRelocation } = useAppStore();
  const [alertsOnly, setAlertsOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string>();
  const [relocationOpen, setRelocationOpen] = useState(false);
  const [relocationMessage, setRelocationMessage] = useState('');
  const summaries = state.hubs.map(hub => getHubSummary(state, hub));
  const alerts = summaries.map(summary => getHubAlert(state, summary.hub));
  const alertByHub = new Map(alerts.map(alert => [alert.hubId, alert]));
  const affected = summaries.filter(summary => alertByHub.get(summary.hub.id)?.isOverloaded);
  const visible = alertsOnly ? affected : summaries;
  const selected = summaries.find(summary => summary.hub.id === selectedId) ?? affected[0] ?? summaries[0];
  const selectedAlert = selected && alertByHub.get(selected.hub.id);
  const availableVehicles = summaries.reduce((total, summary) => total + summary.availableVehicles, 0);
  const freePorts = summaries.reduce((total, summary) => total + summary.freePorts, 0);

  return (
    <div className="operator-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">VẬN HÀNH · DỮ LIỆU MÔ PHỎNG</span>
          <h1>Tổng quan mạng lưới Hub</h1>
          <p>Giám sát tải chỗ đỗ và cổng sạc từ dữ liệu demo trong trình duyệt.</p>
        </div>
      </div>

      <div className="operator-kpis" aria-label="Chỉ số mạng lưới">
        <div><MapPin size={20} /><span>Tổng Hub</span><strong>{summaries.length}</strong></div>
        <div><AlertTriangle size={20} /><span>Hub có cảnh báo</span><strong className="kpi-value-danger">{affected.length}</strong></div>
        <div><Bike size={20} /><span>Xe khả dụng</span><strong className="kpi-value-success">{availableVehicles}</strong></div>
        <div><BatteryCharging size={20} /><span>Cổng sạc trống</span><strong className="kpi-value-success">{freePorts}</strong></div>
      </div>

      <div className="operator-overview">
        <section className="operator-map" aria-label="Bản đồ Hub">
          <CampusRealMap
            hubs={summaries}
            selectedHubId={selectedId}
            alertHubIds={new Set(affected.map(summary => summary.hub.id))}
            onSelectHub={setSelectedId}
          />
        </section>
        <aside className="operator-alerts">
          <div className="operator-section-heading">
            <div>
              <span className="eyebrow">CẢNH BÁO TỪ DỮ LIỆU DEMO</span>
              <h2>Hub cần chú ý</h2>
            </div>
            <span className="operator-alert-count">{affected.length}</span>
          </div>
          {affected.length === 0 ? (
            <p className="empty-state">Không có Hub vượt ngưỡng cảnh báo.</p>
          ) : (
            <ul className="operator-alert-list">
              {affected.map(summary => {
                const alert = alertByHub.get(summary.hub.id)!;
                return (
                  <li key={summary.hub.id}>
                    <button type="button" className={selected?.hub.id === summary.hub.id ? 'operator-alert-item selected' : 'operator-alert-item'} onClick={() => setSelectedId(summary.hub.id)}>
                      <AlertTriangle size={17} aria-hidden="true" />
                      <span><strong>{summary.hub.name}</strong><small>{alert.reasons.join(' · ')}</small></span>
                      <span className="operator-alert-percent">{alert.parkingPercent}%</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {selected && selectedAlert && (
            <div className="operator-selected" aria-live="polite">
              <h3>{selected.hub.name}</h3>
              <p className={selectedAlert.isOverloaded ? 'overload-badge' : 'operator-safe-badge'}>
                {selectedAlert.isOverloaded ? `Nguy cơ quá tải · ${selectedAlert.reasons.join(' · ')}` : 'Trong ngưỡng an toàn'}
              </p>
              <dl>
                <div><dt>Chỗ đỗ đã dùng / giữ</dt><dd>{selected.occupiedParking} / {selected.reservedParking}</dd></div>
                <div><dt>Chỗ đỗ trống</dt><dd>{selected.freeParking} / {selected.hub.totalParkingSlots}</dd></div>
                <div><dt>Cổng sạc trống</dt><dd>{selected.freePorts} / {selected.ports.length}</dd></div>
                <div><dt>Xe khả dụng</dt><dd>{selected.availableVehicles} / {selected.vehicles.length}</dd></div>
              </dl>
              <h4>Trạng thái từng cổng sạc</h4>
              {selected.ports.length === 0 ? <p>Hub chưa có cổng sạc.</p> : (
                <ul className="operator-port-list">
                  {selected.ports.map(port => <li key={port.id}><span>{port.code}</span><strong>{portStatusLabels[port.status]}</strong></li>)}
                </ul>
              )}
            </div>
          )}
        </aside>
      </div>

      <section className="operator-table-section">
        <div className="operator-section-heading">
          <div>
            <span className="eyebrow">TRẠNG THÁI HIỆN TẠI</span>
            <h2>Danh sách Hub</h2>
          </div>
          <div className="operator-actions">
            <label className="operator-filter"><input type="checkbox" checked={alertsOnly} onChange={event => setAlertsOnly(event.target.checked)} /> Chỉ hiện Hub có cảnh báo</label>
            <button type="button" className="button button-small" onClick={() => { setRelocationMessage(''); setRelocationOpen(true); }}><ArrowRightLeft size={16} /> Điều phối phương tiện</button>
          </div>
        </div>
        {relocationMessage && <p className="operator-relocation-success" role="status">{relocationMessage}</p>}
        <div className="operator-table-wrap">
          <table className="operator-table">
            <thead><tr><th scope="col">Hub</th><th scope="col">Chỗ đỗ</th><th scope="col">Tải chỗ đỗ</th><th scope="col">Cổng sạc trống</th><th scope="col">Trạng thái</th></tr></thead>
            <tbody>
              {visible.map(summary => {
                const alert = alertByHub.get(summary.hub.id)!;
                return (
                  <tr key={summary.hub.id}>
                    <th scope="row"><button type="button" onClick={() => setSelectedId(summary.hub.id)}>{summary.hub.name}</button></th>
                    <td>{summary.freeParking} / {summary.hub.totalParkingSlots} trống</td>
                    <td>{alert.parkingPercent}%</td>
                    <td>{summary.freePorts} / {summary.ports.length}</td>
                    <td>{alert.isOverloaded ? <span className="overload-badge">Nguy cơ quá tải · {alert.reasons.join(' · ')}</span> : <span className="operator-safe-badge">Ổn định</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {visible.length === 0 && <p className="empty-state">Không có Hub phù hợp bộ lọc.</p>}
        </div>
      </section>
      <p className="operator-disclaimer"><CircleParking size={15} /> Dữ liệu mô phỏng · Điều phối chỉ cập nhật trong trình duyệt; không kết nối xe, cảm biến hoặc hệ thống điều phối thật.</p>
      {relocationOpen && <RelocationDialog state={state} onClose={() => setRelocationOpen(false)} onConfirm={executeRelocation} onComplete={message => { setRelocationMessage(message); setRelocationOpen(false); }} />}
    </div>
  );
}

import { useState } from 'react';
import { getHubSummary } from '../../services/hubService';
import { useSimulation } from '../../store/simulationContext';

export default function DispatchModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: (message: string) => void }) {
  const { simState, runDispatch } = useSimulation();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [count, setCount] = useState('1');
  const [error, setError] = useState('');
  if (!simState) return null;

  const hubs = simState.hubs.filter(hub => hub.status === 'ACTIVE');
  const submit = () => {
    const result = runDispatch({ fromHubId: from, toHubId: to, count: Number(count) });
    if (result.error) {
      setError(result.error);
      return;
    }
    const fromName = hubs.find(hub => hub.id === from)?.name ?? from;
    const toName = hubs.find(hub => hub.id === to)?.name ?? to;
    onSuccess(`Đã điều phối thử ${count} xe từ ${fromName} đến ${toName}. Kết quả bên dưới đã cập nhật.`);
    onClose();
  };

  return <div className="modal-backdrop">
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="simulation-dispatch-title">
      <h2 id="simulation-dispatch-title">Điều phối trong mô phỏng</h2>
      <p>Chọn Hub gửi, Hub nhận và số xe. Thao tác này chỉ cập nhật snapshot What‑If.</p>
      <label>Hub gửi
        <select value={from} onChange={event => { setFrom(event.target.value); setError(''); }}>
          <option value="">— Chọn Hub —</option>
          {hubs.map(hub => <option key={hub.id} value={hub.id}>{hub.name} · {getHubSummary(simState, hub).availableVehicles} xe</option>)}
        </select>
      </label>
      <label>Hub nhận
        <select value={to} onChange={event => { setTo(event.target.value); setError(''); }}>
          <option value="">— Chọn Hub —</option>
          {hubs.filter(hub => hub.id !== from).map(hub => <option key={hub.id} value={hub.id}>{hub.name} · {getHubSummary(simState, hub).freeParking} chỗ trống</option>)}
        </select>
      </label>
      <label>Số lượng xe
        <input type="number" min="1" step="1" value={count} onChange={event => { setCount(event.target.value); setError(''); }} />
      </label>
      {error && <p className="operator-relocation-error" role="alert">{error}</p>}
      <div className="modal-actions">
        <button type="button" className="button button-light" onClick={onClose}>Hủy</button>
        <button type="button" className="button" onClick={submit}>Chạy thử</button>
      </div>
    </div>
  </div>;
}

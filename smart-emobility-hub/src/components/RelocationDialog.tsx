import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { getHubAlert } from '../services/alertService';
import { getHubSummary } from '../services/hubService';
import type { RelocationCommand, RelocationResult } from '../services/operatorService';
import type { AppState } from '../types/models';

type Props = {
  state: AppState;
  onClose: () => void;
  onConfirm: (command: RelocationCommand) => RelocationResult;
  onComplete: (message: string) => void;
};

export default function RelocationDialog({ state, onClose, onConfirm, onComplete }: Props) {
  const titleId = useId();
  const sourceRef = useRef<HTMLSelectElement>(null);
  const [fromHubId, setFromHubId] = useState('');
  const [toHubId, setToHubId] = useState('');
  const [count, setCount] = useState('1');
  const [error, setError] = useState('');
  const summaries = state.hubs.filter(hub => hub.status === 'ACTIVE').map(hub => getHubSummary(state, hub));
  const source = summaries.find(summary => summary.hub.id === fromHubId);
  const destination = summaries.find(summary => summary.hub.id === toHubId);
  const maxCount = Math.min(source?.availableVehicles ?? 0, destination?.freeParking ?? 0);

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    sourceRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus();
    };
  }, [onClose]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    const result = onConfirm({ fromHubId, toHubId, count: Number(count) });
    if (result.error) {
      setError(result.error);
      return;
    }
    onComplete(`Đã điều phối ${count} xe từ ${source?.hub.name} đến ${destination?.hub.name}.`);
  };

  return (
    <div className="modal-backdrop" role="presentation">
      <div className="modal operator-relocation-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 id={titleId}>Điều phối phương tiện</h2>
        <p>Chuyển ngay xe khả dụng giữa các Hub trong dữ liệu mô phỏng.</p>
        <form className="operator-relocation-form" onSubmit={submit} noValidate>
          <label htmlFor="relocation-from">Hub gửi</label>
          <select
            id="relocation-from"
            ref={sourceRef}
            value={fromHubId}
            onChange={event => {
              const nextHubId = event.target.value;
              setFromHubId(nextHubId);
              if (toHubId === nextHubId) setToHubId('');
              setError('');
            }}
            required
          >
            <option value="">— Chọn Hub gửi —</option>
            {summaries.filter(summary => summary.availableVehicles > 0).map(summary => (
              <option key={summary.hub.id} value={summary.hub.id}>{summary.hub.name} · {summary.availableVehicles} xe khả dụng</option>
            ))}
          </select>

          <label htmlFor="relocation-to">Hub nhận</label>
          <select id="relocation-to" value={toHubId} onChange={event => { setToHubId(event.target.value); setError(''); }} required>
            <option value="">— Chọn Hub nhận —</option>
            {summaries.filter(summary => summary.hub.id !== fromHubId).map(summary => (
              <option key={summary.hub.id} value={summary.hub.id}>
                {summary.hub.name}{getHubAlert(state, summary.hub).isOverloaded ? ' ⚠' : ''} · {summary.freeParking} chỗ trống
              </option>
            ))}
          </select>

          <label htmlFor="relocation-count">Số xe chuyển</label>
          <input id="relocation-count" type="number" min="1" max={maxCount || undefined} step="1" value={count} onChange={event => { setCount(event.target.value); setError(''); }} required />
          {source && destination && <small>Tối đa {maxCount} xe theo số xe khả dụng và chỗ đỗ trống.</small>}
          {error && <p className="operator-relocation-error" role="alert">{error}</p>}

          <div className="modal-actions">
            <button type="button" className="button button-light" onClick={onClose}>Hủy</button>
            <button type="submit" className="button">Xác nhận</button>
          </div>
        </form>
      </div>
    </div>
  );
}

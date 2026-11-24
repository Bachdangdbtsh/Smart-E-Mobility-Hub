import { useState, type FormEvent } from 'react';
import { sampleRoads } from '../../services/roadNetwork';
import type { PolicyConfig } from '../../services/policyEngine';

type Props = {
  initialPolicy: PolicyConfig;
  existingNames: string[];
  onConfirm: (policy: PolicyConfig) => void;
  onClose: () => void;
};

const limits: { key: keyof Pick<PolicyConfig, 'maxTransferCount' | 'maxRentalMinutes' | 'maxPasscodeAttempts' | 'freeChargingMinutes'>; label: string; min: number }[] = [
  { key: 'maxTransferCount', label: 'Chuyển xe tối đa / lần', min: 1 },
  { key: 'maxRentalMinutes', label: 'Thời gian thuê tối đa (phút)', min: 1 },
  { key: 'maxPasscodeAttempts', label: 'Số lần thử mở khóa xe', min: 1 },
  { key: 'freeChargingMinutes', label: 'Thời gian sạc miễn phí (phút)', min: 0 },
];

const fees: { key: keyof PolicyConfig['violationFees']; label: string }[] = [
  { key: 'transfer', label: 'Phí phạt quá lượt chuyển xe (₫)' },
  { key: 'rental', label: 'Phí phạt quá giờ thuê xe (₫)' },
  { key: 'charging', label: 'Phí phạt vi phạm cổng sạc (₫)' },
  { key: 'forbiddenRoad', label: 'Phí phạt đi vào đường cấm (₫)' },
];

export default function CustomScenarioModal({ initialPolicy, existingNames, onConfirm, onClose }: Props) {
  const [policy, setPolicy] = useState<PolicyConfig>(() => ({
    ...initialPolicy,
    name: '',
    violationFees: { ...initialPolicy.violationFees },
    forbiddenZones: [...initialPolicy.forbiddenZones],
    highTrafficRoutes: [...initialPolicy.highTrafficRoutes],
  }));
  const [error, setError] = useState('');

  const changeRoad = (id: string, status: string) => {
    setPolicy(previous => ({
      ...previous,
      forbiddenZones: status === 'forbidden' ? [...previous.forbiddenZones.filter(road => road !== id), id] : previous.forbiddenZones.filter(road => road !== id),
      highTrafficRoutes: status === 'traffic' ? [...previous.highTrafficRoutes.filter(road => road !== id), id] : previous.highTrafficRoutes.filter(road => road !== id),
    }));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = policy.name.trim();
    if (!name) {
      setError('Vui lòng nhập tên kịch bản.');
      return;
    }
    if (existingNames.some(existing => existing.toLocaleLowerCase('vi-VN') === name.toLocaleLowerCase('vi-VN'))) {
      setError('Tên kịch bản đã tồn tại. Hãy chọn tên khác.');
      return;
    }
    onConfirm({ ...policy, name });
  };

  return <div className="modal-backdrop">
    <div className="modal whatif-custom-modal" role="dialog" aria-modal="true" aria-labelledby="custom-scenario-title">
      <h2 id="custom-scenario-title">Thêm kịch bản tùy chỉnh</h2>
      <p>Thiết lập chính sách, mức phí và trạng thái các tuyến trước khi thêm.</p>
      <form onSubmit={submit}>
        <label className="whatif-custom-name">Tên kịch bản
          <input type="text" required maxLength={60} value={policy.name} onChange={event => { setPolicy(previous => ({ ...previous, name: event.target.value })); setError(''); }} placeholder="Ví dụ: Giờ tan học" />
        </label>
        <fieldset>
          <legend>Giới hạn vận hành</legend>
          <div className="whatif-params-grid">
            {limits.map(({ key, label, min }) => <label key={key}>{label}
              <input type="number" min={min} step="1" required value={policy[key]} onChange={event => setPolicy(previous => ({ ...previous, [key]: Number(event.target.value) }))} />
            </label>)}
          </div>
        </fieldset>
        <fieldset>
          <legend>Phí vi phạm</legend>
          <div className="whatif-params-grid">
            {fees.map(({ key, label }) => <label key={key}>{label}
              <input type="number" min="0" step="1" required value={policy.violationFees[key]} onChange={event => setPolicy(previous => ({ ...previous, violationFees: { ...previous.violationFees, [key]: Number(event.target.value) } }))} />
            </label>)}
          </div>
        </fieldset>
        <fieldset>
          <legend>Tuyến đường</legend>
          <div className="whatif-custom-roads">
            {sampleRoads.map(road => {
              const id = road.properties.id;
              let status = '';
              if (policy.forbiddenZones.includes(id)) status = 'forbidden';
              else if (policy.highTrafficRoutes.includes(id)) status = 'traffic';
              return <label key={id}><span>{id} · {road.properties.name}</span>
                <select aria-label={`Trạng thái tuyến ${id}`} value={status} onChange={event => changeRoad(id, event.target.value)}>
                  <option value="">Bình thường</option>
                  <option value="forbidden">Đường cấm</option>
                  <option value="traffic">Đường đông</option>
                </select>
              </label>;
            })}
          </div>
        </fieldset>
        {error && <p className="operator-relocation-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="button button-light" onClick={onClose}>Hủy</button>
          <button type="submit" className="button">Xác nhận thêm</button>
        </div>
      </form>
    </div>
  </div>;
}

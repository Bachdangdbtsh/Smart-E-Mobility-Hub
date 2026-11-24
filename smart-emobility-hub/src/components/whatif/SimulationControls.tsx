import { useState, type ReactNode } from 'react';
import { Sliders, Sparkles, AlertCircle, Ban, TrafficCone, Plus, X } from 'lucide-react';
import { useSimulation } from '../../store/simulationContext';
import type { PolicyConfig } from '../../services/policyEngine';
import { loadCustomScenarios, saveCustomScenarios } from '../../services/customScenarios';
import { sampleRoads } from '../../services/roadNetwork';
import CustomScenarioModal from './CustomScenarioModal';

const PRESETS: Record<string, PolicyConfig> = {
  campus: {
    name: 'Campus an toàn mặc định',
    maxTransferCount: 3,
    maxRentalMinutes: 60,
    maxPasscodeAttempts: 5,
    freeChargingMinutes: 30,
    violationFees: { transfer: 50000, rental: 30000, charging: 20000, forbiddenRoad: 250000 },
    forbiddenZones: [],
    highTrafficRoutes: [],
  },
  metro: {
    name: 'Giờ cao điểm Ga Metro',
    maxTransferCount: 6,
    maxRentalMinutes: 45,
    maxPasscodeAttempts: 5,
    freeChargingMinutes: 20,
    violationFees: { transfer: 80000, rental: 50000, charging: 30000, forbiddenRoad: 250000 },
    forbiddenZones: [],
    highTrafficRoutes: [],
  },
  event: {
    name: 'Sự kiện / Lễ hội sinh viên',
    maxTransferCount: 10,
    maxRentalMinutes: 90,
    maxPasscodeAttempts: 5,
    freeChargingMinutes: 45,
    violationFees: { transfer: 40000, rental: 25000, charging: 15000, forbiddenRoad: 250000 },
    forbiddenZones: [],
    highTrafficRoutes: [],
  },
  chargingPriority: {
    name: 'Ưu tiên sạc & Cân bằng lưới',
    maxTransferCount: 2,
    maxRentalMinutes: 30,
    maxPasscodeAttempts: 3,
    freeChargingMinutes: 60,
    violationFees: { transfer: 60000, rental: 40000, charging: 50000, forbiddenRoad: 250000 },
    forbiddenZones: [],
    highTrafficRoutes: [],
  },

};

export default function SimulationControls({ onDispatch, onStart, map }: { onDispatch: () => void; onStart: () => void; map: ReactNode }) {
  const { running, remainingMs, mode, start, stop, simState, policyConfig, configurePolicy, mapMode, setMapMode, toggleForbiddenZone, toggleHighTrafficRoute } = useSimulation();
  const [minutes, setMinutes] = useState('2');
  const [manual, setManual] = useState(true);
  const [selectedRoadId, setSelectedRoadId] = useState(sampleRoads[0]?.properties.id ?? '');
  const [customScenarios, setCustomScenarios] = useState(loadCustomScenarios);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const activePreset = Object.entries(PRESETS).find(([, preset]) => JSON.stringify(preset) === JSON.stringify(policyConfig))?.[0]
    ?? customScenarios.find(({ policy }) => JSON.stringify(policy) === JSON.stringify(policyConfig))?.id ?? '';

  const submit = () => {
    start(Math.min(5, Math.max(1, Number(minutes) || 1)) * 60_000, manual);
    onStart();
  };

  const applyPreset = (key: string) => {
    configurePolicy(PRESETS[key]);
  };

  const addCustomScenario = (policy: PolicyConfig) => {
    const next = [...customScenarios, { id: crypto.randomUUID(), policy }];
    saveCustomScenarios(next);
    setCustomScenarios(next);
    configurePolicy(policy);
    setCustomModalOpen(false);
  };

  const removeCustomScenario = (id: string) => {
    const scenario = customScenarios.find(item => item.id === id);
    if (!scenario) return;
    const next = customScenarios.filter(item => item.id !== id);
    saveCustomScenarios(next);
    setCustomScenarios(next);
    if (policyConfig.name === scenario.policy.name) configurePolicy(PRESETS.campus);
  };

  const handleFieldChange = (field: keyof PolicyConfig, value: number) => {
    configurePolicy({
      ...policyConfig,
      [field]: Math.max(1, value || 1),
    });
  };

  const handleFeeChange = (key: keyof PolicyConfig['violationFees'], value: number) => {
    configurePolicy({
      ...policyConfig,
      violationFees: {
        ...policyConfig.violationFees,
        [key]: Math.max(0, value || 0),
      },
    });
  };

  return (
    <section className="card whatif-controls">
      <div>
        <span className="eyebrow">ĐIỀU KHIỂN MÔ PHỎNG</span>
        <h2>Chạy một kịch bản an toàn</h2>
      </div>

      {/* Main control row */}
      <div className="whatif-control-grid">
        <label>
          Thời gian (phút)
          <input
            type="number"
            min="1"
            max="5"
            value={minutes}
            onChange={e => setMinutes(e.target.value)}
            disabled={running}
          />
        </label>

        <label className="check-row">
          <input
            type="checkbox"
            checked={manual}
            onChange={e => setManual(e.target.checked)}
            disabled={running}
          />
          <span>Manual-Apply</span>
        </label>

        <button
          className="button button-light"
          type="button"
          onClick={onDispatch}
          disabled={!simState || !running}
          title={!simState || !running ? 'Bấm Bắt đầu để kích hoạt điều phối' : 'Điều phối phương tiện thử nghiệm'}
        >
          Điều phối thử
        </button>

        {running ? (
          <button className="button" type="button" onClick={stop}>
            Dừng ({Math.ceil(remainingMs / 1000)}s)
          </button>
        ) : (
          <button className="button" type="button" onClick={submit}>
            Bắt đầu
          </button>
        )}
      </div>

      <p className="whatif-hint">
        {running ? 'Xe tự phát sinh chuyến đi và di chuyển trên mạng đường mỗi 0,5 giây.' : 'Bấm Bắt đầu để chạy dữ liệu mẫu hiện có. 2 phút thực = 1 giờ mô phỏng (×30).'}
        {' '}Chế độ: {mode === 'manual' ? 'Manual-Apply — chỉ ghi vào dữ liệu thật sau khi chọn Áp dụng.' : 'Xem trước tự động; vẫn cần xác nhận Áp dụng để bảo vệ dữ liệu thật.'}
      </p>

      <div className="whatif-scenario-layout">
      {map}
      <div className="whatif-policy-panel">
        <div className="whatif-policy-header">
          <div>
            <h2 className="whatif-policy-title"><Sliders size={17} /> Mô phỏng các kịch bản</h2>
            <small className="whatif-policy-subtitle">
              Chọn kịch bản mẫu và điều chỉnh các quy tắc trước khi bắt đầu.
            </small>
          </div>

          {/* Quick preset buttons */}
          <div className="whatif-presets">
            <span className="preset-label"><Sparkles size={13} /> Kịch bản mẫu:</span>
            <button
              type="button"
              className={`preset-chip ${activePreset === 'campus' ? 'active' : ''}`}
              onClick={() => applyPreset('campus')}
              disabled={running}
            >
              Mặc định Campus
            </button>
            <button
              type="button"
              className={`preset-chip ${activePreset === 'metro' ? 'active' : ''}`}
              onClick={() => applyPreset('metro')}
              disabled={running}
            >
              Cao điểm Ga Metro
            </button>
            <button
              type="button"
              className={`preset-chip ${activePreset === 'event' ? 'active' : ''}`}
              onClick={() => applyPreset('event')}
              disabled={running}
            >
              Hội thảo / Sự kiện
            </button>
            <button
              type="button"
              className={`preset-chip ${activePreset === 'chargingPriority' ? 'active' : ''}`}
              onClick={() => applyPreset('chargingPriority')}
              disabled={running}
            >
              Ưu tiên Sạc điện
            </button>
            {customScenarios.map(({ id, policy }) => <span key={id} className={`preset-custom${activePreset === id ? ' active' : ''}`}>
              <button type="button" className="preset-chip" onClick={() => configurePolicy(policy)} disabled={running}>{policy.name}</button>
              <button type="button" className="preset-remove" aria-label={`Xóa kịch bản ${policy.name}`} title={`Xóa kịch bản ${policy.name}`} onClick={() => removeCustomScenario(id)} disabled={running}>
                <X size={13} aria-hidden="true" />
              </button>
            </span>)}
            <button type="button" className="preset-chip preset-add" aria-label="Thêm kịch bản" title="Thêm kịch bản" onClick={() => setCustomModalOpen(true)} disabled={running}>
              <Plus size={16} aria-hidden="true" /> Thêm
            </button>
          </div>

          {/* Road selection is only available before the scenario starts. */}
          <div className="whatif-advanced-panel whatif-setting-group">
            <h3>Vùng và tuyến đường</h3>
            <button type="button" className={`whatif-map-mode${mapMode === 'forbidden' ? ' active forbidden' : ''}`} aria-pressed={mapMode === 'forbidden'} disabled={running} onClick={() => setMapMode(mapMode === 'forbidden' ? null : 'forbidden')}><Ban size={17} /> Chọn tuyến cấm</button>
            <button type="button" className={`whatif-map-mode${mapMode === 'highTraffic' ? ' active traffic' : ''}`} aria-pressed={mapMode === 'highTraffic'} disabled={running} onClick={() => setMapMode(mapMode === 'highTraffic' ? null : 'highTraffic')}><TrafficCone size={17} /> Chọn tuyến đông đúc</button>
            {mapMode && <p className="whatif-map-instruction" role="status">Nhấp vào một tuyến màu trên bản đồ để {mapMode === 'forbidden' ? 'đánh dấu hoặc bỏ đánh dấu đường cấm' : 'đánh dấu hoặc bỏ đánh dấu đường đông đúc'}.</p>}
            {mapMode && <button type="button" className="whatif-map-cancel" onClick={() => setMapMode(null)}>Thoát chế độ chọn</button>}
            <div className="whatif-road-catalog">
              <label htmlFor="whatif-road-select">Danh sách tuyến nối Hub ({sampleRoads.length})</label>
              <select id="whatif-road-select" value={selectedRoadId} onChange={event => setSelectedRoadId(event.target.value)} disabled={running}>
                {sampleRoads.map(road => <option key={road.properties.id} value={road.properties.id}>{road.properties.id} · {road.properties.name} ({(road.properties.distanceMeters / 1000).toFixed(1)} km)</option>)}
              </select>
              <div>
                <button type="button" disabled={running || !selectedRoadId} onClick={() => toggleForbiddenZone(selectedRoadId)}>{policyConfig.forbiddenZones.includes(selectedRoadId) ? 'Bỏ đường cấm' : 'Đánh dấu cấm'}</button>
                <button type="button" disabled={running || !selectedRoadId} onClick={() => toggleHighTrafficRoute(selectedRoadId)}>{policyConfig.highTrafficRoutes.includes(selectedRoadId) ? 'Bỏ đường đông' : 'Đánh dấu đông đúc'}</button>
              </div>
            </div>
            <div className="whatif-road-selections">
              <div><strong>Đường cấm ({policyConfig.forbiddenZones.length})</strong>{policyConfig.forbiddenZones.length ? policyConfig.forbiddenZones.map(id => <button key={id} type="button" disabled={running} onClick={() => toggleForbiddenZone(id)} title="Bỏ đánh dấu đường cấm">{id} · {sampleRoads.find(road => road.properties.id === id)?.properties.name ?? id} ×</button>) : <small>Chưa chọn</small>}</div>
              <div><strong>Đường đông ({policyConfig.highTrafficRoutes.length})</strong>{policyConfig.highTrafficRoutes.length ? policyConfig.highTrafficRoutes.map(id => <button key={id} type="button" disabled={running} onClick={() => toggleHighTrafficRoute(id)} title="Bỏ đánh dấu đường đông">{id} · {sampleRoads.find(road => road.properties.id === id)?.properties.name ?? id} ×</button>) : <small>Chưa chọn</small>}</div>
            </div>
          </div>
        </div>

        <div className="whatif-setting-group">
        <h3>Giới hạn vận hành</h3>
        <div className="whatif-params-grid">
          <label>
            Chuyển xe tối đa / lần
            <input
              type="number"
              min="1"
              max="20"
              value={policyConfig.maxTransferCount}
              onChange={e => handleFieldChange('maxTransferCount', Number(e.target.value))}
              disabled={running}
            />
          </label>

          <label>
            Thời gian thuê tối đa (phút)
            <input
              type="number"
              min="15"
              max="360"
              step="15"
              value={policyConfig.maxRentalMinutes}
              onChange={e => handleFieldChange('maxRentalMinutes', Number(e.target.value))}
              disabled={running}
            />
          </label>

          <label>
            Số lần thử mở khóa xe
            <input
              type="number"
              min="1"
              max="10"
              value={policyConfig.maxPasscodeAttempts}
              onChange={e => handleFieldChange('maxPasscodeAttempts', Number(e.target.value))}
              disabled={running}
            />
          </label>

          <label>
            Thời gian sạc miễn phí (phút)
            <input
              type="number"
              min="0"
              max="180"
              step="10"
              value={policyConfig.freeChargingMinutes}
              onChange={e => handleFieldChange('freeChargingMinutes', Number(e.target.value))}
              disabled={running}
            />
          </label>
        </div>
        </div>

        <div className="whatif-setting-group">
        <h3>Phí vi phạm</h3>
        <div className="whatif-params-grid">
          <label>
            Phí phạt quá lượt chuyển xe (₫)
            <input
              type="number"
              step="5000"
              min="0"
              value={policyConfig.violationFees.transfer}
              onChange={e => handleFeeChange('transfer', Number(e.target.value))}
              disabled={running}
            />
          </label>

          <label>
            Phí phạt quá giờ thuê xe (₫)
            <input
              type="number"
              step="5000"
              min="0"
              value={policyConfig.violationFees.rental}
              onChange={e => handleFeeChange('rental', Number(e.target.value))}
              disabled={running}
            />
          </label>

          <label>
            Phí phạt vi phạm cổng sạc (₫)
            <input
              type="number"
              step="5000"
              min="0"
              value={policyConfig.violationFees.charging}
              onChange={e => handleFeeChange('charging', Number(e.target.value))}
              disabled={running}
            />
          </label>
          <label>
            Phí phạt đi vào đường cấm (₫)
            <input
              type="number"
              step="5000"
              min="0"
              value={policyConfig.violationFees.forbiddenRoad}
              onChange={e => handleFeeChange('forbiddenRoad', Number(e.target.value))}
              disabled={running}
            />
          </label>
        </div>
        </div>

        <div className="whatif-param-note">
          <AlertCircle size={14} />
          <span>
            Chính sách đang áp dụng: <strong>{policyConfig.name}</strong>. Khi thực hiện điều phối trong mô phỏng, nếu vượt quá <strong>{policyConfig.maxTransferCount} xe/lần</strong> sẽ ghi nhận vi phạm với mức phạt <strong>{policyConfig.violationFees.transfer.toLocaleString('vi-VN')} ₫</strong>. Mỗi lần đi vào đường cấm bị phạt <strong>{policyConfig.violationFees.forbiddenRoad.toLocaleString('vi-VN')} ₫</strong>.
          </span>
        </div>
      </div>
      </div>
      {customModalOpen && <CustomScenarioModal
        initialPolicy={policyConfig}
        existingNames={[...Object.values(PRESETS).map(preset => preset.name), ...customScenarios.map(scenario => scenario.policy.name)]}
        onConfirm={addCustomScenario}
        onClose={() => setCustomModalOpen(false)}
      />}
    </section>
  );
}

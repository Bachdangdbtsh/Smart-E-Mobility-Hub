import { useState, type ChangeEvent } from 'react';
import { useSimulation } from '../../store/simulationContext';
import { parsePolicyConfig } from '../../services/policyEngine';

export default function PolicySetupModal({ onClose }: { onClose: () => void }) {
  const { policyConfig, configurePolicy } = useSimulation();
  const [config, setConfig] = useState(policyConfig);
  const [error, setError] = useState('');

  const file = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        setConfig(parsePolicyConfig(JSON.parse(String(reader.result))));
        setError('');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Không thể đọc policy.');
      }
    };
    reader.readAsText(selected);
  };

  return (
    <div className="modal-backdrop">
      <div className="modal" role="dialog" aria-modal="true">
        <h2>Cài đặt chính sách</h2>
        <p>Chọn policy mặc định hoặc tải JSON cho kịch bản này.</p>
        <label>
          Policy JSON
          <input type="file" accept="application/json,.json" onChange={file} />
        </label>
        <label>
          Chuyển tối đa / lần
          <input
            type="number"
            min="1"
            value={config.maxTransferCount}
            onChange={e => setConfig({ ...config, maxTransferCount: Number(e.target.value) })}
          />
        </label>
        {error && <p className="operator-relocation-error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="button button-light" onClick={onClose}>
            Hủy
          </button>
          <button
            type="button"
            className="button"
            onClick={() => {
              configurePolicy(parsePolicyConfig(config));
              onClose();
            }}
          >
            Lưu policy
          </button>
        </div>
      </div>
    </div>
  );
}

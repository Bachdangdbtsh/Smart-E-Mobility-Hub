import { useEffect, useMemo, useState } from 'react';
import WhatIfMap from '../components/whatif/WhatIfMap';
import SimulationControls from '../components/whatif/SimulationControls';
import DispatchModal from '../components/whatif/DispatchModal';
import SimulationResult from '../components/whatif/SimulationResult';
import { getHubAlert } from '../services/alertService';
import { getHubSummary } from '../services/hubService';
import { useAppStore } from '../store/appStore';
import { useSimulation } from '../store/simulationContext';

export default function WhatIfPage() {
  const [dispatch, setDispatch] = useState(false);
  const [notice, setNotice] = useState('');
  const [selectedHubId, setSelectedHubId] = useState<string>();
  const { state } = useAppStore();
  const { simState, running } = useSimulation();
  useEffect(() => {
    if (!running) setDispatch(false);
  }, [running]);
  const displayedState = simState ?? state;
  const hubs = useMemo(() => displayedState.hubs.map(hub => getHubSummary(displayedState, hub)), [displayedState]);
  const alertHubIds = useMemo(() => new Set(displayedState.hubs.filter(hub => getHubAlert(displayedState, hub).isOverloaded).map(hub => hub.id)), [displayedState]);

  return (
    <div className="whatif-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">OPERATOR TOOL · QUẢN LÝ VẬN HÀNH</span>
          <h1>Mô phỏng Kịch bản</h1>
          <p>Thiết lập thông số, thử nghiệm các kịch bản điều phối và kiểm soát chính sách giao thông trước khi áp dụng vào thực tế.</p>
        </div>
      </div>
      <SimulationControls onDispatch={() => setDispatch(true)} onStart={() => { setNotice(''); setDispatch(true); }} map={
        <WhatIfMap state={displayedState} hubs={hubs} selectedHubId={selectedHubId} alertHubIds={alertHubIds} onSelectHub={setSelectedHubId} isSimulated={!!simState} />
      } />
      {notice && simState && <p className="whatif-feedback" role="status">{notice}</p>}
      {simState && <SimulationResult />}
      {dispatch && <DispatchModal onClose={() => setDispatch(false)} onSuccess={setNotice} />}
    </div>
  );
}


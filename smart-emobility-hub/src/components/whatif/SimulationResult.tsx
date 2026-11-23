import { downloadJSON } from '../../utils/download';
import { useSimulation } from '../../store/simulationContext';
import { getHubSummary } from '../../services/hubService';
import { formatVirtualTime } from '../../services/simulationRunner';

export default function SimulationResult() {
  const { beforeState, simState, violations, running, remainingMs, runtime, apply, discard } = useSimulation();
  if (!simState || !beforeState) return null;
  const changedHubs = simState.hubs.flatMap(hub => {
    const before = getHubSummary(beforeState, hub);
    const after = getHubSummary(simState, hub);
    return before.availableVehicles !== after.availableVehicles || before.occupiedParking !== after.occupiedParking ? [{ hub, before, after }] : [];
  });
  const exportResult = () => downloadJSON({
    beforeState, afterState: simState, violations, totalFee: simState.totalViolationFee ?? 0,
    metrics: runtime ? {
      completedTrips: runtime.completedTrips, forbiddenEntries: runtime.forbiddenEntries,
      trafficTraversals: runtime.trafficTraversals,
      averageTrafficMinutes: runtime.trafficTraversals ? runtime.trafficSeconds / runtime.trafficTraversals / 60 : 0,
      trafficDelayMinutes: runtime.trafficDelaySeconds / 60,
      parkingAlerts: runtime.parkingAlerts, chargingAlerts: runtime.chargingAlerts,
    } : null,
    journeyLog: runtime?.journeyLog ?? [],
  }, `whatif-result-${Date.now()}.json`);

  return <section className="card whatif-result">
    <div className="page-heading"><div><span className="eyebrow">KẾT QUẢ PHÂN TÍCH</span><h2>Before / After</h2></div><strong>{(simState.totalViolationFee ?? 0).toLocaleString('vi-VN')} ₫ phí vi phạm</strong></div>
    <p className="whatif-result-status" role="status">{running ? `Mô phỏng đang chạy · ${formatVirtualTime(runtime?.virtualSeconds ?? 7 * 3600)} (×30) · còn ${Math.ceil(remainingMs / 1000)} giây. Số liệu cập nhật mỗi 0,5 giây.` : 'Mô phỏng đã kết thúc. Có thể xuất báo cáo, áp dụng hoặc bỏ qua.'}</p>
    {runtime && <div className="whatif-live-metrics" aria-label="Số liệu mô phỏng trực tiếp">
      <div><span>Đồng hồ ảo</span><strong>{formatVirtualTime(runtime.virtualSeconds)}</strong></div>
      <div><span>Xe đang di chuyển</span><strong>{runtime.inTransit.length}</strong></div>
      <div><span>Chuyến hoàn tất</span><strong>{runtime.completedTrips}</strong></div>
      <div><span>Vào đường cấm</span><strong>{runtime.forbiddenEntries}</strong></div>
      <div><span>TB qua tuyến đông</span><strong>{runtime.trafficTraversals ? (runtime.trafficSeconds / runtime.trafficTraversals / 60).toFixed(1) : '0'} phút</strong></div>
      <div><span>Trễ do đường đông</span><strong>{(runtime.trafficDelaySeconds / 60).toFixed(1)} phút</strong></div>
      <div><span>Cảnh báo bến đỗ</span><strong>{runtime.parkingAlerts.length}</strong></div>
      <div><span>Cảnh báo sạc</span><strong>{runtime.chargingAlerts.length}</strong></div>
    </div>}
    <table className="operator-table"><thead><tr><th>Chỉ số</th><th>Before</th><th>After</th></tr></thead><tbody>
      <tr><th>Xe đang ở Hub</th><td>{beforeState.vehicles.filter(v => v.currentHubId).length}</td><td>{simState.vehicles.filter(v => v.currentHubId).length}</td></tr>
      <tr><th>Số lượt vi phạm</th><td>—</td><td>{violations.length}</td></tr>
    </tbody></table>
    {changedHubs.length > 0 && <div className="operator-table-wrap"><table className="operator-table"><thead><tr><th>Hub</th><th>Xe khả dụng trước</th><th>Xe khả dụng sau</th><th>Chỗ đỗ trước</th><th>Chỗ đỗ sau</th></tr></thead><tbody>
      {changedHubs.map(({ hub, before, after }) => <tr key={hub.id}><th>{hub.name}</th><td>{before.availableVehicles}</td><td>{after.availableVehicles}</td><td>{before.occupiedParking}</td><td>{after.occupiedParking}</td></tr>)}
    </tbody></table></div>}
    <h3>Vi phạm chi tiết</h3>
    {violations.length ? <ul>{violations.map(item => <li key={item.id}>{item.message} · <strong>{item.fee.toLocaleString('vi-VN')} ₫</strong></li>)}</ul> : <p>Chưa có vi phạm.</p>}
    {runtime && <><h3>Nhật ký hành trình</h3><div className="whatif-journey-log" aria-live="polite">{runtime.journeyLog.length ? [...runtime.journeyLog].reverse().slice(0, 12).map((event, index) => <p key={`${event.timeSeconds}-${event.type}-${index}`}><time>{formatVirtualTime(event.timeSeconds)}</time> {event.detail}</p>) : <p>Đang đợi xe phát sinh chuyến đi...</p>}</div></>}
    <div className="modal-actions">
      <button type="button" className="button button-light" onClick={discard}>Bỏ qua (Discard)</button>
      <button type="button" className="button button-light" onClick={exportResult}>Xuất JSON (Export)</button>
      <button type="button" className="button" onClick={apply} disabled={running}>Áp dụng (Apply)</button>
    </div>
  </section>;
}

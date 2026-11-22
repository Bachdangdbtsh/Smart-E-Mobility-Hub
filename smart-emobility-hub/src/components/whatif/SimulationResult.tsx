import { downloadJSON } from '../../utils/download';
import { useSimulation } from '../../store/simulationContext';
import { getHubSummary } from '../../services/hubService';

export default function SimulationResult() {
  const { beforeState, simState, violations, running, remainingMs, apply, discard } = useSimulation();

  if (!simState || !beforeState) {
    return null;
  }

  const beforeVehicles = beforeState.vehicles.filter(v => v.currentHubId).length;
  const afterVehicles = simState.vehicles.filter(v => v.currentHubId).length;
  const changedHubs = simState.hubs.flatMap(hub => {
    const before = getHubSummary(beforeState, hub);
    const after = getHubSummary(simState, hub);
    return before.availableVehicles !== after.availableVehicles || before.occupiedParking !== after.occupiedParking
      ? [{ hub, before, after }]
      : [];
  });

  const exportResult = () => {
    downloadJSON(
      {
        beforeState,
        afterState: simState,
        violations,
        totalFee: simState.totalViolationFee ?? 0,
      },
      `whatif-result-${Date.now()}.json`
    );
  };

  return (
    <section className="card whatif-result">
      <div className="page-heading">
        <div>
          <span className="eyebrow">KẾT QUẢ PHÂN TÍCH</span>
          <h2>Before / After</h2>
        </div>
        <strong>{(simState.totalViolationFee ?? 0).toLocaleString('vi-VN')} ₫ phí vi phạm</strong>
      </div>

      <p className="whatif-result-status" role="status">
        {running
          ? `Đang chạy (${Math.ceil(remainingMs / 1000)} giây còn lại). Kết quả được cập nhật sau mỗi lần điều phối thử; đồng hồ không tự tạo thay đổi.`
          : 'Mô phỏng đã kết thúc. Xem kết quả bên dưới, sau đó Áp dụng hoặc Bỏ qua.'}
      </p>
      {changedHubs.length === 0 && <p className="whatif-result-empty">
        {violations.length > 0
          ? 'Chưa có xe nào được chuyển. Các lệnh vi phạm chính sách đã được ghi bên dưới.'
          : 'Chưa có thay đổi: hãy dùng “Điều phối thử” để chuyển xe giữa các Hub trong thời gian mô phỏng.'}
      </p>}

      <table className="operator-table">
        <thead>
          <tr>
            <th>Chỉ số</th>
            <th>Before</th>
            <th>After</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th>Xe đang ở Hub</th>
            <td>{beforeVehicles}</td>
            <td>{afterVehicles}</td>
          </tr>
          <tr>
            <th>Số lượt vi phạm</th>
            <td>—</td>
            <td>{violations.length}</td>
          </tr>
        </tbody>
      </table>
      <p className="whatif-result-note">Tổng số xe toàn mạng không đổi khi chuyển xe giữa các Hub; xem biến động tại từng Hub:</p>
      {changedHubs.length > 0 && <div className="operator-table-wrap">
        <table className="operator-table">
          <thead><tr><th>Hub</th><th>Xe khả dụng trước</th><th>Xe khả dụng sau</th><th>Chỗ đỗ dùng trước</th><th>Chỗ đỗ dùng sau</th></tr></thead>
          <tbody>{changedHubs.map(({ hub, before, after }) => <tr key={hub.id}>
            <th>{hub.name}</th>
            <td>{before.availableVehicles}</td>
            <td>{after.availableVehicles}</td>
            <td>{before.occupiedParking}</td>
            <td>{after.occupiedParking}</td>
          </tr>)}</tbody>
        </table>
      </div>}

      <h3>Danh sách vi phạm chi tiết</h3>
      {violations.length > 0 ? (
        <ul>
          {violations.map(v => (
            <li key={v.id}>
              {v.message} · <strong>{v.fee.toLocaleString('vi-VN')} ₫</strong>
            </li>
          ))}
        </ul>
      ) : (
        <p>Không có vi phạm chính sách trong kịch bản này.</p>
      )}

      <div className="modal-actions">
        <button type="button" className="button button-light" onClick={discard}>
          Bỏ qua (Discard)
        </button>
        <button type="button" className="button button-light" onClick={exportResult}>
          Xuất JSON (Export)
        </button>
        <button type="button" className="button" onClick={apply} disabled={running} title={running ? 'Dừng mô phỏng trước khi áp dụng' : undefined}>
          Áp dụng (Apply)
        </button>
      </div>
    </section>
  );
}

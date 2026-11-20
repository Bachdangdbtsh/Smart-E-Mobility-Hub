import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Bike, Clock3, MapPin } from "lucide-react";
import ConfirmDialog from "../components/ConfirmDialog";
import { getHubSummary, isRentable } from "../services/hubService";
import { generatePasscode, generateRentalId } from "../services/rentalService";
import { useAppStore } from "../store/appStore";
import { useAuth } from "../store/authContext";

export default function BookingPage() {
  const { vehicleId } = useParams();
  const { state, executeRental } = useAppStore();
  const { session } = useAuth();
  const navigate = useNavigate();
  const vehicle = state.vehicles.find((item) => item.id === vehicleId);
  const pickup = state.hubs.find((hub) => hub.id === vehicle?.currentHubId);
  const choices = state.hubs.filter((hub) => hub.status === "ACTIVE");
  const [returnHubId, setReturnHubId] = useState(
    () =>
      choices.find(
        (hub) =>
          hub.id !== pickup?.id && getHubSummary(state, hub).freeParking > 0,
      )?.id ??
      pickup?.id ??
      "",
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const openRental = state.rentals.find(
    (item) =>
      item.userId === session?.userId &&
      ["RESERVED", "ACTIVE"].includes(item.status),
  );
  const returnHub = state.hubs.find((hub) => hub.id === returnHubId);
  const freeParking = returnHub
    ? getHubSummary(state, returnHub).freeParking
    : 0;

  const reserve = () => {
    if (!session || !vehicle) return;
    const result = executeRental({
      type: "RESERVE",
      userId: session.userId,
      vehicleId: vehicle.id,
      returnHubId,
      rentalId: generateRentalId(),
      passcode: generatePasscode(),
      now: Date.now(),
    });
    setConfirmOpen(false);
    if (result.error || !result.rental) {
      setError(result.error ?? "Không thể đặt xe. Vui lòng thử lại.");
      return;
    }
    navigate(`/rentals/${result.rental.id}`, { state: { justReserved: true } });
  };

  if (!vehicle || !pickup)
    return (
      <section className="card detail-empty">
        <h1>Không tìm thấy phương tiện</h1>
        <Link className="button" to="/hubs">
          Tìm Hub khác
        </Link>
      </section>
    );
  return (
    <div className="rental-page">
      <Link className="back-link" to={`/hubs/${pickup.id}`}>
        <ArrowLeft size={15} /> Quay lại {pickup.name}
      </Link>
      <div className="page-heading">
        <div>
          <span className="eyebrow">ĐẶT XE DÙNG CHUNG · DỮ LIỆU MÔ PHỎNG</span>
          <h1>Đặt giữ chỗ phương tiện</h1>
          <p>Chọn Hub trả dự kiến và xác nhận giữ xe trong 15 phút.</p>
        </div>
      </div>
      {!isRentable(vehicle) && (
        <div className="rental-warning" role="alert">
          Xe không còn khả dụng hoặc pin dưới 20%. Vui lòng chọn xe khác.
        </div>
      )}
      {freeParking === 0 && (
        <div className="rental-warning" role="alert">
          Hub trả xe đã hết chỗ đỗ. Vui lòng chọn Hub khác.
        </div>
      )}
      <div className="rental-layout">
        <div className="rental-main">
          <section className="rental-card vehicle-summary">
            <div className="rental-icon">
              <Bike size={23} />
            </div>
            <div>
              <span className="eyebrow">PHƯƠNG TIỆN ĐÃ CHỌN</span>
              <h2>
                {vehicle.type === "E_BIKE" ? "Xe đạp điện" : "Xe máy điện"} #
                {vehicle.code}
              </h2>
              <p>
                <MapPin size={14} /> Nhận tại {pickup.name}
              </p>
              <p>
                Pin hiện tại:
                <strong>{vehicle.batteryPercent}%</strong> · Trạng thái:
                <strong>
                  {vehicle.status === "AVAILABLE"
                    ? "Khả dụng"
                    : "Không khả dụng"}
                </strong>
              </p>
            </div>
          </section>
          <section className="rental-card">
            <div className="rental-step">
              <span>1</span> <h2>Thời gian nhận xe</h2>
            </div>
            <div className="option-selected">
              <strong>Lấy xe ngay</strong>
              <small>Giữ xe tối đa 15 phút kể từ khi xác nhận.</small>
            </div>
          </section>
          <section className="rental-card">
            <div className="rental-step">
              <span>2</span>
              <h2>Hub trả xe dự kiến</h2>
            </div>
            <label className="rental-label" htmlFor="return-hub">
              Chọn Hub còn chỗ đỗ
            </label>
            <select
              id="return-hub"
              value={returnHubId}
              onChange={(event) => {
                setReturnHubId(event.target.value);
                setError(null);
              }}
            >
              {choices.map((hub) => {
                const free = getHubSummary(state, hub).freeParking;
                return (
                  <option key={hub.id} value={hub.id} disabled={free < 1}>
                    {hub.name} · còn {free} chỗ
                  </option>
                );
              })}
            </select>
            <p className="rental-hint">
              Một chỗ ở Hub trả sẽ được giữ cho lượt thuê này.
            </p>
          </section>
          <section className="rental-card">
            <div className="rental-step">
              <span>3</span>
              <h2>Xác nhận đặt xe</h2>
            </div>
            <p className="rental-hint">
              Mã mở khóa gồm 5 chữ số sẽ hiển thị trong ứng dụng sau khi đặt
              thành công. Đây là thao tác mô phỏng, không gửi lệnh tới xe thật.
            </p>
            {openRental && (
              <div className="rental-warning">
                Bạn đã có một lượt thuê đang mở.{" "}
                <Link to={`/rentals/${openRental.id}`}>Xem lượt thuê</Link>
              </div>
            )}
            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}
            <button
              type="button"
              className="button full-width"
              disabled={!isRentable(vehicle) || !freeParking || !!openRental}
              onClick={() => setConfirmOpen(true)}
            >
              Xác nhận đặt xe
            </button>
          </section>
        </div>
        <aside className="rental-sidebar">
          <section className="rental-card">
            <h2>Tóm tắt lượt đặt xe</h2>
            <dl className="rental-summary">
              <div>
                <dt>Phương tiện</dt>
                <dd>{vehicle.code}</dd>
              </div>
              <div>
                <dt>Hub nhận</dt>
                <dd>{pickup.name}</dd>
              </div>
              <div>
                <dt>Hub trả dự kiến</dt>
                <dd>{returnHub?.name ?? "Chưa chọn"}</dd>
              </div>
              <div>
                <dt>Giữ chỗ</dt>
                <dd>15 phút</dd>
              </div>
              <div>
                <dt>Phí lượt đi</dt>
                <dd>Miễn phí (demo)</dd>
              </div>
            </dl>
          </section>
          <section className="rental-card subtle-card">
            <Clock3 size={19} />
            <h3>Quy định giữ xe</h3>
            <p>
              Nếu không nhận xe sau 15 phút, lượt đặt tự hết hạn và xe cùng chỗ
              giữ được giải phóng.
            </p>
          </section>
        </aside>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        title="Xác nhận đặt xe?"
        description={`Đặt xe ${vehicle.code} tại ${pickup.name}, trả ở ${returnHub?.name ?? "Hub đã chọn"}. Hệ thống sẽ giữ xe và chỗ trả trong 15 phút.`}
        confirmLabel="Xác nhận đặt xe"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={reserve}
      />
    </div>
  );
}

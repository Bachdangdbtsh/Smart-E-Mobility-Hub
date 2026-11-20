import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bike,
  Clock3,
  LockKeyhole,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import ConfirmDialog from "../components/ConfirmDialog";
import PasscodeInput from "../components/PasscodeInput";
import {
  MAX_PASSCODE_ATTEMPTS,
  remainingReservationMs,
} from "../services/rentalService";
import { useAppStore } from "../store/appStore";
import { useAuth } from "../store/authContext";
import type { RentalStatus } from "../types/models";

const statusLabel: Record<RentalStatus, string> = {
  RESERVED: "Đang giữ chỗ",
  ACTIVE: "Đang di chuyển",
  COMPLETED: "Đã hoàn thành",
  CANCELLED: "Đã hủy",
  EXPIRED: "Đã hết hạn",
};

export default function RentalDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { state, executeRental } = useAppStore();
  const { session } = useAuth();
  const rental = state.rentals.find(
    (item) => item.id === id && item.userId === session?.userId,
  );
  const vehicle = state.vehicles.find((item) => item.id === rental?.vehicleId);
  const pickup = state.hubs.find((item) => item.id === rental?.pickupHubId);
  const dropoff = state.hubs.find((item) => item.id === rental?.returnHubId);
  const [now, setNow] = useState(Date.now);
  const [bookingNotice, setBookingNotice] = useState(
    Boolean(
      (location.state as { justReserved?: boolean } | null)?.justReserved,
    ),
  );
  const [showPasscode, setShowPasscode] = useState(bookingNotice);
  const [unlockRequested, setUnlockRequested] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState(false);
  const [condition, setCondition] = useState<"NORMAL" | "ISSUE">("NORMAL");
  const [note, setNote] = useState("");
  const [batteryPercent, setBatteryPercent] = useState(
    vehicle?.batteryPercent ?? 0,
  );
  const [confirmAction, setConfirmAction] = useState<
    "CANCEL" | "RETURN" | null
  >(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      executeRental({ type: "EXPIRE", now: current });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [executeRental]);
  useEffect(() => {
    if ((location.state as { justReserved?: boolean } | null)?.justReserved)
      navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, location.state, navigate]);
  useEffect(() => {
    if (!showPasscode && bookingNotice) setBookingNotice(false);
  }, [showPasscode, bookingNotice]);
  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const remaining = rental ? remainingReservationMs(rental, now) : 0;
  const countdown = `${String(Math.floor(remaining / 60000)).padStart(2, "0")}:${String(Math.floor((remaining % 60000) / 1000)).padStart(2, "0")}`;

  const unlock = () => {
    if (!session || !rental) return;
    setProcessing(true);
    setFeedbackError(false);
    setFeedback("Đang gửi lệnh mở khóa...");
    timerRef.current = window.setTimeout(() => {
      const result = executeRental({
        type: "UNLOCK",
        userId: session.userId,
        rentalId: rental.id,
        vehicleId: rental.vehicleId,
        passcode,
        simulateFailure,
        now: Date.now(),
      });
      setFeedback(result.error ?? "Mở khóa thành công (mô phỏng).");
      setFeedbackError(Boolean(result.error));
      setProcessing(false);
      setPasscode("");
      timerRef.current = null;
    }, 700);
  };

  const confirm = () => {
    if (!session || !rental || !confirmAction) return;
    const result =
      confirmAction === "CANCEL"
        ? executeRental({
            type: "CANCEL",
            userId: session.userId,
            rentalId: rental.id,
            now: Date.now(),
          })
        : executeRental({
            type: "RETURN",
            userId: session.userId,
            rentalId: rental.id,
            returnHubId: rental.returnHubId,
            batteryPercent,
            condition,
            note,
            now: Date.now(),
          });
    setFeedback(
      result.error ??
        (confirmAction === "CANCEL"
          ? "Đã hủy lượt đặt xe."
          : "Trả xe hoàn tất (mô phỏng)."),
    );
    setFeedbackError(Boolean(result.error));
    setConfirmAction(null);
  };

  if (!rental || !vehicle || !pickup || !dropoff)
    return (
      <section className="card detail-empty">
        <h1>Không tìm thấy lượt thuê</h1>
        <p>Lượt thuê không tồn tại hoặc không thuộc tài khoản của bạn.</p>
        <Link className="button" to="/my-activity">
          Về hoạt động của tôi
        </Link>
      </section>
    );
  let pageTitle = "Chi tiết lượt thuê";
  if (rental.status === "RESERVED") pageTitle = "Mở khóa nhận phương tiện";
  if (rental.status === "ACTIVE")
    pageTitle = "Trả phương tiện & kết thúc chuyến đi";
  const returnCondition = condition === "NORMAL" ? "bình thường" : "có sự cố";
  const confirmDescription =
    confirmAction === "CANCEL"
      ? "Lượt đặt sẽ bị hủy; xe và chỗ giữ ở Hub trả sẽ được giải phóng."
      : `Trả xe ${vehicle.code} tại ${dropoff.name} với mức pin ${batteryPercent}% và tình trạng ${returnCondition}.`;

  return (
    <div className="rental-page">
      <Link className="back-link" to="/my-activity">
        <ArrowLeft size={15} /> Hoạt động của tôi
      </Link>
      <div className="page-heading">
        <div>
          <span className="eyebrow">LƯỢT THUÊ XE · DỮ LIỆU MÔ PHỎNG</span>
          <h1>{pageTitle}</h1>
          <p>Mã lượt thuê: {rental.id}</p>
        </div>
        <span className="rental-status">{statusLabel[rental.status]}</span>
      </div>
      {bookingNotice && rental.status === "RESERVED" && (
        <div className="rental-success" role="status">
          <ShieldCheck size={19} />
          <span>
            Đặt xe thành công — Mã mở khóa xe của bạn:{" "}
            <strong>{rental.pickupPasscode}</strong>
          </span>
        </div>
      )}
      {feedback && (
        <div
          className={feedbackError ? "rental-warning" : "rental-success"}
          role={feedbackError ? "alert" : "status"}
        >
          {feedback}
        </div>
      )}
      <div className="rental-layout">
        <div className="rental-main">
          {rental.status === "RESERVED" && (
            <section className="rental-card">
              <div className="rental-step">
                <Clock3 size={21} />
                <h2>Lượt đặt đang giữ chỗ</h2>
              </div>
              <div className="countdown-line">
                <span>Thời gian còn lại để nhận xe</span>
                <strong>{countdown}</strong>
              </div>
              <p className="rental-hint">
                Vui lòng đến {pickup.name} để nhận phương tiện trước khi hết
                hạn.
              </p>
              {remaining <= 5 * 60 * 1000 && (
                <p className="rental-warning">Lượt giữ xe còn dưới 5 phút.</p>
              )}
            </section>
          )}
          {rental.status === "RESERVED" && (
            <section className="rental-card">
              <div className="rental-step">
                <LockKeyhole size={21} />
                <h2>Mã mở khóa phương tiện</h2>
              </div>
              <p className="rental-hint">
                Mã chỉ dùng cho lượt thuê này. Được lưu trong trình duyệt để bạn
                xem lại sau khi tải trang.
              </p>
              <div className="passcode-reveal">
                <code>{showPasscode ? rental.pickupPasscode : "•••••"}</code>
                <button
                  type="button"
                  className="button button-outline button-small"
                  onClick={() => setShowPasscode((value) => !value)}
                >
                  {showPasscode ? "Ẩn mã" : "Hiện mã"}
                </button>
              </div>
              {!unlockRequested && (
                <button
                  type="button"
                  className="button full-width"
                  disabled={rental.unlockBlocked || remaining === 0}
                  onClick={() => setUnlockRequested(true)}
                >
                  Yêu cầu mở khóa phương tiện
                </button>
              )}
              {unlockRequested && (
                <div className="unlock-form">
                  <PasscodeInput
                    value={passcode}
                    onChange={setPasscode}
                    disabled={
                      rental.unlockBlocked || processing || remaining === 0
                    }
                  />
                  <p className="rental-hint">
                    Còn{" "}
                    {Math.max(
                      0,
                      MAX_PASSCODE_ATTEMPTS - rental.failedPasscodeAttempts,
                    )}{" "}
                    lượt thử. Mã gồm đúng 5 chữ số và giữ được số 0 ở đầu.
                  </p>
                  <label className="check-row">
                    <input
                      type="checkbox"
                      checked={simulateFailure}
                      onChange={(event) =>
                        setSimulateFailure(event.target.checked)
                      }
                      disabled={processing}
                    />{" "}
                    Mô phỏng lỗi mở khóa
                  </label>
                  <button
                    type="button"
                    className="button full-width"
                    disabled={
                      passcode.length !== 5 ||
                      rental.unlockBlocked ||
                      processing ||
                      remaining === 0
                    }
                    onClick={unlock}
                  >
                    {processing ? "Đang gửi lệnh..." : "Mở khóa xe"}
                  </button>
                </div>
              )}
              {rental.unlockBlocked && (
                <div className="rental-warning" role="alert">
                  Đã khóa chức năng mở xe. Vui lòng liên hệ Operator tại Hub.
                  Hotline demo: 1900 8899.
                </div>
              )}
            </section>
          )}
          {rental.status === "RESERVED" && (
            <button
              type="button"
              className="button button-outline"
              onClick={() => setConfirmAction("CANCEL")}
            >
              Hủy nhận xe và giải phóng chỗ giữ
            </button>
          )}
          {rental.status === "ACTIVE" && (
            <section className="rental-card">
              <div className="rental-step">
                <span>1</span>
                <h2>Hub trả xe đã chọn</h2>
              </div>
              <strong>{dropoff.name}</strong>
              <p className="rental-hint">
                Chỗ đỗ tại Hub này đang được giữ cho lượt thuê của bạn.
              </p>
            </section>
          )}
          {rental.status === "ACTIVE" && (
            <section className="rental-card">
              <div className="rental-step">
                <span>2</span>
                <h2>Ghi nhận tình trạng xe khi trả</h2>
              </div>
              <div className="condition-options">
                <label>
                  <input
                    type="radio"
                    name="condition"
                    checked={condition === "NORMAL"}
                    onChange={() => setCondition("NORMAL")}
                  />{" "}
                  Xe hoạt động bình thường, không hư hại
                </label>
                <label>
                  <input
                    type="radio"
                    name="condition"
                    checked={condition === "ISSUE"}
                    onChange={() => setCondition("ISSUE")}
                  />{" "}
                  Xe gặp sự cố hoặc hư hỏng cần bảo trì
                </label>
              </div>
              <label className="rental-label" htmlFor="return-note">
                Ghi chú tình trạng (tùy chọn)
              </label>
              <textarea
                id="return-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Mô tả tình trạng xe..."
              />
              <label className="rental-label" htmlFor="return-battery">
                Mức pin khi trả (0–{rental.batteryAtPickup}%)
              </label>
              <input
                id="return-battery"
                type="number"
                min="0"
                max={rental.batteryAtPickup}
                value={batteryPercent}
                onChange={(event) =>
                  setBatteryPercent(Number(event.target.value))
                }
              />
              <button
                type="button"
                className="button full-width"
                onClick={() => setConfirmAction("RETURN")}
              >
                Xác nhận trả xe & khóa xe ngay
              </button>
            </section>
          )}
          {["COMPLETED", "CANCELLED", "EXPIRED"].includes(rental.status) && (
            <section className="rental-card">
              <h2>{statusLabel[rental.status]}</h2>
              <p className="rental-hint">
                Mã mở khóa không còn hiệu lực. Bạn có thể xem lượt thuê này
                trong lịch sử.
              </p>
              {rental.status === "COMPLETED" && (
                <p>
                  Pin lúc trả: {rental.batteryAtReturn}% · Tình trạng:{" "}
                  {rental.conditionNote}
                </p>
              )}
              <Link className="button button-outline" to="/hubs">
                Tìm Hub khác
              </Link>
            </section>
          )}
        </div>
        <aside className="rental-sidebar">
          <section className="rental-card">
            <h2>Thông số chuyến đi</h2>
            <div className="vehicle-summary-inline">
              <Bike size={20} />
              <strong>{vehicle.code}</strong>
            </div>
            <dl className="rental-summary">
              <div>
                <dt>Hub nhận</dt>
                <dd>{pickup.name}</dd>
              </div>
              <div>
                <dt>Hub trả</dt>
                <dd>{dropoff.name}</dd>
              </div>
              <div>
                <dt>Pin lúc nhận</dt>
                <dd>{rental.batteryAtPickup ?? vehicle.batteryPercent}%</dd>
              </div>
              <div>
                <dt>Trạng thái</dt>
                <dd>{statusLabel[rental.status]}</dd>
              </div>
              <div>
                <dt>Đặt lúc</dt>
                <dd>{new Date(rental.reservedAt).toLocaleString("vi-VN")}</dd>
              </div>
            </dl>
          </section>
          <section className="rental-card subtle-card">
            <MapPin size={18} />
            <h3>Hỗ trợ tại Hub</h3>
            <p>
              Mọi thao tác nhận, trả và mở khóa trên trang này chỉ là mô phỏng.
              Hotline demo: 1900 8899.
            </p>
          </section>
        </aside>
      </div>
      <ConfirmDialog
        open={confirmAction !== null}
        title={confirmAction === "CANCEL" ? "Hủy nhận xe?" : "Xác nhận trả xe?"}
        description={confirmDescription}
        confirmLabel={
          confirmAction === "CANCEL" ? "Hủy lượt đặt" : "Xác nhận trả xe"
        }
        onCancel={() => setConfirmAction(null)}
        onConfirm={confirm}
      />
    </div>
  );
}

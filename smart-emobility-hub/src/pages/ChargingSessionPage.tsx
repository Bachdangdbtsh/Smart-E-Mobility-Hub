import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, BatteryCharging } from "lucide-react";
import ConfirmDialog from "../components/ConfirmDialog";
import { getChargingProgress } from "../services/chargingService";
import type { ChargingStatus } from "../types/models";
import { useAppStore } from "../store/appStore";
import { useAuth } from "../store/authContext";

const statusLabel: Record<ChargingStatus, string> = {
  SCHEDULED: "Đã đặt lịch",
  RESERVED: "Đã giữ cổng",
  CHARGING: "Đang sạc",
  COMPLETED: "Đã hoàn thành",
  CANCELLED: "Đã hủy",
};
type Action = "START" | "CANCEL" | "FINISH" | "COMPLETE";
const actionLabel: Record<Action, string> = {
  START: "Bắt đầu sạc (mô phỏng)",
  CANCEL: "Hủy phiên sạc",
  FINISH: "Kết thúc sạc sớm",
  COMPLETE: "Mô phỏng sạc hoàn tất",
};

export default function ChargingSessionPage() {
  const { id } = useParams();
  const { state, executeCharging } = useAppStore();
  const { session: auth } = useAuth();
  const [now, setNow] = useState(Date.now);
  const [action, setAction] = useState<Action | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const charging = state.chargingSessions.find(
    (item) => item.id === id && item.userId === auth?.userId,
  );
  useEffect(() => {
    if (charging?.status !== "CHARGING") return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [charging?.status]);
  if (!charging)
    return (
      <section className="card detail-empty">
        <h1>Không tìm thấy phiên sạc</h1>
        <p>Phiên này không tồn tại hoặc không thuộc tài khoản của bạn.</p>
        <Link to="/my-activity" className="button">
          Về hoạt động của tôi
        </Link>
      </section>
    );
  const hub = state.hubs.find((item) => item.id === charging.hubId);
  const port = state.chargingPorts.find((item) => item.id === charging.portId);
  const battery = getChargingProgress(charging, now);
  const act = async () => {
    if (!action || !auth) return;
    const result = await executeCharging({
      type: action,
      userId: auth.userId,
      sessionId: charging.id,
      now: Date.now(),
    });
    setAction(null);
    if (result.error) {
      setError(result.error);
      setMessage(null);
      return;
    }
    setError(null);
    setMessage(`${actionLabel[action]} thành công.`);
  };
  return (
    <div className="charging-page">
      <Link to="/my-activity" className="back-link">
        <ArrowLeft size={15} /> Hoạt động của tôi
      </Link>
      <div className="page-heading">
        <div>
          <span className="eyebrow">PHIÊN SẠC · DỮ LIỆU MÔ PHỎNG</span>
          <h1>Chi tiết phiên sạc</h1>
          <p>
            {charging.vehicleLabel} tại {hub?.name ?? charging.hubId}
          </p>
        </div>
        <BatteryCharging size={34} />
      </div>
      <section className="card charging-session">
        <span className="hub-status">{statusLabel[charging.status]}</span>
        <h2>{port?.code ?? charging.portId}</h2>
        <p>
          {port?.type === "FAST" ? "Cổng sạc nhanh" : "Cổng sạc tiêu chuẩn"}
        </p>
        <div className="charging-percent">
          <strong>{battery}%</strong>
          <span>Mục tiêu {charging.targetBatteryPercent}%</span>
        </div>
        <div
          className="progress-track charging-progress"
          role="progressbar"
          aria-label="Tiến trình sạc"
          aria-valuenow={battery}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <span style={{ width: `${battery}%` }} />
        </div>
        <p>
          Tạo phiên: {new Date(charging.createdAt).toLocaleString("vi-VN")}
          {charging.scheduledAt && (
            <>
              {" "}
              · Khung giờ:{" "}
              {new Date(charging.scheduledAt).toLocaleString("vi-VN")} –{" "}
              {new Date(
                charging.scheduledEndAt ??
                  Date.parse(charging.scheduledAt) + 60 * 60 * 1000,
              ).toLocaleTimeString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </>
          )}
          {charging.startedAt && (
            <>
              {" "}
              · Bắt đầu: {new Date(charging.startedAt).toLocaleString("vi-VN")}
            </>
          )}
        </p>
        {charging.failureReason && (
          <p role="alert" className="form-error">
            {charging.failureReason}
          </p>
        )}
        {message && (
          <p role="status" className="notice">
            {message}
          </p>
        )}
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <div className="charging-actions">
          {charging.status === "SCHEDULED" && (
            <button
              type="button"
              className="button button-outline"
              onClick={() => setAction("CANCEL")}
            >
              {actionLabel.CANCEL}
            </button>
          )}
          {charging.status === "RESERVED" && (
            <>
              <button
                type="button"
                className="button"
                onClick={() => setAction("START")}
              >
                {actionLabel.START}
              </button>
              <button
                type="button"
                className="button button-outline"
                onClick={() => setAction("CANCEL")}
              >
                {actionLabel.CANCEL}
              </button>
            </>
          )}
          {charging.status === "CHARGING" && (
            <>
              <button
                type="button"
                className="button"
                onClick={() => setAction("COMPLETE")}
              >
                {actionLabel.COMPLETE}
              </button>
              <button
                type="button"
                className="button button-outline"
                onClick={() => setAction("FINISH")}
              >
                {actionLabel.FINISH}
              </button>
            </>
          )}
          {!["SCHEDULED", "RESERVED", "CHARGING"].includes(charging.status) && (
            <Link to="/charging" className="button">
              Đăng ký phiên mới
            </Link>
          )}
        </div>
      </section>
      <p className="charging-disclaimer">
        Mô phỏng thao tác sạc — không kết nối/truyền lệnh tới trụ sạc thật.
      </p>
      <ConfirmDialog
        open={action !== null}
        title={`${action ? actionLabel[action] : ""}?`}
        description={`Phiên sạc tại ${hub?.name ?? charging.hubId} sẽ được cập nhật ngay trong trình duyệt.`}
        confirmLabel={action ? actionLabel[action] : ""}
        onCancel={() => setAction(null)}
        onConfirm={act}
      />
    </div>
  );
}

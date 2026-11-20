import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  BatteryCharging,
  CalendarClock,
  MapPin,
} from "lucide-react";
import ConfirmDialog from "../components/ConfirmDialog";
import {
  CHARGING_SLOT_MS,
  DEMO_VEHICLE_LABEL,
  getChargingSlots,
  getDemoBattery,
} from "../services/chargingService";
import { useAppStore } from "../store/appStore";
import { useAuth } from "../store/authContext";

function localDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function ChargingPage() {
  const { state, executeCharging } = useAppStore();
  const { session } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [hubId, setHubId] = useState(() => {
    const requested = searchParams.get("hub");
    return (
      state.hubs.find((hub) => hub.id === requested && hub.status === "ACTIVE")
        ?.id ??
      state.hubs.find((hub) => hub.status === "ACTIVE")?.id ??
      ""
    );
  });
  const [portId, setPortId] = useState(() => searchParams.get("port") ?? "");
  const [target, setTarget] = useState<80 | 100>(() =>
    session && getDemoBattery(state, session.userId) >= 80 ? 100 : 80,
  );
  const [scheduleMode, setScheduleMode] = useState<"NOW" | "SCHEDULE">("NOW");
  const [date, setDate] = useState(() => localDate(new Date()));
  const [scheduledAt, setScheduledAt] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hub = state.hubs.find((item) => item.id === hubId);
  const ports = state.chargingPorts.filter((port) => port.hubId === hubId);
  const selectedPort = ports.find((port) => port.id === portId);
  const battery = session ? getDemoBattery(state, session.userId) : 35;
  const openSession = state.chargingSessions.find(
    (item) =>
      item.userId === session?.userId &&
      ["SCHEDULED", "RESERVED", "CHARGING"].includes(item.status),
  );
  const now = Date.now();
  const slots =
    scheduleMode === "SCHEDULE" && selectedPort
      ? getChargingSlots(state, selectedPort.id, date, now)
      : [];
  const selectedSlot = slots.find(
    (slot) =>
      new Date(slot.start).toISOString() === scheduledAt && slot.available,
  );
  const currentSlotAvailable = selectedPort
    ? selectedPort.status === "AVAILABLE" &&
      !state.chargingSessions.some(
        (item) =>
          item.portId === selectedPort.id && item.status === "SCHEDULED",
      )
    : false;
  const canSubmit =
    !pending &&
    !openSession &&
    battery < target &&
    (scheduleMode === "SCHEDULE" ? !!selectedSlot : currentSlotAvailable);
  const submitLabel =
    scheduleMode === "SCHEDULE" ? "Đặt lịch sạc" : "Đăng ký sạc";
  const portLabel = (port: (typeof ports)[number]) => {
    if (port.status === "OUT_OF_SERVICE") return "Ngừng hoạt động";
    return port.status === "AVAILABLE" ? "Có thể chọn" : "Đang bận";
  };

  const reserve = async () => {
    setConfirmOpen(false);
    if (!session || pending) return;
    setPending(true);
    try {
      const result = await executeCharging({
        type: "RESERVE",
        userId: session.userId,
        hubId,
        portId,
        targetBatteryPercent: target,
        sessionId: `charging-${crypto.randomUUID()}`,
        scheduledAt: scheduleMode === "SCHEDULE" ? scheduledAt : undefined,
        now: Date.now(),
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      navigate(`/charging/${result.session?.id}`);
    } catch {
      setError("Không thể xác nhận lịch sạc lúc này. Vui lòng thử lại.");
    } finally {
      setPending(false);
    }
  };
  const slotLabel = selectedSlot
    ? `${new Date(selectedSlot.start).toLocaleString("vi-VN")} – ${new Date(selectedSlot.end).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`
    : "Chưa chọn khung giờ";
  const confirmationDescription =
    scheduleMode === "SCHEDULE"
      ? `${slotLabel}, cổng ${selectedPort?.code ?? ""} tại ${hub?.name ?? ""} cho ${DEMO_VEHICLE_LABEL}.`
      : `Giữ cổng ${selectedPort?.code ?? ""} tại ${hub?.name ?? ""} cho ${DEMO_VEHICLE_LABEL}.`;

  return (
    <div className="charging-page">
      <Link to="/hubs" className="back-link">
        <ArrowLeft size={15} /> Quay lại bản đồ Hub
      </Link>
      <div className="page-heading">
        <div>
          <span className="eyebrow">SẠC XE · DỮ LIỆU MÔ PHỎNG</span>
          <h1>Đăng ký sạc</h1>
          <p>Chọn Hub, cổng và khung giờ phù hợp cho xe cá nhân demo.</p>
        </div>
        <CalendarClock size={34} />
      </div>
      <div className="charging-layout">
        <section className="card charging-form">
          <h2>{DEMO_VEHICLE_LABEL}</h2>
          <p>
            Pin hiện tại: <strong>{battery}%</strong>. Đăng ký sạc không giữ chỗ
            đỗ tại Hub.
          </p>
          {openSession && (
            <p className="notice">
              Bạn đã có lịch/phiên sạc đang mở.{" "}
              <Link to={`/charging/${openSession.id}`}>Xem lịch hiện tại</Link>
            </p>
          )}
          <label htmlFor="charging-hub">Hub sạc</label>
          <select
            id="charging-hub"
            value={hubId}
            onChange={(event) => {
              setHubId(event.target.value);
              setPortId("");
              setScheduledAt("");
              setError(null);
            }}
          >
            {state.hubs
              .filter((item) => item.status === "ACTIVE")
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
          </select>
          <fieldset className="schedule-options">
            <legend>Thời điểm sạc</legend>
            <label>
              <input
                type="radio"
                name="schedule-mode"
                checked={scheduleMode === "NOW"}
                onChange={() => {
                  setScheduleMode("NOW");
                  setScheduledAt("");
                  setError(null);
                }}
              />{" "}
              Sạc ngay khi bắt đầu
            </label>
            <label>
              <input
                type="radio"
                name="schedule-mode"
                checked={scheduleMode === "SCHEDULE"}
                onChange={() => {
                  setScheduleMode("SCHEDULE");
                  setError(null);
                }}
              />{" "}
              Đặt lịch theo khung giờ
            </label>
          </fieldset>
          {scheduleMode === "SCHEDULE" && (
            <>
              <label htmlFor="charging-date">Ngày sạc</label>
              <input
                id="charging-date"
                type="date"
                value={date}
                min={localDate(new Date(now))}
                max={localDate(new Date(now + 6 * 24 * CHARGING_SLOT_MS))}
                onChange={(event) => {
                  setDate(event.target.value);
                  setScheduledAt("");
                  setError(null);
                }}
              />
            </>
          )}
          <label htmlFor="charging-port">Cổng sạc</label>
          <select
            id="charging-port"
            value={portId}
            onChange={(event) => {
              setPortId(event.target.value);
              setScheduledAt("");
              setError(null);
            }}
          >
            <option value="">Chọn cổng sạc</option>
            {ports.map((port) => (
              <option
                key={port.id}
                value={port.id}
                disabled={
                  port.status === "OUT_OF_SERVICE" ||
                  (scheduleMode === "NOW" &&
                    (port.status !== "AVAILABLE" ||
                      state.chargingSessions.some(
                        (item) =>
                          item.portId === port.id &&
                          item.status === "SCHEDULED",
                      )))
                }
              >
                {port.code} ·{" "}
                {port.type === "FAST" ? "Sạc nhanh" : "Sạc tiêu chuẩn"} ·{" "}
                {portLabel(port)}
              </option>
            ))}
          </select>
          {scheduleMode === "SCHEDULE" && (
            <>
              <label htmlFor="charging-slot">
                Khung giờ sạc (60 phút, 07:00–22:00)
              </label>
              <select
                id="charging-slot"
                value={scheduledAt}
                onChange={(event) => {
                  setScheduledAt(event.target.value);
                  setError(null);
                }}
                disabled={!selectedPort}
              >
                <option value="">Chọn khung giờ còn trống</option>
                {slots.map((slot) => (
                  <option
                    key={slot.start}
                    value={new Date(slot.start).toISOString()}
                    disabled={!slot.available}
                  >
                    {new Date(slot.start).toLocaleTimeString("vi-VN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    –{" "}
                    {new Date(slot.end).toLocaleTimeString("vi-VN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    · {slot.available ? "Còn trống" : "Không khả dụng"}
                  </option>
                ))}
              </select>
              <small>
                Có thể đặt trước trong 7 ngày. Các lịch không trùng giờ vẫn dùng
                được cùng một cổng.
              </small>
            </>
          )}
          <label htmlFor="charging-target">Mức pin mục tiêu</label>
          <select
            id="charging-target"
            value={target}
            onChange={(event) =>
              setTarget(Number(event.target.value) as 80 | 100)
            }
          >
            <option value={80} disabled={battery >= 80}>
              80%
            </option>
            <option value={100} disabled={battery >= 100}>
              100%
            </option>
          </select>
          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}
          <button
            type="button"
            className="button"
            disabled={!canSubmit}
            onClick={() => setConfirmOpen(true)}
          >
            {pending ? "Đang xác nhận..." : submitLabel}
          </button>
        </section>
        <aside className="card charging-summary">
          <h2>Thông tin phiên sạc</h2>
          <p>
            <MapPin size={16} /> {hub?.name ?? "Chưa chọn Hub"}
          </p>
          <p>
            <BatteryCharging size={16} />{" "}
            {selectedPort?.code ?? "Chưa chọn cổng"}
          </p>
          <p>
            Thời gian: {scheduleMode === "SCHEDULE" ? slotLabel : "Sạc ngay"}
          </p>
          <p>
            Pin dự kiến: {battery}% → {target}%
          </p>
          <small>
            Mô phỏng thao tác sạc — không kết nối/truyền lệnh tới trụ sạc thật.
          </small>
        </aside>
      </div>
      <ConfirmDialog
        open={confirmOpen}
        title={
          scheduleMode === "SCHEDULE"
            ? "Xác nhận đặt lịch sạc?"
            : "Xác nhận đăng ký sạc?"
        }
        description={confirmationDescription}
        confirmLabel={
          scheduleMode === "SCHEDULE" ? "Đặt lịch sạc" : "Đăng ký sạc"
        }
        onCancel={() => setConfirmOpen(false)}
        onConfirm={reserve}
      />
    </div>
  );
}

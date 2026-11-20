import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BatteryCharging,
  Bike,
  CircleParking,
  MapPin,
} from "lucide-react";
import { getHubSummary, isRentable } from "../services/hubService";
import { getHubAlert } from "../services/alertService";
import GoogleMapsLink from "../components/GoogleMapsLink";
import { useAppStore } from "../store/appStore";
import { useAuth } from "../store/authContext";
import type { Vehicle } from "../types/models";

const statusLabel: Record<Vehicle["status"], string> = {
  AVAILABLE: "Khả dụng",
  RESERVED: "Đã giữ",
  IN_USE: "Đang sử dụng",
  CHARGING: "Đang sạc",
  MAINTENANCE: "Bảo trì",
};
const portStatusLabel = {
  AVAILABLE: "Còn trống",
  OUT_OF_SERVICE: "Ngừng hoạt động",
  RESERVED: "Đã giữ",
  CHARGING: "Đang sạc",
} as const;
function batteryColor(percent: number) {
  if (percent < 20) {
    return "#d94747";
  }
  if (percent < 60) {
    return "#e69b27";
  }
  return "#172033";
}
function vehicleMessage(vehicle: Vehicle) {
  if (isRentable(vehicle)) {
    return "Sẵn sàng phục vụ";
  }
  if (vehicle.batteryPercent < 20) {
    return "Pin dưới 20%, chưa thể đặt";
  }
  return statusLabel[vehicle.status];
}

export default function HubDetailPage() {
  const { id } = useParams();
  const { state } = useAppStore();
  const { session } = useAuth();
  const [tab, setTab] = useState<"VEHICLES" | "PARKING" | "PORTS">("VEHICLES");
  const hub = state.hubs.find((item) => item.id === id);
  if (!hub)
    return (
      <section className="card detail-empty">
        <h1>Không tìm thấy Hub</h1>
        <p>Hub này không có trong dữ liệu minh họa.</p>
        <Link to="/hubs" className="button">
          Về bản đồ Hub
        </Link>
      </section>
    );
  const summary = getHubSummary(state, hub);
  const alert = getHubAlert(state, hub);
  const chargingPath = (portId: string) =>
    `/charging?hub=${encodeURIComponent(hub.id)}&port=${encodeURIComponent(portId)}`;
  return (
    <div className="detail-page">
      <Link to="/hubs" className="back-link">
        <ArrowLeft size={15} /> Quay lại bản đồ Hub
      </Link>
      <header className="detail-header">
        <div>
          <span className="eyebrow">CHI TIẾT HUB · DỮ LIỆU MÔ PHỎNG</span>
          <h1>
            {hub.name}{" "}
            <span className="hub-status">
              {hub.status === "ACTIVE" ? "Đang hoạt động" : "Tạm dừng"}
            </span>
          </h1>
          {alert.isOverloaded && (
            <span className="overload-badge">Nguy cơ quá tải · {alert.reasons.join(" · ")}</span>
          )}
          <p>
            <MapPin size={15} /> {hub.description}
          </p>
        </div>
        <div className="detail-actions">
          <Link to={`/routes?to=${hub.id}`} className="button button-outline">
            Xem lộ trình nội bộ
          </Link>
          <GoogleMapsLink hub={hub} />
        </div>
      </header>
      <div className="detail-stats">
        <div>
          <Bike size={20} />
          <span>XE KHẢ DỤNG</span>
          <strong>
            {summary.availableVehicles}/{summary.vehicles.length}
          </strong>
        </div>
        <div>
          <CircleParking size={20} />
          <span>CHỖ ĐỖ TRỐNG</span>
          <strong>
            {summary.freeParking}/{hub.totalParkingSlots}
          </strong>
        </div>
        <div>
          <BatteryCharging size={20} />
          <span>CỔNG SẠC TRỐNG</span>
          <strong>
            {summary.freePorts}/{summary.ports.length}
          </strong>
        </div>
      </div>
      <div className="detail-tabs" role="tablist" aria-label="Chi tiết Hub">
        <button
          role="tab"
          aria-selected={tab === "VEHICLES"}
          onClick={() => setTab("VEHICLES")}
        >
          Phương tiện <small>{summary.vehicles.length}</small>
        </button>
        <button
          role="tab"
          aria-selected={tab === "PARKING"}
          onClick={() => setTab("PARKING")}
        >
          Chỗ đỗ <small>{summary.freeParking} trống</small>
        </button>
        <button
          role="tab"
          aria-selected={tab === "PORTS"}
          onClick={() => setTab("PORTS")}
        >
          Cổng sạc <small>{summary.freePorts} trống</small>
        </button>
      </div>
      {tab === "VEHICLES" && (
        <section className="detail-content" role="tabpanel">
          <h2>Danh sách phương tiện</h2>
          <div className="vehicle-grid">
            {summary.vehicles.map((vehicle) => (
              <article key={vehicle.id} className="vehicle-tile">
                <div className="tile-title">
                  <Bike size={20} />
                  <div>
                    <h3>
                      {vehicle.type === "E_BIKE"
                        ? "Xe đạp điện"
                        : "Xe máy điện"}{" "}
                      #{vehicle.code}
                    </h3>
                    <small>{statusLabel[vehicle.status]}</small>
                  </div>
                </div>
                <div className="battery-line">
                  <span>Pin hiện tại</span>
                  <strong>{vehicle.batteryPercent}%</strong>
                </div>
                <div className="progress-track">
                  <span
                    style={{
                      width: `${vehicle.batteryPercent}%`,
                      background: batteryColor(vehicle.batteryPercent),
                    }}
                  />
                </div>
                <p>{vehicleMessage(vehicle)}</p>
                {isRentable(vehicle) ? (
                  <Link
                    className="button button-small full-width"
                    to={`/rentals/new/${vehicle.id}`}
                  >
                    Đặt phương tiện này
                  </Link>
                ) : (
                  <button className="button button-small full-width" disabled>
                    Chưa thể đặt
                  </button>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
      {tab === "PARKING" && (
        <section className="detail-content" role="tabpanel">
          <h2>Tình trạng chỗ đỗ</h2>
          <p>
            Thống kê chỗ đỗ tại {hub.name}, cập nhật khi đặt, nhận, trả hoặc hủy
            xe.
          </p>
          <div className="parking-grid">
            <div>
              <span>Tổng sức chứa</span>
              <strong>{hub.totalParkingSlots}</strong>
            </div>
            <div>
              <span>Đang sử dụng</span>
              <strong>{summary.occupiedParking}</strong>
            </div>
            <div>
              <span>Đã giữ</span>
              <strong>{summary.reservedParking}</strong>
            </div>
            <div>
              <span>Còn trống</span>
              <strong>{summary.freeParking}</strong>
            </div>
          </div>
          <div className="progress-track">
            <span style={{ width: `${Math.min(summary.loadPercent, 100)}%` }} />
          </div>
          {summary.loadPercent >= 90 && (
            <p className="overload-badge">
              Hub có nguy cơ quá tải ({summary.loadPercent}%)
            </p>
          )}
        </section>
      )}
      {tab === "PORTS" && (
        <section className="detail-content" role="tabpanel">
          <h2>Cổng sạc tại Hub</h2>
          <div className="ports-list">
            {summary.ports.map((port) => (
              <div key={port.id} className="port-row">
                <div>
                  <BatteryCharging size={19} />
                  <span>
                    <strong>{port.code}</strong>
                    <small>
                      {port.type === "FAST" ? "Sạc nhanh" : "Sạc tiêu chuẩn"}
                    </small>
                  </span>
                </div>
                <span className="hub-status">
                  {portStatusLabel[port.status]}
                </span>
                {port.status === "AVAILABLE" ? (
                  <Link
                    className="button button-small"
                    to={
                      session
                        ? chargingPath(port.id)
                        : `/login?returnTo=${encodeURIComponent(chargingPath(port.id))}`
                    }
                  >
                    Đăng ký sạc
                  </Link>
                ) : (
                  <button className="button button-small" disabled>
                    Không khả dụng
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

import { Link } from "react-router-dom";
import { BatteryCharging, Bike, Clock3, History } from "lucide-react";
import { useAppStore } from "../store/appStore";
import { useAuth } from "../store/authContext";
import type { RentalStatus } from "../types/models";
import type { ChargingStatus } from "../types/models";

const statusLabel: Record<RentalStatus, string> = {
  RESERVED: "Đang giữ chỗ",
  ACTIVE: "Đang di chuyển",
  COMPLETED: "Đã hoàn thành",
  CANCELLED: "Đã hủy",
  EXPIRED: "Đã hết hạn",
};
const chargingStatusLabel: Record<ChargingStatus, string> = {
  SCHEDULED: "Đã đặt lịch",
  RESERVED: "Đã giữ cổng",
  CHARGING: "Đang sạc",
  COMPLETED: "Đã hoàn thành",
  CANCELLED: "Đã hủy",
};

export default function MyActivityPage() {
  const { state } = useAppStore();
  const { session } = useAuth();
  const rentals = state.rentals
    .filter((item) => item.userId === session?.userId)
    .sort((a, b) => Date.parse(b.reservedAt) - Date.parse(a.reservedAt));
  const charging = state.chargingSessions
    .filter((item) => item.userId === session?.userId)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const active = rentals.filter((item) =>
    ["RESERVED", "ACTIVE"].includes(item.status),
  );
  const history = rentals.filter(
    (item) => !["RESERVED", "ACTIVE"].includes(item.status),
  );
  const vehicleName = (vehicleId: string) =>
    state.vehicles.find((item) => item.id === vehicleId)?.code ?? vehicleId;
  const hubName = (hubId: string) =>
    state.hubs.find((item) => item.id === hubId)?.name ?? hubId;
  return (
    <div className="activity-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">CÁ NHÂN · DỮ LIỆU MÔ PHỎNG</span>
          <h1>Hoạt động của tôi</h1>
          <p>
            Theo dõi lượt thuê xe và phiên sạc thuộc tài khoản đang đăng nhập.
          </p>
        </div>
        <Link className="button button-outline" to="/hubs">
          Tìm Hub
        </Link>
      </div>
      {session?.role === "STUDENT" && (
        <>
          <section className="activity-section">
            <div className="activity-title">
              <Clock3 size={19} />
              <h2> <b>Lượt thuê đang mở</b></h2>
              <span>{active.length}</span>
            </div>
            {active.length === 0 ? (
              <div className="activity-empty">
                Chưa có lượt thuê đang mở.{" "}
                <Link to="/hubs">Tìm xe tại Hub</Link>
              </div>
            ) : (
              active.map((item) => (
                <article key={item.id} className="activity-card">
                  <div>
                    <span
                      className={
                        item.status === "COMPLETED"
                          ? "rental-status rental-status-completed"
                          : "rental-status"
                      }
                    >
                      {statusLabel[item.status]}
                    </span>
                    <h3>Phương tiện #{vehicleName(item.vehicleId)}</h3>
                    <p>
                      {hubName(item.pickupHubId)} → {hubName(item.returnHubId)}
                    </p>
                    <small>
                      Đặt lúc{" "}
                      {new Date(item.reservedAt).toLocaleString("vi-VN")}
                    </small>
                  </div>
                  <Link
                    className="button button-small"
                    to={`/rentals/${item.id}`}
                  >
                    {item.status === "RESERVED" ? "Nhận xe" : "Trả xe"}
                  </Link>
                </article>
              ))
            )}
          </section>
          <section className="activity-section">
            <div className="activity-title">
              <History size={19} />
              <h2><b>Lịch sử lượt thuê</b></h2>
              <span>{history.length}</span>
            </div>
            {history.length === 0 ? (
              <div className="activity-empty">
                Chưa có lượt thuê hoàn thành, hủy hoặc hết hạn.
              </div>
            ) : (
              history.map((item) => (
                <article key={item.id} className="activity-card">
                  <div>
                    <span
                      className={
                        item.status === "COMPLETED"
                          ? "rental-status rental-status-completed"
                          : "rental-status"
                      }
                    >
                      {statusLabel[item.status]}
                    </span>
                    <h3>Phương tiện #{vehicleName(item.vehicleId)}</h3>
                    <p>
                      {hubName(item.pickupHubId)} → {hubName(item.returnHubId)}
                    </p>
                    <small>
                      Đặt lúc{" "}
                      {new Date(item.reservedAt).toLocaleString("vi-VN")}
                    </small>
                  </div>
                  <Link
                    className="button button-outline button-small"
                    to={`/rentals/${item.id}`}
                  >
                    Xem chi tiết
                  </Link>
                </article>
              ))
            )}
          </section>
        </>
      )}
      <section className="activity-section">
        <div className="activity-title">
          <BatteryCharging size={19} />
          <h2><b>Lịch và phiên sạc của tôi</b></h2>
          <span>{charging.length}</span>
        </div>
        {charging.length === 0 ? (
          <div className="activity-empty">
            Chưa có lịch sạc. <Link to="/charging">Đặt lịch sạc</Link>
          </div>
        ) : (
          charging.map((item) => (
            <article key={item.id} className="activity-card">
              <div>
                <h3>{item.vehicleLabel}</h3>
                <p>
                  {hubName(item.hubId)} · {chargingStatusLabel[item.status]} ·
                  Pin {item.batteryPercent}%
                </p>
                {item.scheduledAt && (
                  <small>
                    Lịch bắt đầu:{" "}
                    {new Date(item.scheduledAt).toLocaleString("vi-VN")}
                  </small>
                )}
              </div>
              <Link
                className="button button-outline button-small"
                to={`/charging/${item.id}`}
              >
                Xem lịch
              </Link>
            </article>
          ))
        )}
      </section>
      <div className="activity-footnote">
        <Bike size={16} /> Chỉ hiển thị dữ liệu mô phỏng của tài khoản này trong
        trình duyệt.
      </div>
    </div>
  );
}

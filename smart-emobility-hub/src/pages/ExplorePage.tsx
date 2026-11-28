import { useState } from "react";
import { Link } from "react-router-dom";
import { BatteryCharging, Bike, MapPin, Search, Signpost } from "lucide-react";
import CampusRealMap from "../components/CampusRealMap";
import { getHubAlert } from "../services/alertService";
import { searchHubs } from "../services/hubService";
import { useAppStore } from "../store/appStore";

export default function ExplorePage() {
  const { state } = useAppStore();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"ALL" | "VEHICLES" | "CHARGING">("ALL");
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const summaries = searchHubs(state, query, filter);
  const selected = summaries.find((item) => item.hub.id === selectedId);
  return (
    <div className="discovery-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">MẠNG LƯỚI HUB CAMPUS</span>
          <h1>Tìm Hub quanh bạn</h1>
          <p>Khám phá xe điện, chỗ đỗ và cổng sạc trong khu đô thị ĐHQG-HCM.</p>
        </div>
        <Link className="button button-soft-blue" to="/routes">
          <Signpost size={17} /> Gợi ý lộ trình
        </Link>
      </div>
      <div className="discovery-layout">
        <CampusRealMap
          hubs={summaries}
          selectedHubId={selected?.hub.id}
          onSelectHub={setSelectedId}
        />
        <aside className="hub-panel">
          <div className="panel-title">
            <div>
              <h2>Mạng lưới Hub Campus</h2>
              <span className="live-pill">● Dữ liệu minh họa</span>
            </div>
            <p>
              Hiển thị {summaries.length}/{state.hubs.length} Hub
            </p>
          </div>
          <label className="hub-search">
            <Search size={17} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm theo tên Hub..."
              aria-label="Tìm theo tên Hub"
            />
          </label>
          <div className="filter-row" role="group" aria-label="Lọc Hub">
            {(
              [
                ["ALL", "Tất cả"],
                ["VEHICLES", "Có xe khả dụng"],
                ["CHARGING", "Có cổng sạc trống"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={filter === value ? "filter active" : "filter"}
                onClick={() => setFilter(value)}
                aria-pressed={filter === value}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="hub-list">
            {summaries.length === 0 ? (
              <p className="empty-state">
                Không tìm thấy Hub phù hợp. Hãy thử tên hoặc bộ lọc khác.
              </p>
            ) : (
              summaries.map((item, index) => (
                <article
                  key={item.hub.id}
                  className={`hub-list-card ${selected?.hub.id === item.hub.id ? "selected" : ""}`}
                  onClick={() => setSelectedId(item.hub.id)}
                >
                  <div className="hub-list-header">
                    <span className="hub-index">{index + 1}</span>
                    <h3>{item.hub.name}</h3>
                    <span className="hub-status">
                      {item.hub.status === "ACTIVE" ? "Hoạt động" : "Tạm dừng"}
                    </span>
                  </div>
                  <p>
                    <MapPin size={14} /> {item.hub.description}
                  </p>
                  <div className="hub-metrics">
                    <span>
                      <Bike size={17} />
                      <strong>{item.availableVehicles}</strong>
                      <small>xe khả dụng</small>
                    </span>
                    <span>
                      <strong>
                        {item.freeParking}/{item.hub.totalParkingSlots}
                      </strong>
                      <small>chỗ đỗ trống</small>
                    </span>
                    <span>
                      <BatteryCharging size={17} />
                      <strong>
                        {item.freePorts}/{item.ports.length}
                      </strong>
                      <small>cổng sạc trống</small>
                    </span>
                  </div>
                  {getHubAlert(state, item.hub).isOverloaded && (
                    <span className="overload-badge">
                      Nguy cơ quá tải · {getHubAlert(state, item.hub).reasons.join(" · ")}
                    </span>
                  )}
                  <div className="hub-card-actions">
                    <Link
                      className="button button-small full-width"
                      to={`/hubs/${item.hub.id}`}
                    >
                      Xem chi tiết Hub →
                    </Link>
                    <Link
                      className="button button-outline button-small full-width"
                      to={`/routes?to=${item.hub.id}`}
                    >
                      Chỉ đường ngay!
                    </Link>
                  </div>
                </article>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

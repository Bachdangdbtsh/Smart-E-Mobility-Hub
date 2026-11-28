import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, LocateFixed, MapPin } from "lucide-react";
import CampusRealMap from "../components/CampusRealMap";
import { getHubSummary } from "../services/hubService";
import {
  distanceBetween,
  fetchWalkingRoute,
  findNearestHub,
  type MapPoint,
  type WalkingRoute,
} from "../services/realRouteService";
import { useAppStore } from "../store/appStore";
import type { Hub } from "../types/models";
import { hasHubCoordinates } from "../utils/googleMaps";

const formatDistance = (meters: number) =>
  meters >= 1000
    ? `${(meters / 1000).toFixed(2)} km`
    : `${Math.round(meters)} m`;
const formatDuration = (seconds: number) =>
  `${Math.max(1, Math.round(seconds / 60))} phút`;
type RoutePlan = {
  nearestHub: Hub;
  destinationHub: Hub | null;
  approach: WalkingRoute;
  onward: WalkingRoute | null;
};

function stationaryRoute(point: MapPoint): WalkingRoute {
  return {
    coordinates: [[point.lat, point.lng]],
    distanceMeters: 0,
    durationSeconds: 0,
    segments: [],
  };
}

async function routeOrStay(
  start: MapPoint,
  end: MapPoint,
  signal: AbortSignal,
): Promise<WalkingRoute> {
  return distanceBetween(start, end) < 10
    ? stationaryRoute(start)
    : fetchWalkingRoute(start, end, signal);
}

function RouteLeg({
  title,
  from,
  to,
  details,
}: {
  title: string;
  from: string;
  to: string;
  details: WalkingRoute;
}) {
  return (
    <section className="route-leg">
      <h3>{title}</h3>
      <p>
        <strong>{from}</strong> → <strong>{to}</strong>
      </p>
      <p>
        {formatDistance(details.distanceMeters)} ·{" "}
        {details.durationSeconds
          ? formatDuration(details.durationSeconds)
          : "Đã ở điểm đến"}
      </p>
      {details.segments.length ? (
        <ol className="route-road-list">
          {details.segments.map((segment, index) => (
            <li key={`${index}-${segment.name}`}>
              <span>{segment.name}</span>
              <small>{formatDistance(segment.distanceMeters)}</small>
            </li>
          ))}
        </ol>
      ) : (
        <p>Bạn đang ở Hub này.</p>
      )}
    </section>
  );
}

export default function RoutePlannerPage() {
  const { state } = useAppStore();
  const [params] = useSearchParams();
  const requestedHub = params.get("to");
  const [destinationId, setDestinationId] = useState(
    requestedHub && state.hubs.some((hub) => hub.id === requestedHub)
      ? requestedHub
      : "",
  );
  const [step, setStep] = useState<1 | 2>(1);
  const [draftPosition, setDraftPosition] = useState<MapPoint | null>(null);
  const [origin, setOrigin] = useState<MapPoint | null>(null);
  const [route, setRoute] = useState<RoutePlan | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const requestRef = useRef<AbortController | null>(null);
  const summaries = useMemo(
    () => state.hubs.map((hub) => getHubSummary(state, hub)),
    [state],
  );
  const nearestHub = useMemo(
    () => (origin ? findNearestHub(origin, state.hubs) : null),
    [origin, state.hubs],
  );
  const selectedHub = state.hubs.find((hub) => hub.id === destinationId);

  useEffect(() => () => requestRef.current?.abort(), []);
  useEffect(() => {
    if (requestedHub && state.hubs.some((hub) => hub.id === requestedHub)) {
      setDestinationId(requestedHub);
      setRoute(null);
    }
  }, [requestedHub, state.hubs]);

  const selectDestination = (id: string) => {
    requestRef.current?.abort();
    setDestinationId(id);
    setRoute(null);
    setLoading(false);
    setError("");
  };

  const selectMarker = (id: string) => {
    const hub = state.hubs.find((item) => item.id === id);
    if (step === 1 && hasHubCoordinates(hub)) {
      setDraftPosition({ lat: hub.lat, lng: hub.lng });
      setError("");
    } else if (step === 2) selectDestination(id);
  };

  const useDeviceLocation = () => {
    if (!navigator.geolocation) {
      setError(
        "Thiết bị này không hỗ trợ xác định vị trí. Hãy chọn một điểm trên bản đồ.",
      );
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setDraftPosition({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setError("");
      },
      () =>
        setError(
          "Không lấy được vị trí thiết bị. Hãy chọn một điểm trên bản đồ.",
        ),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const confirmPosition = () => {
    if (!draftPosition) return;
    setOrigin(draftPosition);
    setStep(2);
    setRoute(null);
    setError("");
  };

  const showDirections = async () => {
    if (
      !origin ||
      !hasHubCoordinates(nearestHub) ||
      (selectedHub && !hasHubCoordinates(selectedHub))
    ) {
      setError("Vui lòng chọn vị trí và Hub đích hợp lệ.");
      return;
    }
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true);
    setRoute(null);
    setError("");
    try {
      const approach = await routeOrStay(origin, nearestHub, controller.signal);
      const onward = selectedHub
        ? await routeOrStay(nearestHub, selectedHub, controller.signal)
        : null;
      if (!controller.signal.aborted)
        setRoute({
          nearestHub,
          destinationHub: selectedHub ?? null,
          approach,
          onward,
        });
    } catch (cause) {
      if (!controller.signal.aborted)
        setError(
          cause instanceof Error
            ? cause.message
            : "Không thể tải lộ trình. Vui lòng thử lại.",
        );
    } finally {
      if (requestRef.current === controller) setLoading(false);
    }
  };

  return (
    <div className="route-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">GỢI Ý HÀNH TRÌNH · OPENSTREETMAP</span>
          <h1>Tìm đường giữa các Hub</h1>
          <p>
            Đi từ vị trí của bạn đến Hub gần nhất, rồi tiếp tục đến Hub đích.
          </p>
        </div>
        <Link className="button button-soft-blue" to="/hubs">
          Về bản đồ Hub
        </Link>
      </div>
      <div className="route-progress" aria-label="Tiến trình chỉ đường">
        <span className="active">1. Vị trí hiện tại</span>
        <span className={step === 2 ? "active" : ""}>2. Chỉ đường tới Hub</span>
      </div>

      {step === 1 ? (
        <div className="route-layout">
          <CampusRealMap
            hubs={summaries}
            currentPosition={draftPosition}
            onMapClick={(point) => {
              setDraftPosition(point);
              setError("");
            }}
            onSelectHub={selectMarker}
          />
          <aside className="route-result route-step-panel">
            <div className="result-icon">
              <MapPin size={23} />
            </div>
            <span className="eyebrow">BƯỚC 1 / 2</span>
            <h2>Địa điểm hiện tại của bạn</h2>
            <p>
              Chạm vào bản đồ hoặc chọn một marker Hub để đánh dấu vị trí của
              bạn.
            </p>
            <button
              type="button"
              className="button button-outline full-width"
              onClick={useDeviceLocation}
            >
              <LocateFixed size={16} /> Dùng vị trí thiết bị
            </button>
            <div className="current-position-box">
              {draftPosition ? (
                <>
                  <strong>Vị trí đã chọn</strong>
                  <span>
                    {draftPosition.lat.toFixed(6)},{" "}
                    {draftPosition.lng.toFixed(6)}
                  </span>
                </>
              ) : (
                <span>Chưa chọn vị trí trên bản đồ.</span>
              )}
            </div>
            {error && (
              <p role="alert" className="route-error">
                {error}
              </p>
            )}
            <button
              type="button"
              className="button full-width"
              disabled={!draftPosition}
              onClick={confirmPosition}
            >
              Xác nhận vị trí và tiếp tục <ArrowRight size={16} />
            </button>
          </aside>
        </div>
      ) : (
        <>
          <div className="route-controls route-controls-new">
            <div className="route-origin">
              <span>Điểm bắt đầu</span>
              <strong>Vị trí hiện tại của bạn</strong>
              <small>
                {origin?.lat.toFixed(6)}, {origin?.lng.toFixed(6)}
              </small>
              <button
                type="button"
                onClick={() => {
                  requestRef.current?.abort();
                  setRoute(null);
                  setStep(1);
                }}
              >
                Chọn lại vị trí
              </button>
            </div>
            <label>
              Hub đích
              <select
                value={destinationId}
                onChange={(event) => selectDestination(event.target.value)}
              >
                <option value="">Chỉ đến Hub gần nhất</option>
                {state.hubs.filter(hasHubCoordinates).map((hub) => (
                  <option key={hub.id} value={hub.id}>
                    {hub.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="route-go-button button"
              onClick={showDirections}
              disabled={loading || !nearestHub}
            >
              {loading ? "Đang tìm đường..." : "Chỉ đường"}
            </button>
          </div>
          <div className="route-layout">
            <CampusRealMap
              hubs={summaries}
              currentPosition={origin}
              approachCoordinates={route?.approach.coordinates}
              routeCoordinates={route?.onward?.coordinates}
              selectedHubId={
                route?.destinationHub?.id ??
                route?.nearestHub.id ??
                destinationId
              }
              onSelectHub={selectMarker}
            />
            <aside className="route-result" aria-live="polite">
              <h2>Tuyến đường đề xuất</h2>
              {nearestHub && origin && hasHubCoordinates(nearestHub) && (
                <p className="nearest-hub">
                  Hub gần nhất theo vị trí: <strong>{nearestHub.name}</strong> ·
                  khoảng {formatDistance(distanceBetween(origin, nearestHub))}{" "}
                  đường chim bay
                </p>
              )}
              {!route && !loading && !error && (
                <p>
                  Chọn Hub đích nếu muốn đi tiếp sau Hub gần nhất, rồi bấm “Chỉ
                  đường”.
                </p>
              )}
              {loading && (
                <p role="status">
                  Đang tìm hai chặng đường trên mạng đường OpenStreetMap...
                </p>
              )}
              {error && (
                <p role="alert" className="route-error">
                  {error}
                </p>
              )}
              {route && (
                <>
                  <div className="route-total">
                    <span>Tổng quãng đường</span>
                    <strong>
                      {formatDistance(
                        route.approach.distanceMeters +
                          (route.onward?.distanceMeters ?? 0),
                      )}
                    </strong>
                  </div>
                  <RouteLeg
                    title="Chặng 1 · Đến Hub gần nhất"
                    from="Vị trí của bạn"
                    to={route.nearestHub.name}
                    details={route.approach}
                  />
                  {route.onward && route.destinationHub ? (
                    <RouteLeg
                      title="Chặng 2 · Đến Hub đích"
                      from={route.nearestHub.name}
                      to={route.destinationHub.name}
                      details={route.onward}
                    />
                  ) : (
                    <p>Chọn một Hub đích để xem chặng tiếp theo.</p>
                  )}
                  <Link
                    className="button button-outline full-width"
                    to={`/hubs/${route.destinationHub?.id ?? route.nearestHub.id}`}
                  >
                    Xem Hub {route.destinationHub ? "đích" : "gần nhất"}{" "}
                    <ArrowRight size={16} />
                  </Link>
                </>
              )}
              <p className="simulation-note">
                Tuyến đi bộ lấy từ dữ liệu đường OpenStreetMap; hãy đối chiếu
                biển báo và điều kiện thực tế khi di chuyển.
              </p>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}

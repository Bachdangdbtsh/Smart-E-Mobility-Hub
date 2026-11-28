import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import L, { type Marker as LeafletMarker } from 'leaflet';
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { getHubSummary } from '../services/hubService';
import type { MapPoint } from '../services/realRouteService';
import { hasHubCoordinates } from '../utils/googleMaps';

type HubSummary = ReturnType<typeof getHubSummary>;

type Props = {
  hubs: HubSummary[];
  children?: ReactNode;
  selectedHubId?: string;
  alertHubIds?: ReadonlySet<string>;
  onSelectHub?: (hubId: string) => void;
  currentPosition?: MapPoint | null;
  approachCoordinates?: L.LatLngTuple[];
  routeCoordinates?: L.LatLngTuple[];
  onMapClick?: (point: MapPoint) => void;
};

const DEFAULT_CENTER: L.LatLngTuple = [10.875248, 106.800539];
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ICON_URL = `${import.meta.env.BASE_URL}new_logo.png`;

function MapViewport({ hubs, selectedHubId, currentPosition, approachCoordinates, routeCoordinates }: Pick<Props, 'hubs' | 'selectedHubId' | 'currentPosition' | 'approachCoordinates' | 'routeCoordinates'>) {
  const map = useMap();

  useEffect(() => {
    const syncSize = () => {
      map.invalidateSize({ animate: false });
    };
    const rafId = window.requestAnimationFrame(syncSize);
    const transitionTimer = window.setTimeout(syncSize, 520);
    const container = map.getContainer();
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && container) {
      observer = new ResizeObserver(syncSize);
      observer.observe(container);
    }
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(transitionTimer);
      observer?.disconnect();
    };
  }, [map]);

  useEffect(() => {
    map.invalidateSize({ animate: false });
    const journeyCoordinates = [...(approachCoordinates ?? []), ...(routeCoordinates ?? [])];
    if (journeyCoordinates.length > 1) {
      map.fitBounds(journeyCoordinates, { padding: [48, 48] });
      return;
    }

    const selected = hubs.find(item => item.hub.id === selectedHubId)?.hub;
    if (hasHubCoordinates(selected)) {
      if (currentPosition) {
        map.fitBounds([[currentPosition.lat, currentPosition.lng], [selected.lat, selected.lng]], { padding: [48, 48], maxZoom: 16 });
        return;
      }
      map.flyTo([selected.lat, selected.lng], Math.max(map.getZoom(), 16));
      return;
    }

    if (currentPosition) {
      map.setView([currentPosition.lat, currentPosition.lng], Math.max(map.getZoom(), 16));
      return;
    }

    const positions = hubs
      .map(item => item.hub)
      .filter(hasHubCoordinates)
      .map(hub => [hub.lat, hub.lng] as L.LatLngTuple);
    if (positions.length > 1) map.fitBounds(positions, { padding: [40, 40], maxZoom: 15 });
    else if (positions.length === 1) map.setView(positions[0], 16);
    else map.setView(DEFAULT_CENTER, 15);
  }, [hubs, selectedHubId, currentPosition, approachCoordinates, routeCoordinates, map]);

  return null;
}

function MapClickHandler({ onMapClick }: Pick<Props, 'onMapClick'>) {
  useMapEvents({ click: event => onMapClick?.({ lat: event.latlng.lat, lng: event.latlng.lng }) });
  return null;
}

function HubMarker({ summary, selected, overloaded, onSelectHub }: { summary: HubSummary; selected: boolean; overloaded: boolean; onSelectHub?: Props['onSelectHub'] }) {
  const markerRef = useRef<LeafletMarker>(null);
  const { hub } = summary;
  const icon = useMemo(() => L.icon({
    iconUrl: ICON_URL,
    iconSize: selected ? [52, 52] : [44, 44],
    iconAnchor: selected ? [26, 52] : [22, 44],
    popupAnchor: selected ? [0, -52] : [0, -44],
    className: `hub-map-icon${selected ? ' is-selected' : ''}${overloaded ? ' is-overloaded' : ''}`,
  }), [selected, overloaded]);

  useEffect(() => {
    if (selected) markerRef.current?.openPopup();
  }, [selected]);

  if (!hasHubCoordinates(hub)) return null;

  return <Marker
    ref={markerRef}
    position={[hub.lat, hub.lng]}
    icon={icon}
    title={overloaded ? `${hub.name} — Nguy cơ quá tải` : hub.name}
    alt={hub.name}
    eventHandlers={{ click: () => onSelectHub?.(hub.id) }}
  >
    <Popup>
      <div className="hub-map-popup">
        <strong>{hub.name}</strong>
        <p>{hub.description}</p>
        <dl>
          <div><dt>Xe khả dụng</dt><dd>{summary.availableVehicles}</dd></div>
          <div><dt>Chỗ đỗ trống</dt><dd>{summary.freeParking}/{hub.totalParkingSlots}</dd></div>
          <div><dt>Cổng sạc trống</dt><dd>{summary.freePorts}/{summary.ports.length}</dd></div>
        </dl>
        <Link to={`/routes?to=${hub.id}`} className="button button-small full-width">Chỉ đường ngay!</Link>
      </div>
    </Popup>
  </Marker>;
}

export default function CampusRealMap({ hubs, children, selectedHubId, alertHubIds, onSelectHub, currentPosition, approachCoordinates, routeCoordinates, onMapClick }: Props) {
  return <div className="campus-real-map" aria-label="Bản đồ các Hub trong khu đô thị ĐHQG-HCM">
    <MapContainer center={DEFAULT_CENTER} zoom={15} scrollWheelZoom className="campus-real-map-canvas">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
        url={TILE_URL}
      />
      <MapViewport hubs={hubs} selectedHubId={selectedHubId} currentPosition={currentPosition} approachCoordinates={approachCoordinates} routeCoordinates={routeCoordinates} />
      <MapClickHandler onMapClick={onMapClick} />
      {children}
      {approachCoordinates && approachCoordinates.length > 1 && <Polyline positions={approachCoordinates} pathOptions={{ color: '#087fa9', weight: 5, opacity: 0.9, dashArray: '8 7' }} />}
      {routeCoordinates && routeCoordinates.length > 1 && <Polyline positions={routeCoordinates} pathOptions={{ color: '#142338', weight: 6, opacity: 0.9 }} />}
      {currentPosition && <CircleMarker center={[currentPosition.lat, currentPosition.lng]} radius={10} pathOptions={{ color: '#fff', weight: 3, fillColor: '#087fa9', fillOpacity: 1 }}><Popup>Vị trí hiện tại của bạn</Popup></CircleMarker>}
      {hubs.map(summary => <HubMarker
        key={summary.hub.id}
        summary={summary}
        selected={summary.hub.id === selectedHubId}
        overloaded={alertHubIds?.has(summary.hub.id) ?? false}
        onSelectHub={onSelectHub}
      />)}
    </MapContainer>
  </div>;
}

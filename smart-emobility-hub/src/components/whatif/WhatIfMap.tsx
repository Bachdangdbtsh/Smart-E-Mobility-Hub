import { CircleMarker, GeoJSON, Tooltip } from 'react-leaflet';
import type { Feature } from 'geojson';
import type { Layer, StyleFunction } from 'leaflet';
import CampusRealMap from '../CampusRealMap';
import { roadCollection, sampleRoads, type RoadProperties } from '../../services/roadNetwork';
import { useSimulation } from '../../store/simulationContext';
import { getHubSummary } from '../../services/hubService';
import type { AppState } from '../../types/models';
import { transitPosition } from '../../services/simulationRunner';

type HubSummary = ReturnType<typeof getHubSummary>;

export default function WhatIfMap({ state, hubs, alertHubIds, selectedHubId, onSelectHub, isSimulated }: {
  state: AppState;
  hubs: HubSummary[];
  alertHubIds: ReadonlySet<string>;
  selectedHubId?: string;
  onSelectHub: (id: string) => void;
  isSimulated: boolean;
}) {
  const { policyConfig, mapMode, toggleForbiddenZone, toggleHighTrafficRoute, runtime } = useSimulation();
  const style: StyleFunction = feature => {
    const id = feature?.properties?.id;
    if (id && policyConfig.forbiddenZones.includes(id)) return { color: '#df3348', weight: 8, opacity: 0.95 };
    if (id && policyConfig.highTrafficRoutes.includes(id)) return { color: '#e3a008', weight: 8, opacity: 0.95 };
    return { color: '#2563a5', weight: 9, opacity: 0.78, lineCap: 'round' };
  };
  const onEachFeature = (feature: Feature, layer: Layer) => {
    const { id, name, distanceMeters, roadNames } = feature.properties as RoadProperties;
    layer.on('click', () => {
      if (mapMode === 'forbidden') toggleForbiddenZone(id);
      if (mapMode === 'highTraffic') toggleHighTrafficRoute(id);
    });
    let status = 'Chưa đánh dấu';
    if (policyConfig.forbiddenZones.includes(id)) status = 'Đường cấm';
    else if (policyConfig.highTrafficRoutes.includes(id)) status = 'Đường đông đúc';
    const tooltip = document.createElement('span');
    const streetLabel = roadNames.length ? ` · ${roadNames.slice(0, 3).join(', ')}` : '';
    tooltip.textContent = `${id} · ${name} · ${(distanceMeters / 1000).toFixed(1)} km${streetLabel} · ${status}${mapMode ? ' — nhấp để đổi trạng thái' : ''}`;
    layer.bindTooltip(tooltip, { sticky: true });
  };
  const roadKey = `${mapMode ?? 'view'}|${policyConfig.forbiddenZones.join(',')}|${policyConfig.highTrafficRoutes.join(',')}`;

  return <div className="whatif-map-panel">
    <div className="whatif-map-heading">
      <div><h2>Bản đồ Hub Campus</h2><p>{isSimulated ? 'Dữ liệu kịch bản mô phỏng' : 'Dữ liệu hiện tại'} · {sampleRoads.length} tuyến đường đi bộ OSRM</p></div>
      <span>{state.hubs.length} Hub</span>
    </div>
    <CampusRealMap hubs={hubs} selectedHubId={selectedHubId} alertHubIds={alertHubIds} onSelectHub={onSelectHub}>
      <GeoJSON key={roadKey} data={roadCollection} style={style} onEachFeature={onEachFeature} />
      {runtime?.inTransit.map(vehicle => {
        const position = transitPosition(vehicle);
        return position && <CircleMarker key={vehicle.vehicleId} center={position} radius={6} pathOptions={{ color: '#fff', weight: 2, fillColor: '#176e52', fillOpacity: 1 }}>
          <Tooltip>{vehicle.vehicleCode} → {state.hubs.find(hub => hub.id === vehicle.toHubId)?.name}</Tooltip>
        </CircleMarker>;
      })}
    </CampusRealMap>
    <div className="whatif-map-legend" aria-label="Chú giải tuyến mô phỏng">
      <span><i className="whatif-road-swatch default" /> Tuyến mẫu</span>
      <span><i className="whatif-road-swatch forbidden" /> Đường cấm</span>
      <span><i className="whatif-road-swatch traffic" /> Đường đông</span>
    </div>
  </div>;
}

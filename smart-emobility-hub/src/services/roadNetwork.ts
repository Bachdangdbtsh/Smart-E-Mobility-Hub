import type { FeatureCollection, LineString } from 'geojson';
import roadsText from '../assets/roads.geojson?raw';
import { demoNodes } from '../data/demoGraph';
import { dijkstra } from '../utils/dijkstra';
import type { RouteEdge } from '../types/models';

export type RoadProperties = { id: string; name: string; fromHubId: string; toHubId: string; distanceMeters: number; roadNames: string[] };
export type RoadCollection = FeatureCollection<LineString, RoadProperties> & {
  metadata: { source: string; generatedAt: string; hubIds: string[]; distanceMatrixMeters: number[][] };
};
export const roadCollection = JSON.parse(roadsText) as RoadCollection;
export const sampleRoads = roadCollection.features;

export function getRoadsOnRoute(fromHubId: string, toHubId: string): string[] {
  const edges: RouteEdge[] = sampleRoads.map(({ properties }) => ({
    from: properties.fromHubId,
    to: properties.toHubId,
    distanceMeters: properties.distanceMeters,
    bidirectional: true,
  }));
  const path = dijkstra(demoNodes, edges, fromHubId, toHubId);
  if (!path) return [];
  return path.nodeIds.slice(1).flatMap((hubId, index) => {
    const previousId = path.nodeIds[index];
    const road = sampleRoads.find(({ properties }) =>
      (properties.fromHubId === previousId && properties.toHubId === hubId)
      || (properties.fromHubId === hubId && properties.toHubId === previousId));
    return road ? [road.properties.id] : [];
  });
}

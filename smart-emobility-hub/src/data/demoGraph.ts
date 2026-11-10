import type { RouteEdge, RouteNode } from '../types/models';
import { demoHubs } from './demoHubs';

export const demoNodes: RouteNode[] = demoHubs.map(hub => ({ id: hub.id, name: hub.name, x: hub.mapX, y: hub.mapY, hubId: hub.id }));
export const demoEdges: RouteEdge[] = [
  { from: 'metro', to: 'bach-khoa', distanceMeters: 950, bidirectional: true },
  { from: 'metro', to: 'thu-vien', distanceMeters: 1200, bidirectional: true },
  { from: 'bach-khoa', to: 'ktx-a', distanceMeters: 780, bidirectional: true },
  { from: 'bach-khoa', to: 'thu-vien', distanceMeters: 700, bidirectional: true },
  { from: 'ktx-a', to: 'khtn', distanceMeters: 1150, bidirectional: true },
  { from: 'thu-vien', to: 'khtn', distanceMeters: 840, bidirectional: true },
  { from: 'thu-vien', to: 'ktx-b', distanceMeters: 900, bidirectional: true },
  { from: 'khtn', to: 'ktx-b', distanceMeters: 760, bidirectional: true },
];

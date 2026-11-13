import type { RouteEdge, RouteNode } from '../types/models';

export interface ShortestPath { nodeIds: string[]; distanceMeters: number }

function closest(remaining: Set<string>, distance: Map<string, number>): string {
  let best = '';
  for (const id of remaining) {
    if (!best || (distance.get(id) ?? Infinity) < (distance.get(best) ?? Infinity)) best = id;
  }
  return best;
}

function neighbors(edges: RouteEdge[], current: string) {
  return edges.flatMap(edge => {
    if (edge.distanceMeters < 0) return [];
    if (edge.from === current) return [{ id: edge.to, cost: edge.distanceMeters }];
    if (edge.bidirectional && edge.to === current) return [{ id: edge.from, cost: edge.distanceMeters }];
    return [];
  });
}

function reconstruct(previous: Map<string, string>, startId: string, endId: string): string[] | null {
  const result = [endId];
  while (result[0] !== startId) {
    const before = previous.get(result[0]);
    if (!before) return null;
    result.unshift(before);
  }
  return result;
}

export function dijkstra(nodes: RouteNode[], edges: RouteEdge[], startId: string, endId: string): ShortestPath | null {
  const ids = new Set(nodes.map(node => node.id));
  if (!ids.has(startId) || !ids.has(endId)) return null;
  const distance = new Map(nodes.map(node => [node.id, Number.POSITIVE_INFINITY]));
  const previous = new Map<string, string>();
  const remaining = new Set(ids);
  distance.set(startId, 0);
  while (remaining.size) {
    const current = closest(remaining, distance);
    if ((distance.get(current) ?? Infinity) === Infinity) break;
    remaining.delete(current);
    for (const neighbor of neighbors(edges, current)) {
      if (!remaining.has(neighbor.id)) continue;
      const proposed = (distance.get(current) ?? Infinity) + neighbor.cost;
      if (proposed < (distance.get(neighbor.id) ?? Infinity)) {
        distance.set(neighbor.id, proposed);
        previous.set(neighbor.id, current);
      }
    }
  }
  const total = distance.get(endId) ?? Infinity;
  if (!Number.isFinite(total)) return null;
  const nodeIds = reconstruct(previous, startId, endId);
  if (!nodeIds) return null;
  return { nodeIds, distanceMeters: total };
}

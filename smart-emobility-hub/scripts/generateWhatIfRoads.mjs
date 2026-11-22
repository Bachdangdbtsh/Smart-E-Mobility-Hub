import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { demoHubs } from '../src/data/demoHubs.ts';

// Match the routing profile used by the User's "Chỉ đường" feature.
const ROUTING_BASE = 'https://routing.openstreetmap.de/routed-foot';
const OUTPUT = fileURLToPath(new URL('../src/assets/roads.geojson', import.meta.url));
const ROAD_IDS = new Map([
  ['khtn|ptnk', 'R1'],
  ['cntt|khxhnv-a', 'R2'],
  ['bach-khoa|ktx-a', 'R3'],
  ['dhqt|ptnk', 'R4'],
  ['dhqt|khxhnv-a', 'R5'],
  ['khxhnv-c|thu-vien', 'R6'],
  ['khxhnv-a|khxhnv-c', 'R7'],
  ['bach-khoa|dhqt', 'R8'],
  ['dhqt|khsk', 'R9'],
  ['dhqt|ktx-b', 'R10'],
  ['khxhnv-c|metro', 'R11'],
]);

const pairKey = (a, b) => [a, b].sort().join('|');
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let lastRequest = 0;

async function request(url) {
  const delay = Math.max(0, 1100 - (Date.now() - lastRequest));
  if (delay) await sleep(delay);
  lastRequest = Date.now();
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url.pathname}: HTTP ${response.status}`);
  const data = await response.json();
  if (data.code !== 'Ok') throw new Error(`${url.pathname}: ${data.code} ${data.message ?? ''}`);
  return data;
}

function findTree(distances) {
  const parent = demoHubs.map((_, index) => index);
  const root = index => parent[index] === index ? index : (parent[index] = root(parent[index]));
  const candidates = [];
  for (let from = 0; from < demoHubs.length; from++) {
    for (let to = from + 1; to < demoHubs.length; to++) {
      const forward = distances[from][to];
      const backward = distances[to][from];
      if (!Number.isFinite(forward) || !Number.isFinite(backward)) continue;
      candidates.push({ from, to, distance: Math.min(forward, backward) });
    }
  }
  candidates.sort((a, b) => a.distance - b.distance);
  const tree = [];
  for (const edge of candidates) {
    const a = root(edge.from);
    const b = root(edge.to);
    if (a === b) continue;
    parent[a] = b;
    tree.push(edge);
  }
  if (tree.length !== demoHubs.length - 1) throw new Error('OSRM không kết nối đủ các Hub.');
  return tree;
}

const hubs = demoHubs.filter(hub => Number.isFinite(hub.lat) && Number.isFinite(hub.lng));
if (hubs.length !== demoHubs.length) throw new Error('Thiếu tọa độ Hub.');
const coordinates = hubs.map(hub => `${hub.lng},${hub.lat}`).join(';');
const tableUrl = new URL(`${ROUTING_BASE}/table/v1/driving/${coordinates}`);
tableUrl.searchParams.set('annotations', 'distance');
const { distances } = await request(tableUrl);
if (distances?.length !== hubs.length || distances.some(row => row?.length !== hubs.length)) {
  throw new Error('Ma trận khoảng cách OSRM không hợp lệ.');
}

const tree = findTree(distances);
const features = [];
for (const { from, to } of tree) {
  const start = hubs[from];
  const end = hubs[to];
  const id = ROAD_IDS.get(pairKey(start.id, end.id));
  if (!id) throw new Error(`Cây khung thay đổi ở ${start.id} – ${end.id}; cần gán ID tuyến ổn định.`);
  const url = new URL(`${ROUTING_BASE}/route/v1/driving/${start.lng},${start.lat};${end.lng},${end.lat}`);
  url.searchParams.set('overview', 'full');
  url.searchParams.set('geometries', 'geojson');
  url.searchParams.set('steps', 'true');
  const data = await request(url);
  const route = data.routes?.[0];
  const points = route?.geometry?.coordinates;
  if (!route || !Array.isArray(points) || points.length < 2) throw new Error(`Thiếu hình học tuyến ${id}.`);
  const roadNames = [...new Set(route.legs.flatMap(leg => leg.steps)
    .filter(step => step.distance > 0)
    .map(step => step.name?.trim() || step.ref?.trim())
    .filter(Boolean))];
  features.push({
    type: 'Feature',
    properties: {
      id,
      name: `${start.name} – ${end.name}`,
      fromHubId: start.id,
      toHubId: end.id,
      distanceMeters: route.distance,
      roadNames,
    },
    geometry: { type: 'LineString', coordinates: points },
  });
  process.stdout.write(`${id}: ${start.id} → ${end.id}, ${route.distance} m, ${points.length} điểm\n`);
}

features.sort((a, b) => Number(a.properties.id.slice(1)) - Number(b.properties.id.slice(1)));
const collection = {
  type: 'FeatureCollection',
  metadata: {
    source: 'routing.openstreetmap.de/routed-foot (same profile as User routing)',
    generatedAt: new Date().toISOString(),
    hubIds: hubs.map(hub => hub.id),
    distanceMatrixMeters: distances,
  },
  features,
};
await writeFile(OUTPUT, `${JSON.stringify(collection)}\n`, 'utf8');
process.stdout.write(`Đã ghi ${features.length} tuyến vào ${OUTPUT}\n`);

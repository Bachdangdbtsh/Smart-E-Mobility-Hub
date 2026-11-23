import type { Vehicle, VehicleStatus } from '../types/models';

const hubIds = ['metro', 'bach-khoa', 'ktx-a', 'thu-vien', 'khtn', 'ktx-b', 'cntt', 'khxhnv-a', 'khxhnv-c', 'khsk', 'dhqt', 'ptnk'];
const batteries = [100, 86, 72, 58, 45, 28, 19, 64, 91, 34, 78, 52, 22, 15, 88, 67, 49, 31, 95, 56, 75, 41, 26, 83];
const statuses: VehicleStatus[] = ['AVAILABLE', 'AVAILABLE', 'AVAILABLE', 'AVAILABLE', 'MAINTENANCE', 'CHARGING'];

// Keep at least one rentable vehicle at each regular Hub.
const originalVehicles: Vehicle[] = batteries.map((batteryPercent, index) => ({
  id: `vehicle-${index + 1}`,
  code: `${index % 2 === 0 ? 'EB' : 'ES'}-${String(index + 1).padStart(3, '0')}`,
  type: index % 2 === 0 ? 'E_BIKE' : 'E_SCOOTER',
  batteryPercent,
  status: [4, 11, 16, 23].includes(index) ? 'AVAILABLE' : statuses[index % statuses.length],
  currentHubId: hubIds[index % hubIds.length],
}));

// Additional ready-to-ride vehicles at the main departure Hubs.
const extraOrigins = ['metro', 'metro', 'metro', 'ktx-a', 'ktx-a', 'ktx-a', 'ktx-b', 'ktx-b', 'ktx-b', 'ktx-b'];
export const demoVehicles: Vehicle[] = [
  ...originalVehicles,
  ...extraOrigins.map((currentHubId, index) => ({
    id: `vehicle-${batteries.length + index + 1}`,
    code: `${index % 2 === 0 ? 'EB' : 'ES'}-${String(batteries.length + index + 1).padStart(3, '0')}`,
    type: index % 2 === 0 ? 'E_BIKE' as const : 'E_SCOOTER' as const,
    batteryPercent: 75 + index % 4 * 5,
    status: 'AVAILABLE' as const,
    currentHubId,
  })),
];

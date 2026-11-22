import { getHubSummary, isRentable } from './hubService';
import type { AppState } from '../types/models';
import type { PolicyEngine } from './policyEngine';

export type RelocationCommand = { fromHubId: string; toHubId: string; count: number };
export type RelocationResult = { state: AppState; error?: string; violation?: import('../types/models').Violation };

/** Move available demo vehicles immediately; alerts remain derived from parking and ports. */
export function relocateVehicles(state: AppState, { fromHubId, toHubId, count }: RelocationCommand, policyEngine?: PolicyEngine): RelocationResult {
  const fromHub = state.hubs.find(hub => hub.id === fromHubId);
  const toHub = state.hubs.find(hub => hub.id === toHubId);
  if (!fromHub || !toHub) return { state, error: 'Vui lòng chọn Hub gửi và Hub nhận hợp lệ.' };
  if (fromHubId === toHubId) return { state, error: 'Hub gửi và Hub nhận phải khác nhau.' };
  if (fromHub.status !== 'ACTIVE' || toHub.status !== 'ACTIVE') return { state, error: 'Chỉ có thể điều phối giữa các Hub đang hoạt động.' };
  if (!Number.isSafeInteger(count) || count < 1) return { state, error: 'Số xe chuyển phải là số nguyên từ 1 trở lên.' };

  const policyViolation = policyEngine?.canTransfer(state, fromHubId, toHubId, count);
  if (policyViolation) return { state, violation: policyViolation, error: policyViolation.message };

  const available = getHubSummary(state, fromHub).availableVehicles;
  if (count > available) return { state, error: `Hub gửi chỉ có ${available} xe khả dụng.` };
  const freeSlots = getHubSummary(state, toHub).freeParking;
  if (count > freeSlots) return { state, error: `Hub nhận chỉ còn ${freeSlots} chỗ đỗ trống.` };

  const fromUsage = state.parkingUsageByHub[fromHubId];
  const toUsage = state.parkingUsageByHub[toHubId] ?? { occupiedParkingSlots: 0, reservedParkingSlots: 0 };
  if (!fromUsage || fromUsage.occupiedParkingSlots < count) {
    return { state, error: 'Dữ liệu chỗ đỗ của Hub gửi không nhất quán. Vui lòng khôi phục dữ liệu demo.' };
  }

  const movingIds = new Set(state.vehicles
    .filter(vehicle => vehicle.currentHubId === fromHubId && isRentable(vehicle))
    .slice(0, count)
    .map(vehicle => vehicle.id));

  return {
    state: {
      ...state,
      vehicles: state.vehicles.map(vehicle => movingIds.has(vehicle.id)
        ? { ...vehicle, currentHubId: toHubId, status: 'AVAILABLE' as const }
        : vehicle),
      parkingUsageByHub: {
        ...state.parkingUsageByHub,
        [fromHubId]: { ...fromUsage, occupiedParkingSlots: fromUsage.occupiedParkingSlots - count },
        [toHubId]: { ...toUsage, occupiedParkingSlots: toUsage.occupiedParkingSlots + count },
      },
    },
  };
}

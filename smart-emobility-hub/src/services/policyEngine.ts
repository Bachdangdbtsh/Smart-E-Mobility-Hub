import type { AppState, Violation } from '../types/models';
import { getRoadsOnRoute } from './roadNetwork';

export interface PolicyConfig {
  name: string;
  maxTransferCount: number;
  maxRentalMinutes: number;
  maxPasscodeAttempts: number;
  freeChargingMinutes: number;
  violationFees: { transfer: number; rental: number; charging: number; forbiddenRoad: number };
  forbiddenZones: string[];
  highTrafficRoutes: string[];
}

export const defaultPolicyConfig: PolicyConfig = {
  name: 'Campus an toàn mặc định',
  maxTransferCount: 3,
  maxRentalMinutes: 60,
  maxPasscodeAttempts: 5,
  freeChargingMinutes: 30,
  violationFees: { transfer: 50000, rental: 30000, charging: 20000, forbiddenRoad: 250000 },
  forbiddenZones: [],
  highTrafficRoutes: [],
};

export class PolicyEngine {
  readonly config: PolicyConfig;
  constructor(config: Partial<PolicyConfig> = {}) {
    this.config = { ...defaultPolicyConfig, ...config, violationFees: { ...defaultPolicyConfig.violationFees, ...config.violationFees } };
  }
  isZoneForbidden(id: string): boolean { return this.config.forbiddenZones.includes(id); }
  isRouteHighTraffic(id: string): boolean { return this.config.highTrafficRoutes.includes(id); }
  canTransfer(state: AppState, fromHubId: string, toHubId: string, count: number): Violation | undefined {
    if (count > this.config.maxTransferCount) return this.violation('transfer', `Chính sách chỉ cho phép chuyển tối đa ${this.config.maxTransferCount} xe mỗi lần.`);
    const from = state.hubs.find(hub => hub.id === fromHubId);
    const to = state.hubs.find(hub => hub.id === toHubId);
    if (!from || !to) return this.violation('transfer', 'Hub gửi hoặc Hub nhận không tồn tại.');
    const routeIds = getRoadsOnRoute(fromHubId, toHubId);
    const forbidden = routeIds.find(id => this.isZoneForbidden(id));
    if (forbidden) return this.violation('forbiddenRoad', `Kịch bản điều phối đi qua tuyến cấm ${forbidden}.`);
    const congested = routeIds.find(id => this.isRouteHighTraffic(id));
    if (congested) return this.violation('transfer', `Kịch bản điều phối đi qua tuyến đông đúc ${congested}.`);
    return undefined;
  }
  canRent(_state: AppState, durationMinutes: number): Violation | undefined {
    return durationMinutes > this.config.maxRentalMinutes ? this.violation('rental', `Thời lượng thuê vượt quá ${this.config.maxRentalMinutes} phút.`) : undefined;
  }
  calcViolationFee(kind: keyof PolicyConfig['violationFees']): number { return this.config.violationFees[kind]; }
  violation(kind: keyof PolicyConfig['violationFees'], message: string): Violation {
    return { id: `violation-${crypto.randomUUID()}`, action: kind, message, fee: this.calcViolationFee(kind), createdAt: new Date().toISOString() };
  }
}

export function parsePolicyConfig(value: unknown): PolicyConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Policy JSON không hợp lệ.');
  const input = value as Partial<PolicyConfig>;
  if (input.maxTransferCount !== undefined && (!Number.isInteger(input.maxTransferCount) || input.maxTransferCount < 1)) throw new Error('maxTransferCount phải là số nguyên dương.');
  if (input.violationFees?.forbiddenRoad !== undefined && (!Number.isSafeInteger(input.violationFees.forbiddenRoad) || input.violationFees.forbiddenRoad < 0)) throw new Error('Phí vào đường cấm phải là số nguyên không âm.');
  const config = new PolicyEngine(input).config;
  if (!Array.isArray(config.forbiddenZones) || !config.forbiddenZones.every(item => typeof item === 'string')
    || !Array.isArray(config.highTrafficRoutes) || !config.highTrafficRoutes.every(item => typeof item === 'string')
    || !config.violationFees || typeof config.violationFees.transfer !== 'number') throw new Error('Policy JSON không hợp lệ.');
  return config;
}

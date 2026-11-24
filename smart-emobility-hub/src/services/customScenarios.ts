import { parsePolicyConfig, type PolicyConfig } from './policyEngine';

export const CUSTOM_SCENARIOS_KEY = 'smart-hub-mvp:custom-scenarios';

export type CustomScenario = { id: string; policy: PolicyConfig };

export function loadCustomScenarios(storage: Storage = localStorage): CustomScenario[] {
  try {
    const saved: unknown = JSON.parse(storage.getItem(CUSTOM_SCENARIOS_KEY) ?? '[]');
    if (!Array.isArray(saved)) return [];
    return saved.flatMap(item => {
      if (!item || typeof item !== 'object' || typeof item.id !== 'string'
        || !item.policy || typeof item.policy.name !== 'string' || !item.policy.name.trim()) return [];
      try {
        return [{ id: item.id, policy: parsePolicyConfig(item.policy) }];
      } catch {
        return [];
      }
    });
  } catch {
    return [];
  }
}

export function saveCustomScenarios(scenarios: CustomScenario[], storage: Storage = localStorage): void {
  storage.setItem(CUSTOM_SCENARIOS_KEY, JSON.stringify(scenarios));
}

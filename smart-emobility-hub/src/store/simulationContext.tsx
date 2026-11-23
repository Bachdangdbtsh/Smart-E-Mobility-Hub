import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAppStore } from './appStore';
import { relocateVehicles, type RelocationCommand } from '../services/operatorService';
import { defaultPolicyConfig, PolicyEngine, type PolicyConfig } from '../services/policyEngine';
import { clearSimulationSnapshot, loadSimulationSnapshot, saveSimulationSnapshot, type SimulationSnapshot } from '../services/simulationStorage';
import { advanceSimulation, createSimulationRuntime, settleSimulation, SIM_TICK_MS, type SimulationRuntime } from '../services/simulationRunner';
import type { AppState, Violation } from '../types/models';

type SimulationContextValue = {
  beforeState: AppState | null;
  simState: AppState | null;
  policyConfig: PolicyConfig;
  violations: Violation[];
  mode: 'manual' | 'auto';
  running: boolean;
  remainingMs: number;
  runtime: SimulationRuntime | null;
  mapMode: 'forbidden' | 'highTraffic' | null;
  setMapMode: (mode: 'forbidden' | 'highTraffic' | null) => void;
  toggleForbiddenZone: (id: string) => void;
  toggleHighTrafficRoute: (id: string) => void;
  configurePolicy: (config: PolicyConfig) => void;
  start: (durationMs: number, manualApply: boolean) => void;
  stop: () => void;
  reset: () => void;
  runDispatch: (command: RelocationCommand) => { error?: string };
  apply: () => void;
  discard: () => void;
};

const SimulationContext = createContext<SimulationContextValue | null>(null);

export function SimulationProvider({ children }: { children: ReactNode }) {
  const { state, dispatch } = useAppStore();
  const [snapshot, setSnapshot] = useState<SimulationSnapshot | null>(() => loadSimulationSnapshot());
  const [policyConfig, setPolicyConfig] = useState<PolicyConfig>(() => loadSimulationSnapshot()?.policyConfig ?? defaultPolicyConfig);
  const [running, setRunning] = useState(false);
  const [remainingMs, setRemainingMs] = useState(0);
  const [mapMode, setMapMode] = useState<'forbidden' | 'highTraffic' | null>(null);
  const timerRef = useRef<number>();
  const snapshotRef = useRef(snapshot);
  const commitSnapshot = useCallback((next: SimulationSnapshot | null) => {
    snapshotRef.current = next;
    setSnapshot(next);
    if (next) saveSimulationSnapshot(next);
    else clearSimulationSnapshot();
  }, []);

  const toggleForbiddenZone = useCallback((id: string) => {
    if (running) return;
    setPolicyConfig(previous => ({
      ...previous,
      forbiddenZones: previous.forbiddenZones.includes(id)
        ? previous.forbiddenZones.filter(roadId => roadId !== id)
        : [...previous.forbiddenZones, id],
      highTrafficRoutes: previous.highTrafficRoutes.filter(roadId => roadId !== id),
    }));
  }, [running]);
  const toggleHighTrafficRoute = useCallback((id: string) => {
    if (running) return;
    setPolicyConfig(previous => ({
      ...previous,
      highTrafficRoutes: previous.highTrafficRoutes.includes(id)
        ? previous.highTrafficRoutes.filter(roadId => roadId !== id)
        : [...previous.highTrafficRoutes, id],
      forbiddenZones: previous.forbiddenZones.filter(roadId => roadId !== id),
    }));
  }, [running]);

  const finish = useCallback(() => {
    const current = snapshotRef.current;
    if (current?.runtime) {
      const settled = settleSimulation(current.simState, current.runtime);
      commitSnapshot({ ...current, simState: settled.state, runtime: settled.runtime });
    }
    setRunning(false);
    setRemainingMs(0);
  }, [commitSnapshot]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
      }
    };
  }, []);

  const start = useCallback((durationMs: number, manualApply: boolean) => {
    setMapMode(null);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
    }
    const freshState = structuredClone(state);
    freshState.violationLog = [];
    freshState.totalViolationFee = 0;
    const next: SimulationSnapshot = {
      beforeState: structuredClone(freshState),
      simState: structuredClone(freshState),
      policyConfig,
      mode: manualApply ? 'manual' : 'auto',
      runtime: createSimulationRuntime(freshState),
    };
    commitSnapshot(next);
    setRemainingMs(durationMs);
    setRunning(true);
    const startedAt = Date.now();
    let ticksDone = 0;
    timerRef.current = window.setInterval(() => {
      const current = snapshotRef.current;
      if (current?.runtime) {
        const targetTicks = Math.min(Math.floor(durationMs / SIM_TICK_MS), Math.floor((Date.now() - startedAt) / SIM_TICK_MS));
        let advanced = { state: current.simState, runtime: current.runtime };
        while (ticksDone < targetTicks) {
          advanced = advanceSimulation(advanced.state, advanced.runtime, current.policyConfig);
          ticksDone++;
        }
        if (advanced.runtime !== current.runtime) commitSnapshot({ ...current, simState: advanced.state, runtime: advanced.runtime });
      }
      const left = Math.max(0, durationMs - (Date.now() - startedAt));
      setRemainingMs(left);
      if (left === 0) {
        window.clearInterval(timerRef.current);
        finish();
      }
    }, SIM_TICK_MS);
  }, [commitSnapshot, finish, policyConfig, state]);

  const stop = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
    }
    finish();
  }, [finish]);

  const runDispatch = useCallback((command: RelocationCommand) => {
    const current = snapshotRef.current;
    if (!current || !running) {
      return { error: 'Mô phỏng không chạy. Hãy bấm Bắt đầu để điều phối thử.' };
    }
    const engine = new PolicyEngine(policyConfig);
    const result = relocateVehicles(current.simState, command, engine);
    if (result.error) {
      if (!result.violation) return { error: result.error };
      const violation = result.violation;
      const next = {
        ...current,
        simState: {
          ...current.simState,
          violationLog: [...(current.simState.violationLog ?? []), violation],
          totalViolationFee: (current.simState.totalViolationFee ?? 0) + violation.fee,
        },
      };
      commitSnapshot(next);
      return { error: result.error };
    }
    const next = { ...current, simState: result.state };
    commitSnapshot(next);
    return {};
  }, [commitSnapshot, policyConfig, running]);

  const reset = useCallback(() => {
    stop();
    commitSnapshot(null);
  }, [commitSnapshot, stop]);

  const apply = useCallback(() => {
    if (snapshot) {
      dispatch({ type: 'APPLY_STATE', state: snapshot.simState });
      reset();
    }
  }, [dispatch, reset, snapshot]);

  const discard = useCallback(() => {
    reset();
  }, [reset]);

  const value = useMemo(() => ({
    beforeState: snapshot?.beforeState ?? null,
    simState: snapshot?.simState ?? null,
    policyConfig,
    violations: snapshot?.simState.violationLog ?? [],
    mode: snapshot?.mode ?? 'manual',
    running,
    remainingMs,
    runtime: snapshot?.runtime ?? null,
    mapMode,
    setMapMode,
    toggleForbiddenZone,
    toggleHighTrafficRoute,
    configurePolicy: setPolicyConfig,
    start,
    stop,
    reset,
    runDispatch,
    apply,
    discard,
  }), [apply, discard, policyConfig, reset, running, runDispatch, snapshot, start, stop, remainingMs, mapMode, toggleForbiddenZone, toggleHighTrafficRoute]);

  return <SimulationContext.Provider value={value}>{children}</SimulationContext.Provider>;
}

export function useSimulation(): SimulationContextValue {
  const value = useContext(SimulationContext);
  if (!value) {
    throw new Error('SimulationProvider is missing');
  }
  return value;
}

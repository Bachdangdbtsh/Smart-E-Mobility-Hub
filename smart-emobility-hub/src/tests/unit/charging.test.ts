import { describe, expect, it } from 'vitest';
import { CHARGE_STEP_MS, CHARGING_SLOT_MS, executeChargingCommand, getChargingProgress, getChargingSlots, getDemoBattery, syncChargingSessions } from '../../services/chargingService';
import { createInitialState, loadAppState, saveAppState } from '../../store/persistence';
import type { AppState } from '../../types/models';

const now = Date.parse('2026-11-20T08:00:00.000Z');
const reserve = (state: AppState, sessionId = 'charge-1', userId = 'student-1', portId = 'metro-port-1') => executeChargingCommand(state, {
  type: 'RESERVE', userId, hubId: 'metro', portId, targetBatteryPercent: 80, sessionId, now,
});

describe('charging lifecycle', () => {
  it('rejects the same hour on a port but allows adjacent hours and other ports at the same Hub', () => {
    const start = new Date(now + 2 * CHARGING_SLOT_MS).toISOString();
    const first = executeChargingCommand(createInitialState(), { type: 'RESERVE', userId: 'student-1', hubId: 'metro', portId: 'metro-port-1', targetBatteryPercent: 80, sessionId: 'slot-1', scheduledAt: start, now });
    expect(first.error).toBeUndefined();
    expect(first.state.chargingPorts[0].status).toBe('AVAILABLE');
    const overlap = executeChargingCommand(first.state, { type: 'RESERVE', userId: 'owner-1', hubId: 'metro', portId: 'metro-port-1', targetBatteryPercent: 80, sessionId: 'slot-2', scheduledAt: start, now });
    expect(overlap.error).toMatch(/trùng khung giờ/);
    expect(overlap.state).toBe(first.state);
    const adjacent = executeChargingCommand(first.state, { type: 'RESERVE', userId: 'owner-1', hubId: 'metro', portId: 'metro-port-1', targetBatteryPercent: 80, sessionId: 'slot-3', scheduledAt: new Date(Date.parse(start) + CHARGING_SLOT_MS).toISOString(), now });
    expect(adjacent.error).toBeUndefined();
    const otherPort = executeChargingCommand(first.state, { type: 'RESERVE', userId: 'owner-1', hubId: 'metro', portId: 'metro-port-2', targetBatteryPercent: 80, sessionId: 'slot-4', scheduledAt: start, now });
    expect(otherPort.error).toBeUndefined();
    const cancelled = executeChargingCommand(first.state, { type: 'CANCEL', userId: 'student-1', sessionId: 'slot-1', now: now + 1000 });
    expect(executeChargingCommand(cancelled.state, { type: 'RESERVE', userId: 'owner-1', hubId: 'metro', portId: 'metro-port-1', targetBatteryPercent: 80, sessionId: 'slot-5', scheduledAt: start, now: now + 2000 }).error).toBeUndefined();
  });

  it('exposes unavailable hours and rejects invalid or past slots', () => {
    const start = new Date(now + 2 * CHARGING_SLOT_MS).toISOString();
    const state = executeChargingCommand(createInitialState(), { type: 'RESERVE', userId: 'student-1', hubId: 'metro', portId: 'metro-port-1', targetBatteryPercent: 80, sessionId: 'slot-1', scheduledAt: start, now }).state;
    const day = start.slice(0, 10);
    expect(getChargingSlots(state, 'metro-port-1', day, now).find(slot => slot.start === Date.parse(start))?.available).toBe(false);
    expect(executeChargingCommand(createInitialState(), { type: 'RESERVE', userId: 'student-1', hubId: 'metro', portId: 'metro-port-1', targetBatteryPercent: 80, sessionId: 'bad', scheduledAt: new Date(now - CHARGING_SLOT_MS).toISOString(), now }).error).toMatch(/Khung giờ/);
  });

  it('creates a scheduled charge and starts it when the selected time arrives', () => {
    const scheduledAt = new Date(now + 60 * 60 * 1000).toISOString();
    const booked = executeChargingCommand(createInitialState(), {
      type: 'RESERVE', userId: 'student-1', hubId: 'metro', portId: 'metro-port-1',
      targetBatteryPercent: 80, sessionId: 'scheduled-1', scheduledAt, now,
    });
    expect(booked.session).toMatchObject({ status: 'SCHEDULED', scheduledAt });
    expect(booked.state.chargingPorts[0].status).toBe('AVAILABLE');
    const started = syncChargingSessions(booked.state, Date.parse(scheduledAt));
    expect(started.chargingSessions[0]).toMatchObject({ status: 'CHARGING', startedAt: scheduledAt });
    const cancelled = executeChargingCommand(booked.state, { type: 'CANCEL', userId: 'student-1', sessionId: 'scheduled-1', now: now + 1000 });
    expect(cancelled.session?.status).toBe('CANCELLED');
    expect(cancelled.state.chargingPorts[0].status).toBe('AVAILABLE');
  });

  it('reserves, starts, progresses after reload, and releases the port at target', () => {
    const seed = createInitialState();
    const booked = reserve(seed);
    expect(booked.error).toBeUndefined();
    expect(booked.session).toMatchObject({ status: 'RESERVED', batteryPercent: 35, targetBatteryPercent: 80 });
    expect(booked.state.chargingPorts[0].status).toBe('RESERVED');
    expect(seed.chargingPorts[0].status).toBe('AVAILABLE');
    const started = executeChargingCommand(booked.state, { type: 'START', userId: 'student-1', sessionId: 'charge-1', now: now + 1000 });
    expect(started.session?.status).toBe('CHARGING');
    expect(started.state.chargingPorts[0].status).toBe('CHARGING');
    saveAppState(started.state);
    const restored = loadAppState().state;
    expect(getChargingProgress(restored.chargingSessions[0], now + 1000 + 10 * CHARGE_STEP_MS)).toBe(45);
    const completed = syncChargingSessions(restored, now + 1000 + 45 * CHARGE_STEP_MS);
    expect(completed.chargingSessions[0]).toMatchObject({ status: 'COMPLETED', batteryPercent: 80 });
    expect(completed.chargingPorts[0].status).toBe('AVAILABLE');
    expect(getDemoBattery(completed, 'student-1')).toBe(80);
  });

  it('rejects duplicate port, second open session, invalid target and unauthorized account', () => {
    const booked = reserve(createInitialState()).state;
    const duplicate = reserve(booked, 'charge-2', 'owner-1');
    expect(duplicate.error).toMatch(/Cổng sạc đã có lịch trùng khung giờ hoặc đang bận/);
    expect(duplicate.state).toBe(booked);
    expect(reserve(booked, 'charge-2', 'student-1', 'metro-port-2').error).toMatch(/đang mở/);
    expect(reserve(createInitialState(), 'charge-2', 'operator-1').error).toMatch(/không có quyền/);
    const badTarget = executeChargingCommand(createInitialState(), { type: 'RESERVE', userId: 'student-1', hubId: 'metro', portId: 'metro-port-1', targetBatteryPercent: 35 as 80, sessionId: 'bad', now });
    expect(badTarget.error).toMatch(/Mức pin mục tiêu/);
  });

  it('cancels before start and allows the same port to be reserved again', () => {
    const booked = reserve(createInitialState()).state;
    const cancelled = executeChargingCommand(booked, { type: 'CANCEL', userId: 'student-1', sessionId: 'charge-1', now: now + 1000 });
    expect(cancelled.session?.status).toBe('CANCELLED');
    expect(cancelled.state.chargingPorts[0].status).toBe('AVAILABLE');
    expect(executeChargingCommand(cancelled.state, { type: 'START', userId: 'student-1', sessionId: 'charge-1', now: now + 2000 }).error).toMatch(/không thể bắt đầu/);
    expect(reserve(cancelled.state, 'charge-2').error).toBeUndefined();
  });

  it('finishes early at current pin and prevents repeating a transition', () => {
    const booked = reserve(createInitialState()).state;
    const started = executeChargingCommand(booked, { type: 'START', userId: 'student-1', sessionId: 'charge-1', now }).state;
    const ended = executeChargingCommand(started, { type: 'FINISH', userId: 'student-1', sessionId: 'charge-1', now: now + 7 * CHARGE_STEP_MS });
    expect(ended.session).toMatchObject({ status: 'COMPLETED', batteryPercent: 42 });
    expect(ended.state.chargingPorts[0].status).toBe('AVAILABLE');
    expect(executeChargingCommand(ended.state, { type: 'FINISH', userId: 'student-1', sessionId: 'charge-1', now: now + 8 * CHARGE_STEP_MS }).error).toMatch(/không ở trạng thái/);
  });
});

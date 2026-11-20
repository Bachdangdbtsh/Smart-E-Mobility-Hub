import type { AppState, ChargingSession } from '../types/models';

export const DEMO_VEHICLE_LABEL = 'Xe cá nhân demo';
export const DEMO_INITIAL_BATTERY = 35;
export const CHARGE_STEP_MS = 2000;
export const CHARGING_SLOT_MS = 60 * 60 * 1000;
export const SCHEDULE_WINDOW_MS = 7 * 24 * CHARGING_SLOT_MS;
export const CHARGING_OPEN_HOUR = 7;
export const CHARGING_CLOSE_HOUR = 22;

type At = { now: number };
export type ChargingCommand =
  | (At & { type: 'RESERVE'; userId: string; hubId: string; portId: string; targetBatteryPercent: 80 | 100; sessionId: string; scheduledAt?: string })
  | (At & { type: 'START' | 'CANCEL' | 'FINISH' | 'COMPLETE'; userId: string; sessionId: string })
  | (At & { type: 'TICK' });
export type ChargingResult = { state: AppState; session?: ChargingSession; error?: string };

const isOpen = (session: ChargingSession) => ['SCHEDULED', 'RESERVED', 'CHARGING'].includes(session.status);
const overlaps = (startA: number, endA: number, startB: number, endB: number) => startA < endB && startB < endA;

export function isChargingSlotAvailable(state: AppState, portId: string, start: number, end: number): boolean {
  const port = state.chargingPorts.find(item => item.id === portId);
  if (!port || port.status === 'OUT_OF_SERVICE' || state.hubs.find(item => item.id === port.hubId)?.status !== 'ACTIVE') return false;
  if (state.chargingSessions.some(session => session.portId === portId && ['RESERVED', 'CHARGING'].includes(session.status))) return false;
  if (port.status !== 'AVAILABLE') return false;
  return !state.chargingSessions.some(session => session.portId === portId && session.status === 'SCHEDULED' && session.scheduledAt
    && overlaps(start, end, Date.parse(session.scheduledAt), Date.parse(session.scheduledEndAt ?? new Date(Date.parse(session.scheduledAt) + CHARGING_SLOT_MS).toISOString())));
}

export function getChargingSlots(state: AppState, portId: string, date: string, now = Date.now()): { start: number; end: number; available: boolean }[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
  const [year, month, day] = date.split('-').map(Number);
  const slots = Array.from({ length: CHARGING_CLOSE_HOUR - CHARGING_OPEN_HOUR }, (_, index) => {
    const start = new Date(year, month - 1, day, CHARGING_OPEN_HOUR + index).getTime();
    const end = start + CHARGING_SLOT_MS;
    return { start, end, available: start > now && start <= now + SCHEDULE_WINDOW_MS && isChargingSlotAvailable(state, portId, start, end) };
  });
  return slots.filter(slot => new Date(slot.start).getDate() === day);
}

export function getDemoBattery(state: AppState, userId: string): number {
  const latest = state.chargingSessions
    .filter(session => session.userId === userId && session.status === 'COMPLETED')
    .sort((a, b) => Date.parse(b.endedAt ?? b.createdAt) - Date.parse(a.endedAt ?? a.createdAt))[0];
  return latest?.batteryPercent ?? DEMO_INITIAL_BATTERY;
}

export function getChargingProgress(session: ChargingSession, now = Date.now()): number {
  if (session.status !== 'CHARGING' || !session.startedAt) return session.batteryPercent;
  const elapsed = Math.max(0, now - Date.parse(session.startedAt));
  return Math.min(session.targetBatteryPercent, session.batteryPercent + Math.floor(elapsed / CHARGE_STEP_MS));
}

function updateSession(state: AppState, session: ChargingSession, portStatus?: 'AVAILABLE' | 'CHARGING'): AppState {
  return {
    ...state,
    chargingSessions: state.chargingSessions.map(item => item.id === session.id ? session : item),
    chargingPorts: portStatus ? state.chargingPorts.map(port => port.id === session.portId ? { ...port, status: portStatus } : port) : state.chargingPorts,
  };
}

function finish(state: AppState, session: ChargingSession, now: number, complete: boolean): ChargingResult {
  const batteryPercent = complete ? session.targetBatteryPercent : getChargingProgress(session, now);
  const done: ChargingSession = { ...session, status: 'COMPLETED', batteryPercent, endedAt: new Date(now).toISOString() };
  return { state: updateSession(state, done, 'AVAILABLE'), session: done };
}

export function syncChargingSessions(state: AppState, now = Date.now()): AppState {
  const progressed = state.chargingSessions.reduce((current, session) => {
    const active = current.chargingSessions.find(item => item.id === session.id);
    if (!active || active.status !== 'CHARGING' || getChargingProgress(active, now) < active.targetBatteryPercent) return current;
    return finish(current, active, now, true).state;
  }, state);
  return progressed.chargingSessions
    .filter(session => session.status === 'SCHEDULED' && session.scheduledAt && Date.parse(session.scheduledAt) <= now)
    .sort((a, b) => Date.parse(a.scheduledAt!) - Date.parse(b.scheduledAt!))
    .reduce((current, session) => {
      const port = current.chargingPorts.find(item => item.id === session.portId);
      if (port?.status !== 'AVAILABLE') {
        return updateSession(current, { ...session, status: 'CANCELLED', endedAt: new Date(now).toISOString(), failureReason: 'Cổng bận khi đến khung giờ sạc.' });
      }
      const started: ChargingSession = { ...session, status: 'CHARGING', startedAt: session.scheduledAt };
      const next = updateSession(current, started, 'CHARGING');
      return getChargingProgress(started, now) >= started.targetBatteryPercent ? finish(next, started, now, true).state : next;
    }, progressed);
}

function error(state: AppState, message: string): ChargingResult { return { state, error: message }; }

function reserve(state: AppState, command: Extract<ChargingCommand, { type: 'RESERVE' }>): ChargingResult {
  if (state.chargingSessions.some(session => session.userId === command.userId && isOpen(session))) return error(state, 'Xe cá nhân demo đã có một phiên sạc đang mở.');
  const hub = state.hubs.find(item => item.id === command.hubId);
  const port = state.chargingPorts.find(item => item.id === command.portId && item.hubId === command.hubId);
  if (!hub || hub.status !== 'ACTIVE') return error(state, 'Hub không khả dụng.');
  if (!port || port.status === 'OUT_OF_SERVICE') return error(state, 'Cổng sạc không khả dụng.');
  if (!command.scheduledAt && state.chargingSessions.some(session => session.portId === command.portId && session.status === 'SCHEDULED')) return error(state, 'Cổng sạc đã có lịch đặt trước. Vui lòng chọn cổng khác.');
  const start = command.scheduledAt ? Date.parse(command.scheduledAt) : command.now;
  if (command.scheduledAt) {
    const slot = new Date(start);
    if (!Number.isFinite(start) || start <= command.now || start > command.now + SCHEDULE_WINDOW_MS
      || slot.getHours() < CHARGING_OPEN_HOUR || slot.getHours() >= CHARGING_CLOSE_HOUR
      || slot.getMinutes() !== 0 || slot.getSeconds() !== 0 || slot.getMilliseconds() !== 0) return error(state, 'Khung giờ sạc không hợp lệ hoặc đã qua.');
  }
  if (!isChargingSlotAvailable(state, command.portId, start, start + CHARGING_SLOT_MS)) return error(state, 'Cổng sạc đã có lịch trùng khung giờ hoặc đang bận. Vui lòng chọn giờ/cổng khác.');
  const batteryPercent = getDemoBattery(state, command.userId);
  if (![80, 100].includes(command.targetBatteryPercent) || command.targetBatteryPercent <= batteryPercent) return error(state, 'Mức pin mục tiêu phải là 80% hoặc 100% và cao hơn pin hiện tại.');
  if (!command.sessionId || state.chargingSessions.some(session => session.id === command.sessionId)) return error(state, 'Mã phiên sạc không hợp lệ.');
  const session: ChargingSession = {
    id: command.sessionId, userId: command.userId, hubId: hub.id, portId: port.id,
    vehicleLabel: DEMO_VEHICLE_LABEL, batteryPercent, targetBatteryPercent: command.targetBatteryPercent,
    status: command.scheduledAt ? 'SCHEDULED' : 'RESERVED',
    createdAt: new Date(command.now).toISOString(), scheduledAt: command.scheduledAt,
    scheduledEndAt: command.scheduledAt ? new Date(start + CHARGING_SLOT_MS).toISOString() : undefined,
  };
  return {
    state: { ...state, chargingSessions: [...state.chargingSessions, session], chargingPorts: command.scheduledAt ? state.chargingPorts : state.chargingPorts.map(item => item.id === port.id ? { ...item, status: 'RESERVED' } : item) },
    session,
  };
}

function advance(state: AppState, command: Extract<ChargingCommand, { type: 'START' | 'CANCEL' | 'FINISH' | 'COMPLETE' }>): ChargingResult {
  const current = state;
  const session = current.chargingSessions.find(item => item.id === command.sessionId && item.userId === command.userId);
  if (!session) return error(current, 'Không tìm thấy phiên sạc thuộc tài khoản này.');
  const port = current.chargingPorts.find(item => item.id === session.portId && item.hubId === session.hubId);
  if (command.type === 'START') {
    if (session.status !== 'RESERVED' || port?.status !== 'RESERVED') return error(current, 'Phiên sạc không thể bắt đầu.');
    const started: ChargingSession = { ...session, status: 'CHARGING', startedAt: new Date(command.now).toISOString() };
    return { state: updateSession(current, started, 'CHARGING'), session: started };
  }
  if (command.type === 'CANCEL') {
    if (!['SCHEDULED', 'RESERVED'].includes(session.status) || (session.status === 'RESERVED' && port?.status !== 'RESERVED')) return error(current, 'Chỉ có thể hủy lịch/phiên chưa bắt đầu.');
    const cancelled: ChargingSession = { ...session, status: 'CANCELLED', endedAt: new Date(command.now).toISOString() };
    return { state: updateSession(current, cancelled, session.status === 'RESERVED' ? 'AVAILABLE' : undefined), session: cancelled };
  }
  if (session.status !== 'CHARGING' || port?.status !== 'CHARGING') return error(current, 'Phiên sạc không ở trạng thái đang sạc.');
  return finish(current, session, command.now, command.type === 'COMPLETE');
}

export function executeChargingCommand(state: AppState, command: ChargingCommand): ChargingResult {
  const current = syncChargingSessions(state, command.now);
  if (command.type === 'TICK') return { state: current };
  const user = current.demoUsers.find(item => item.id === command.userId);
  if (!user || user.status !== 'ACTIVE' || !['STUDENT', 'PERSONAL_OWNER'].includes(user.role)) return error(current, 'Tài khoản không có quyền sử dụng sạc demo.');
  return command.type === 'RESERVE' ? reserve(current, command) : advance(current, command);
}

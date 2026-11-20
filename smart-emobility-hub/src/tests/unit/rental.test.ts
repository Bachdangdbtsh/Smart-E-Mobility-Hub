import { describe, expect, it } from 'vitest';
import { createInitialState, loadAppState, saveAppState } from '../../store/persistence';
import { executeRentalCommand, expireReservations, generatePasscode, RESERVATION_DURATION_MS } from '../../services/rentalService';
import type { AppState } from '../../types/models';

const now = Date.parse('2026-11-19T08:00:00.000Z');
const reserve = (state: AppState, id = 'rental-1') => executeRentalCommand(state, {
  type: 'RESERVE', userId: 'student-1', vehicleId: 'vehicle-1', returnHubId: 'ktx-a', rentalId: id, passcode: '04217', now,
});

describe('rental lifecycle', () => {
  it('issues a five-digit code at booking and atomically holds vehicle and return slot', () => {
    expect(generatePasscode(4217)).toBe('04217');
    const seed = createInitialState();
    const result = reserve(seed);
    expect(result.error).toBeUndefined();
    expect(result.rental).toMatchObject({ pickupPasscode: '04217', status: 'RESERVED', failedPasscodeAttempts: 0, unlockBlocked: false });
    expect(Date.parse(result.rental!.expiresAt) - now).toBe(RESERVATION_DURATION_MS);
    expect(result.state.vehicles.find(item => item.id === 'vehicle-1')?.status).toBe('RESERVED');
    expect(result.state.parkingUsageByHub['ktx-a'].reservedParkingSlots).toBe(seed.parkingUsageByHub['ktx-a'].reservedParkingSlots + 1);
    expect(seed.rentals).toHaveLength(0);
    expect(reserve(result.state, 'rental-2').state).toBe(result.state);
  });

  it('rejects unavailable vehicle, low battery, full return Hub, and second open rental', () => {
    const seed = createInitialState();
    const lowBattery = structuredClone(seed);
    lowBattery.vehicles[0].batteryPercent = 19;
    expect(reserve(lowBattery).error).toMatch(/pin dưới 20/);
    const full = structuredClone(seed);
    full.parkingUsageByHub['ktx-a'].occupiedParkingSlots = full.hubs.find(hub => hub.id === 'ktx-a')!.totalParkingSlots;
    expect(reserve(full).error).toMatch(/hết chỗ/);
    const first = reserve(seed).state;
    const second = executeRentalCommand(first, { type: 'RESERVE', userId: 'student-1', vehicleId: 'vehicle-2', returnHubId: 'khtn', rentalId: 'rental-2', passcode: '99999', now: now + 1 });
    expect(second.error).toMatch(/đang mở/);
    expect(second.state).toBe(first);
  });

  it('reserves one return slot at a newer Hub using its current parking usage', () => {
    const seed = createInitialState();
    const target = seed.hubs.find(hub => hub.id === 'cntt');
    expect(target).toBeDefined();
    const booked = executeRentalCommand(seed, { type: 'RESERVE', userId: 'student-1', vehicleId: 'vehicle-1', returnHubId: 'cntt', rentalId: 'rental-cntt', passcode: '00123', now });
    expect(booked.error).toBeUndefined();
    expect(booked.state.parkingUsageByHub.cntt).toEqual({
      occupiedParkingSlots: seed.parkingUsageByHub.cntt.occupiedParkingSlots,
      reservedParkingSlots: seed.parkingUsageByHub.cntt.reservedParkingSlots + 1,
    });
  });

  it('requires the owner, vehicle and correct code; blocks after five wrong attempts', () => {
    let current = reserve(createInitialState()).state;
    const base = { type: 'UNLOCK' as const, userId: 'student-1', rentalId: 'rental-1', vehicleId: 'vehicle-1', now: now + 1000 };
    expect(executeRentalCommand(current, { ...base, userId: 'owner-1', passcode: '04217' }).error).toMatch(/không có quyền/);
    current = { ...current, demoUsers: [...current.demoUsers, { id: 'student-2', name: 'Sinh viên khác', email: 'other@hcmut.edu.vn', role: 'STUDENT', status: 'ACTIVE' }] };
    expect(executeRentalCommand(current, { ...base, userId: 'student-2', passcode: '04217' }).error).toMatch(/không tìm thấy lượt thuê/i);
    expect(executeRentalCommand(current, { ...base, vehicleId: 'vehicle-2', passcode: '04217' }).error).toMatch(/không khớp/);
    for (let index = 0; index < 5; index++) {
      const attempt = executeRentalCommand(current, { ...base, passcode: '00000' });
      expect(attempt.error).toBeDefined();
      current = attempt.state;
    }
    expect(current.rentals[0]).toMatchObject({ failedPasscodeAttempts: 5, unlockBlocked: true, status: 'RESERVED' });
    expect(current.vehicles[0].status).toBe('RESERVED');
    expect(executeRentalCommand(current, { ...base, passcode: '04217' }).error).toMatch(/Đã khóa/);
  });

  it('persists passcode and failed attempts across reload', () => {
    const reserved = reserve(createInitialState()).state;
    const wrong = executeRentalCommand(reserved, { type: 'UNLOCK', userId: 'student-1', rentalId: 'rental-1', vehicleId: 'vehicle-1', passcode: '99999', now: now + 1000 }).state;
    saveAppState(wrong);
    expect(loadAppState().state.rentals[0]).toMatchObject({ pickupPasscode: '04217', failedPasscodeAttempts: 1, status: 'RESERVED' });
  });

  it('simulates hardware failure without changing counters, then unlocks and returns once', () => {
    const reserved = reserve(createInitialState()).state;
    const unlockCommand = { type: 'UNLOCK' as const, userId: 'student-1', rentalId: 'rental-1', vehicleId: 'vehicle-1', passcode: '04217', now: now + 1000 };
    const failure = executeRentalCommand(reserved, { ...unlockCommand, simulateFailure: true });
    expect(failure.state).toBe(reserved);
    expect(failure.error).toMatch(/Không thể mở khóa/);
    const unlocked = executeRentalCommand(reserved, unlockCommand);
    expect(unlocked.rental?.status).toBe('ACTIVE');
    expect(unlocked.state.vehicles[0]).toMatchObject({ status: 'IN_USE', currentHubId: null });
    expect(unlocked.state.parkingUsageByHub.metro.occupiedParkingSlots).toBe(reserved.parkingUsageByHub.metro.occupiedParkingSlots - 1);
    const returned = executeRentalCommand(unlocked.state, { type: 'RETURN', userId: 'student-1', rentalId: 'rental-1', returnHubId: 'ktx-a', batteryPercent: 58, condition: 'NORMAL', note: '', now: now + 3000 });
    expect(returned.rental).toMatchObject({ status: 'COMPLETED', batteryAtReturn: 58 });
    expect(returned.state.vehicles[0]).toMatchObject({ status: 'AVAILABLE', currentHubId: 'ktx-a', batteryPercent: 58 });
    expect(returned.state.parkingUsageByHub['ktx-a'].reservedParkingSlots).toBe(0);
    expect(returned.state.parkingUsageByHub['ktx-a'].occupiedParkingSlots).toBe(reserved.parkingUsageByHub['ktx-a'].occupiedParkingSlots + 1);
    const repeated = executeRentalCommand(returned.state, { type: 'RETURN', userId: 'student-1', rentalId: 'rental-1', returnHubId: 'ktx-a', batteryPercent: 50, condition: 'NORMAL', note: '', now: now + 4000 });
    expect(repeated.state).toBe(returned.state);
  });

  it('rejects invalid return location and battery without mutating the active rental', () => {
    const reserved = reserve(createInitialState()).state;
    const active = executeRentalCommand(reserved, { type: 'UNLOCK', userId: 'student-1', rentalId: 'rental-1', vehicleId: 'vehicle-1', passcode: '04217', now: now + 1000 }).state;
    const base = { type: 'RETURN' as const, userId: 'student-1', rentalId: 'rental-1', returnHubId: 'ktx-a', batteryPercent: 80, condition: 'NORMAL' as const, note: '', now: now + 2000 };
    expect(executeRentalCommand(active, { ...base, returnHubId: 'metro' }).state).toBe(active);
    expect(executeRentalCommand(active, { ...base, batteryPercent: 101 }).state).toBe(active);
    expect(active.parkingUsageByHub['ktx-a'].reservedParkingSlots).toBe(1);
  });

  it('releases held resources on cancellation or expiration; a low battery return needs maintenance', () => {
    const reserved = reserve(createInitialState()).state;
    const cancelled = executeRentalCommand(reserved, { type: 'CANCEL', userId: 'student-1', rentalId: 'rental-1', now: now + 1000 }).state;
    expect(cancelled.rentals[0].status).toBe('CANCELLED');
    expect(cancelled.vehicles[0].status).toBe('AVAILABLE');
    expect(cancelled.parkingUsageByHub['ktx-a'].reservedParkingSlots).toBe(0);
    expect(executeRentalCommand(cancelled, { type: 'UNLOCK', userId: 'student-1', rentalId: 'rental-1', vehicleId: 'vehicle-1', passcode: '04217', now: now + 2000 }).error).toMatch(/không còn hiệu lực/);
    const expired = expireReservations(reserved, now + RESERVATION_DURATION_MS);
    expect(expired.rentals[0].status).toBe('EXPIRED');
    expect(expired.vehicles[0].status).toBe('AVAILABLE');
    expect(expired.parkingUsageByHub['ktx-a'].reservedParkingSlots).toBe(0);
    const unlocked = executeRentalCommand(reserved, { type: 'UNLOCK', userId: 'student-1', rentalId: 'rental-1', vehicleId: 'vehicle-1', passcode: '04217', now: now + 1000 }).state;
    const low = executeRentalCommand(unlocked, { type: 'RETURN', userId: 'student-1', rentalId: 'rental-1', returnHubId: 'ktx-a', batteryPercent: 12, condition: 'NORMAL', note: '', now: now + 2000 });
    expect(low.state.vehicles[0].status).toBe('MAINTENANCE');
    expect(low.rental?.conditionNote).toMatch(/Cần sạc\/kiểm tra/);
  });
});

import type { AppState, ParkingUsage, Rental, Vehicle } from '../types/models';

export const RESERVATION_DURATION_MS = 15 * 60 * 1000;
export const MAX_PASSCODE_ATTEMPTS = 5;

type At = { now: number };
export type RentalCommand =
  | (At & { type: 'RESERVE'; userId: string; vehicleId: string; returnHubId: string; rentalId: string; passcode: string })
  | (At & { type: 'UNLOCK'; userId: string; rentalId: string; vehicleId: string; passcode: string; simulateFailure?: boolean })
  | (At & { type: 'CANCEL'; userId: string; rentalId: string })
  | (At & { type: 'RETURN'; userId: string; rentalId: string; returnHubId: string; batteryPercent: number; condition: 'NORMAL' | 'ISSUE'; note: string })
  | (At & { type: 'EXPIRE' });

export type RentalResult = { state: AppState; rental?: Rental; error?: string };

export function generatePasscode(randomValue = crypto.getRandomValues(new Uint32Array(1))[0]): string {
  return String(randomValue % 100_000).padStart(5, '0');
}

export function generateRentalId(): string {
  return `rental-${crypto.randomUUID()}`;
}

export function remainingReservationMs(rental: Rental, now = Date.now()): number {
  return Math.max(0, Date.parse(rental.expiresAt) - now);
}

function updateRental(state: AppState, rental: Rental): AppState {
  return { ...state, rentals: state.rentals.map(item => item.id === rental.id ? rental : item) };
}

function updateVehicle(state: AppState, vehicle: Vehicle): AppState {
  return { ...state, vehicles: state.vehicles.map(item => item.id === vehicle.id ? vehicle : item) };
}

function updateParking(state: AppState, hubId: string, usage: ParkingUsage): AppState {
  return { ...state, parkingUsageByHub: { ...state.parkingUsageByHub, [hubId]: usage } };
}

function releaseReservation(state: AppState, rental: Rental, status: 'CANCELLED' | 'EXPIRED'): AppState {
  const vehicle = state.vehicles.find(item => item.id === rental.vehicleId);
  const usage = state.parkingUsageByHub[rental.returnHubId];
  let next = updateRental(state, { ...rental, status });
  if (vehicle?.status === 'RESERVED' && vehicle.currentHubId === rental.pickupHubId) {
    next = updateVehicle(next, { ...vehicle, status: 'AVAILABLE' });
  }
  if (usage) next = updateParking(next, rental.returnHubId, { ...usage, reservedParkingSlots: Math.max(0, usage.reservedParkingSlots - 1) });
  return next;
}

export function expireReservations(state: AppState, now = Date.now()): AppState {
  return state.rentals.reduce((next, item) => {
    if (item.status !== 'RESERVED' || remainingReservationMs(item, now) > 0) return next;
    const current = next.rentals.find(rental => rental.id === item.id);
    return current ? releaseReservation(next, current, 'EXPIRED') : next;
  }, state);
}

function error(state: AppState, message: string): RentalResult { return { state, error: message }; }

function ownerRental(state: AppState, userId: string, rentalId: string): Rental | undefined {
  return state.rentals.find(item => item.id === rentalId && item.userId === userId);
}

function validStudent(state: AppState, userId: string): boolean {
  return state.demoUsers.some(user => user.id === userId && user.role === 'STUDENT' && user.status === 'ACTIVE');
}

function reserve(state: AppState, command: Extract<RentalCommand, { type: 'RESERVE' }>): RentalResult {
  if (!validStudent(state, command.userId)) return error(state, 'Chỉ tài khoản Sinh viên đang hoạt động được đặt xe.');
  if (state.rentals.some(rental => rental.userId === command.userId && ['RESERVED', 'ACTIVE'].includes(rental.status))) return error(state, 'Bạn đã có một lượt thuê đang mở.');
  const vehicle = state.vehicles.find(item => item.id === command.vehicleId);
  if (!vehicle || vehicle.status !== 'AVAILABLE' || vehicle.batteryPercent < 20 || !vehicle.currentHubId) return error(state, 'Xe không còn khả dụng hoặc pin dưới 20%.');
  const pickup = state.hubs.find(hub => hub.id === vehicle.currentHubId);
  const dropoff = state.hubs.find(hub => hub.id === command.returnHubId);
  const usage = state.parkingUsageByHub[command.returnHubId] ?? { occupiedParkingSlots: 0, reservedParkingSlots: 0 };
  if (!pickup || pickup.status !== 'ACTIVE') return error(state, 'Hub nhận xe không hoạt động.');
  if (!dropoff || dropoff.status !== 'ACTIVE') return error(state, 'Hub trả xe không khả dụng.');
  if (usage.occupiedParkingSlots + usage.reservedParkingSlots >= dropoff.totalParkingSlots) return error(state, 'Hub trả xe đã hết chỗ đỗ.');
  if (!/^\d{5}$/.test(command.passcode) || !command.rentalId || state.rentals.some(item => item.id === command.rentalId)) return error(state, 'Không thể tạo mã đặt xe hợp lệ.');
  const rental: Rental = {
    id: command.rentalId, userId: command.userId, vehicleId: vehicle.id,
    pickupHubId: pickup.id, returnHubId: dropoff.id, status: 'RESERVED',
    reservedAt: new Date(command.now).toISOString(), expiresAt: new Date(command.now + RESERVATION_DURATION_MS).toISOString(),
    pickupPasscode: command.passcode, failedPasscodeAttempts: 0, unlockBlocked: false,
  };
  let next = { ...state, rentals: [...state.rentals, rental] };
  next = updateVehicle(next, { ...vehicle, status: 'RESERVED' });
  next = updateParking(next, dropoff.id, { ...usage, reservedParkingSlots: usage.reservedParkingSlots + 1 });
  return { state: next, rental };
}

function unlock(state: AppState, command: Extract<RentalCommand, { type: 'UNLOCK' }>): RentalResult {
  if (!validStudent(state, command.userId)) return error(state, 'Tài khoản không có quyền nhận xe.');
  const rental = ownerRental(state, command.userId, command.rentalId);
  if (!rental) return error(state, 'Không tìm thấy lượt thuê thuộc tài khoản này.');
  if (rental.status !== 'RESERVED' || remainingReservationMs(rental, command.now) <= 0) return error(state, 'Lượt đặt đã hết hạn hoặc không còn hiệu lực.');
  if (rental.unlockBlocked) return error(state, 'Đã khóa chức năng mở xe. Vui lòng liên hệ Operator tại Hub.');
  const vehicle = state.vehicles.find(item => item.id === command.vehicleId);
  if (rental.vehicleId !== command.vehicleId || vehicle?.status !== 'RESERVED' || vehicle.currentHubId !== rental.pickupHubId) return error(state, 'Xe nhận không khớp với lượt đặt này.');
  if (!/^\d{5}$/.test(command.passcode)) return error(state, 'Vui lòng nhập đúng 5 chữ số của mã passcode.');
  if (rental.pickupPasscode !== command.passcode) {
    const attempts = rental.failedPasscodeAttempts + 1;
    const blocked = attempts >= MAX_PASSCODE_ATTEMPTS;
    const next = updateRental(state, { ...rental, failedPasscodeAttempts: attempts, unlockBlocked: blocked });
    return error(next, blocked ? 'Đã khóa chức năng mở xe. Vui lòng liên hệ Operator tại Hub.' : `Mã passcode không chính xác (còn ${MAX_PASSCODE_ATTEMPTS - attempts} lượt thử).`);
  }
  if (command.simulateFailure) return error(state, 'Không thể mở khóa xe, liên hệ Operator tại Hub.');
  const pickupUsage = state.parkingUsageByHub[rental.pickupHubId];
  const returnUsage = state.parkingUsageByHub[rental.returnHubId];
  if (!pickupUsage || pickupUsage.occupiedParkingSlots < 1 || !returnUsage || returnUsage.reservedParkingSlots < 1) return error(state, 'Dữ liệu chỗ đỗ không nhất quán. Vui lòng khôi phục dữ liệu demo.');
  const timestamp = new Date(command.now).toISOString();
  let next = updateRental(state, { ...rental, status: 'ACTIVE', unlockedAt: timestamp, pickedUpAt: timestamp, batteryAtPickup: vehicle.batteryPercent });
  next = updateVehicle(next, { ...vehicle, status: 'IN_USE', currentHubId: null });
  next = updateParking(next, rental.pickupHubId, { ...pickupUsage, occupiedParkingSlots: pickupUsage.occupiedParkingSlots - 1 });
  return { state: next, rental: next.rentals.find(item => item.id === rental.id) };
}

function cancel(state: AppState, command: Extract<RentalCommand, { type: 'CANCEL' }>): RentalResult {
  if (!validStudent(state, command.userId)) return error(state, 'Tài khoản không có quyền hủy lượt đặt xe.');
  const rental = ownerRental(state, command.userId, command.rentalId);
  if (!rental) return error(state, 'Không tìm thấy lượt thuê thuộc tài khoản này.');
  if (rental.status !== 'RESERVED') return error(state, 'Chỉ có thể hủy lượt đặt xe chưa nhận.');
  const vehicle = state.vehicles.find(item => item.id === rental.vehicleId);
  const usage = state.parkingUsageByHub[rental.returnHubId];
  if (vehicle?.status !== 'RESERVED' || !usage || usage.reservedParkingSlots < 1) return error(state, 'Dữ liệu lượt đặt không nhất quán.');
  const next = releaseReservation(state, rental, 'CANCELLED');
  return { state: next, rental: next.rentals.find(item => item.id === rental.id) };
}

function returnVehicle(state: AppState, command: Extract<RentalCommand, { type: 'RETURN' }>): RentalResult {
  if (!validStudent(state, command.userId)) return error(state, 'Tài khoản không có quyền trả xe.');
  const rental = ownerRental(state, command.userId, command.rentalId);
  if (!rental) return error(state, 'Không tìm thấy lượt thuê thuộc tài khoản này.');
  if (rental.status !== 'ACTIVE') return error(state, 'Lượt thuê không ở trạng thái có thể trả.');
  const vehicle = state.vehicles.find(item => item.id === rental.vehicleId);
  const hub = state.hubs.find(item => item.id === rental.returnHubId);
  const usage = state.parkingUsageByHub[rental.returnHubId];
  if (!hub || hub.status !== 'ACTIVE' || command.returnHubId !== hub.id || !usage || usage.reservedParkingSlots < 1 || usage.occupiedParkingSlots >= hub.totalParkingSlots) return error(state, 'Hub trả xe hoặc chỗ đỗ đã giữ không hợp lệ.');
  if (vehicle?.status !== 'IN_USE' || vehicle.currentHubId !== null) return error(state, 'Trạng thái xe không hợp lệ để trả.');
  if (!Number.isInteger(command.batteryPercent) || command.batteryPercent < 0 || command.batteryPercent > (rental.batteryAtPickup ?? -1)) return error(state, 'Mức pin khi trả phải từ 0 đến mức pin lúc nhận.');
  if (!['NORMAL', 'ISSUE'].includes(command.condition)) return error(state, 'Vui lòng chọn tình trạng xe hợp lệ.');
  const needsCheck = command.condition === 'ISSUE' || command.batteryPercent < 20;
  const conditionNote = [command.condition === 'ISSUE' ? 'Có sự cố' : 'Bình thường', command.note.trim(), command.batteryPercent < 20 ? 'Cần sạc/kiểm tra' : ''].filter(Boolean).join(' · ');
  let next = updateRental(state, { ...rental, status: 'COMPLETED', returnedAt: new Date(command.now).toISOString(), batteryAtReturn: command.batteryPercent, conditionNote });
  next = updateVehicle(next, { ...vehicle, status: needsCheck ? 'MAINTENANCE' : 'AVAILABLE', currentHubId: hub.id, batteryPercent: command.batteryPercent });
  next = updateParking(next, hub.id, { occupiedParkingSlots: usage.occupiedParkingSlots + 1, reservedParkingSlots: usage.reservedParkingSlots - 1 });
  return { state: next, rental: next.rentals.find(item => item.id === rental.id) };
}

export function executeRentalCommand(state: AppState, command: RentalCommand): RentalResult {
  const current = expireReservations(state, command.now);
  switch (command.type) {
    case 'RESERVE': return reserve(current, command);
    case 'UNLOCK': return unlock(current, command);
    case 'CANCEL': return cancel(current, command);
    case 'RETURN': return returnVehicle(current, command);
    case 'EXPIRE': return { state: current };
  }
}

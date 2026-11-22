export type Role = 'STUDENT' | 'PERSONAL_OWNER' | 'OPERATOR';
export type VehicleStatus = 'AVAILABLE' | 'RESERVED' | 'IN_USE' | 'CHARGING' | 'MAINTENANCE';
export type RentalStatus = 'RESERVED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED' | 'EXPIRED';
export type ChargingPortStatus = 'AVAILABLE' | 'RESERVED' | 'CHARGING' | 'OUT_OF_SERVICE';
export type ChargingStatus = 'SCHEDULED' | 'RESERVED' | 'CHARGING' | 'COMPLETED' | 'CANCELLED';

export interface Hub { id: string; name: string; description: string; mapX: number; mapY: number; lat?: number; lng?: number; totalParkingSlots: number; status: 'ACTIVE' | 'INACTIVE' }
export interface Vehicle { id: string; code: string; type: 'E_BIKE' | 'E_SCOOTER'; batteryPercent: number; status: VehicleStatus; currentHubId: string | null }
export interface ChargingPort { id: string; hubId: string; code: string; type: 'STANDARD' | 'FAST'; status: ChargingPortStatus }
export interface Rental { id: string; userId: string; vehicleId: string; pickupHubId: string; returnHubId: string; status: RentalStatus; reservedAt: string; expiresAt: string; pickedUpAt?: string; returnedAt?: string; batteryAtPickup?: number; batteryAtReturn?: number; conditionNote?: string; pickupPasscode: string; failedPasscodeAttempts: number; unlockBlocked: boolean; unlockedAt?: string }
export interface DemoUser { id: string; name: string; email: string; demoPassword?: string; role: Role; status: 'ACTIVE' | 'LOCKED' }
export interface AuthSession { userId: string; role: Role; loginAt: string; expiresAt: string; rememberMe: boolean }
export interface ChargingSession { id: string; userId: string; hubId: string; portId: string; vehicleLabel: string; batteryPercent: number; targetBatteryPercent: number; status: ChargingStatus; createdAt: string; scheduledAt?: string; scheduledEndAt?: string; startedAt?: string; endedAt?: string; failureReason?: string }
export interface ParkingUsage { occupiedParkingSlots: number; reservedParkingSlots: number }
export interface Violation { id: string; action: string; message: string; fee: number; createdAt: string }
export interface AppState { schemaVersion: number; hubs: Hub[]; vehicles: Vehicle[]; chargingPorts: ChargingPort[]; rentals: Rental[]; chargingSessions: ChargingSession[]; parkingUsageByHub: Record<string, ParkingUsage>; demoUsers: DemoUser[]; totalViolationFee?: number; violationLog?: Violation[] }
export interface RouteNode { id: string; name: string; x: number; y: number; hubId?: string }
export interface RouteEdge { from: string; to: string; distanceMeters: number; bidirectional: boolean }

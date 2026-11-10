import type { Hub, ParkingUsage } from '../types/models';

export const demoHubs: Hub[] = [
  { id: 'metro', name: 'Ga Metro ĐHQG', description: 'Điểm trung chuyển chính của khu đô thị ĐHQG-HCM.', mapX: 16, mapY: 55, totalParkingSlots: 40, status: 'ACTIVE' },
  { id: 'bach-khoa', name: 'Trường ĐH Bách khoa', description: 'Hub gần khu giảng đường Bách khoa.', mapX: 42, mapY: 31, totalParkingSlots: 18, status: 'ACTIVE' },
  { id: 'ktx-a', name: 'Ký túc xá Khu A', description: 'Hub phục vụ sinh viên Khu A.', mapX: 67, mapY: 20, totalParkingSlots: 16, status: 'ACTIVE' },
  { id: 'thu-vien', name: 'Thư viện Trung tâm', description: 'Hub cạnh thư viện và khu học tập.', mapX: 52, mapY: 56, totalParkingSlots: 20, status: 'ACTIVE' },
  { id: 'khtn', name: 'Trường ĐH Khoa học Tự nhiên', description: 'Hub gần cổng trường Khoa học Tự nhiên.', mapX: 78, mapY: 61, totalParkingSlots: 18, status: 'ACTIVE' },
  { id: 'ktx-b', name: 'Ký túc xá Khu B', description: 'Hub phục vụ sinh viên Khu B.', mapX: 58, mapY: 84, totalParkingSlots: 14, status: 'ACTIVE' },
];

export const demoParkingUsage: Record<string, ParkingUsage> = {
  metro: { occupiedParkingSlots: 36, reservedParkingSlots: 1 },
  'bach-khoa': { occupiedParkingSlots: 10, reservedParkingSlots: 1 },
  'ktx-a': { occupiedParkingSlots: 9, reservedParkingSlots: 0 },
  'thu-vien': { occupiedParkingSlots: 12, reservedParkingSlots: 1 },
  khtn: { occupiedParkingSlots: 10, reservedParkingSlots: 0 },
  'ktx-b': { occupiedParkingSlots: 8, reservedParkingSlots: 0 },
};

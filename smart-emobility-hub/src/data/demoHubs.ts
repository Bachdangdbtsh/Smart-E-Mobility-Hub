import type { Hub, ParkingUsage } from '../types/models';

export const demoHubs: Hub[] = [
  { 
    id: 'metro', 
    name: 'Ga Metro ĐHQG', 
    description: 'Điểm trung chuyển chính của khu đô thị ĐHQG-HCM.', 
    mapX: 16, mapY: 55, lat: 10.866311524214906, lng: 106.80117826871762, 
    totalParkingSlots: 60, 
    status: 'ACTIVE' 
  },

  { 
    id: 'bach-khoa', 
    name: 'Trường ĐH Bách khoa', 
    description: 'Hub gần toà H3 trường ĐH Bách khoa.', 
    mapX: 42, mapY: 31, lat: 10.88127215036173, lng: 106.8055176692219, 
    totalParkingSlots: 18, 
    status: 'ACTIVE' 
  },

  { 
    id: 'khtn', 
    name: 'Trường ĐH Khoa học Tự nhiên', 
    description: 'Hub gần dãy 5E trường ĐH Khoa học Tự nhiên.', 
    mapX: 78, mapY: 61, lat: 10.875313225374489, lng: 106.79817948879293, 
    totalParkingSlots: 18, 
    status: 'ACTIVE' 
  },

  { 
    id: 'cntt', 
    name: 'Trường ĐH Công nghệ Thông tin', 
    description: 'Hub gần cổng A Trường ĐH Công nghệ Thông tin.', 
    mapX: 52, mapY: 56, lat: 10.870507348204892, lng: 106.80209993346108,
    totalParkingSlots: 20, 
    status: 'ACTIVE' 
  },

  { 
    id: 'khxhnv-a', 
    name: 'Cổng A Trường ĐH Khoa học Xã hội và Nhân văn', 
    description: 'Hub gần cổng A Trường ĐH Khoa học Xã hội và Nhân văn.', 
    mapX: 52, mapY: 56, lat: 10.873470539551285, lng: 106.80171276541668,  
    totalParkingSlots: 20, 
    status: 'ACTIVE' 
  },

  { 
    id: 'khxhnv-c', 
    name: 'Cổng C Trường ĐH Khoa học Xã hội và Nhân văn', 
    description: 'Hub gần cổng C Trường ĐH Khoa học Xã hội và Nhân văn.', 
    mapX: 52, mapY: 56, lat: 10.870165115610265, lng: 106.79890386632509,
    totalParkingSlots: 20, 
    status: 'ACTIVE' 
  },

  { 
    id: 'khsk', 
    name: 'Trường ĐH Khoa học Sức khoẻ', 
    description: 'Hub gần toà Y.A1 Trường ĐH Khoa học Sức khoẻ.', 
    mapX: 52, mapY: 56, lat: 10.888093895130742, lng: 106.79802369656058,
    totalParkingSlots: 20, 
    status: 'ACTIVE' 
  },

  { 
    id: 'dhqt', 
    name: 'Trường ĐH Quốc tế', 
    description: 'Hub gần Trường ĐH Quốc tế.', 
    mapX: 52, mapY: 56, lat: 10.877659683020926, lng: 106.80217123909905,
    totalParkingSlots: 20, 
    status: 'ACTIVE' 
  },

  { 
    id: 'ptnk', 
    name: 'Trường Phổ thông Năng Khiếu', 
    description: 'Hub gần Trường Phổ thông Năng khiếu.', 
    mapX: 52, mapY: 56, lat: 10.878188896254212, lng: 106.7984549937132,
    totalParkingSlots: 20, 
    status: 'ACTIVE' 
  },

  { 
    id: 'ktx-a', 
    name: 'Ký túc xá Khu A', 
    description: 'Hub phục vụ sinh viên KTX Khu A.', 
    mapX: 67, mapY: 20, lat: 10.87826802979468, lng: 106.8062977262595, 
    totalParkingSlots: 16, 
    status: 'ACTIVE' 
  },

  { 
    id: 'ktx-b', 
    name: 'Ký túc xá Khu B', 
    description: 'Hub phục vụ sinh viên KTX Khu B.', 
    mapX: 58, mapY: 84, lat: 10.88231524660921, lng: 106.78249707346163, 
    totalParkingSlots: 14, 
    status: 'ACTIVE' 
  },

  { 
    id: 'thu-vien', 
    name: 'Nhà điều hành ĐHQG TpHCM', 
    description: 'Hub gần nhà Điều hành và Thư viện ĐHQG.', 
    mapX: 52, mapY: 56, lat: 10.867975907583334, lng: 106.79524261931323, 
    totalParkingSlots: 20, 
    status: 'ACTIVE' 
  },
];

export const demoParkingUsage: Record<string, ParkingUsage> = {
  metro: { occupiedParkingSlots: 36, reservedParkingSlots: 1 },
  'bach-khoa': { occupiedParkingSlots: 10, reservedParkingSlots: 1 },
  'ktx-a': { occupiedParkingSlots: 15, reservedParkingSlots: 0 },
  'thu-vien': { occupiedParkingSlots: 12, reservedParkingSlots: 1 },
  'khtn': { occupiedParkingSlots: 10, reservedParkingSlots: 0 },
  'ktx-b': { occupiedParkingSlots: 8, reservedParkingSlots: 0 },
  'cntt': {occupiedParkingSlots: 7, reservedParkingSlots: 4},
  'khxhnv-a': {occupiedParkingSlots: 10, reservedParkingSlots: 3},
  'khxhnv-c': {occupiedParkingSlots: 5, reservedParkingSlots: 5},
  'khsk': {occupiedParkingSlots: 3, reservedParkingSlots: 5},
  'ptnk': {occupiedParkingSlots: 5, reservedParkingSlots: 7}
};

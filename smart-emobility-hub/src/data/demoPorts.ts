import type { ChargingPort } from '../types/models';

const hubIds = ['metro', 'bach-khoa', 'ktx-a', 'thu-vien', 'khtn', 'ktx-b', 'cntt', 'khxhnv-a', 'khxhnv-c', 'khsk', 'dhqt', 'ptnk'];
export const demoPorts: ChargingPort[] = hubIds.flatMap((hubId, hubIndex) =>
  Array.from({ length: hubIndex === 0 ? 6 : 3 }, (_, index) => ({
    id: `${hubId}-port-${index + 1}`,
    hubId,
    code: `${hubId.toUpperCase()}-P${index + 1}`,
    type: index === 0 ? 'FAST' as const : 'STANDARD' as const,
    status: hubIndex === 0 && index === 5 ? 'OUT_OF_SERVICE' as const : 'AVAILABLE' as const,
  })),
);

import type { DemoUser } from '../types/models';

export const demoUsers: DemoUser[] = [
  { id: 'student-1', name: 'Nguyễn Minh Anh', email: 'student@hcmut.edu.vn', demoPassword: 'Demo123!', role: 'STUDENT', status: 'ACTIVE' },
  { id: 'owner-1', name: 'Trần Bảo Ngọc', email: 'owner@example.com', demoPassword: 'Demo123!', role: 'PERSONAL_OWNER', status: 'ACTIVE' },
  { id: 'operator-1', name: 'Lê Hoàng Nam', email: 'operator@example.com', demoPassword: 'Demo123!', role: 'OPERATOR', status: 'ACTIVE' },
  { id: 'locked-1', name: 'Tài khoản bị khóa', email: 'locked@hcmut.edu.vn', demoPassword: 'Demo123!', role: 'STUDENT', status: 'LOCKED' },
];

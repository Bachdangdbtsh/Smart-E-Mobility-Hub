// Miền minh họa cho prototype; cần đối chiếu trước khi sử dụng ngoài demo.
export const allowedVnuDomains = ['hcmut.edu.vn', 'hcmus.edu.vn', 'uit.edu.vn', 'uel.edu.vn', 'hcmiu.edu.vn', 'vnuhcm.edu.vn'];

export const demoGoogleAccounts = [
  { email: 'student@hcmut.edu.vn', label: 'Sinh viên đã có tài khoản' },
  { email: 'owner@example.com', label: 'Chủ xe đã có tài khoản' },
  { email: 'operator@example.com', label: 'Người vận hành đã được cấp quyền' },
  { email: 'new.student@hcmus.edu.vn', label: 'Sinh viên mới thuộc miền minh họa' },
  { email: 'locked@hcmut.edu.vn', label: 'Tài khoản bị khóa' },
  { email: 'outside@gmail.com', label: 'Email ngoài miền minh họa' },
] as const;

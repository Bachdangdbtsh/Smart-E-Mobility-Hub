# Smart E-Mobility Hub — Phase 1

Prototype frontend-only theo [đặc tả MVP](../SMART_EMOBILITY_HUB_MVP_SPEC_CI_UPDATED.md). Không có backend, database, OAuth hoặc kết nối xe/trạm sạc thật. Tất cả số liệu Hub, xe, pin, cổng sạc và vị trí đều là dữ liệu minh họa.

## Chạy ứng dụng

Yêu cầu Node.js 22. Trên Windows PowerShell, nếu `npm` bị Execution Policy chặn, dùng `npm.cmd`.

```bash
npm ci
npm run dev
```

Mở URL Vite in ra (mặc định `http://localhost:5173`). Phase 1 có trang chủ minh họa, form đăng nhập, chọn tài khoản Google giả lập, phân quyền route, đăng xuất và khôi phục seed. Các trang lộ trình, Hub chi tiết, thuê xe, sạc và cảnh báo hiện là màn hình ghi rõ phase dự kiến; nghiệp vụ của chúng chưa được triển khai.

## Tài khoản minh họa

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Sinh viên | `student@hcmut.edu.vn` | `Demo123!` |
| Chủ xe cá nhân | `owner@example.com` | `Demo123!` |
| Người vận hành | `operator@example.com` | `Demo123!` |
| Tài khoản bị khóa | `locked@hcmut.edu.vn` | `Demo123!` |

Email/mật khẩu so khớp với seed trong TypeScript, không phải xác thực thật. Google mô phỏng cho chọn các email đã định sẵn. Email đã tồn tại giữ nguyên role và trạng thái; email mới chỉ được tạo thành Sinh viên nếu domain khớp danh sách minh họa trong `src/data/demoGoogleAccounts.ts`. Danh sách này cần đối chiếu trước khi dùng ngoài demo.

Phiên mặc định kéo dài 2 giờ và nằm trong `sessionStorage`; chọn **Ghi nhớ đăng nhập** tạo phiên 7 ngày trong `localStorage`. Cả hai được kiểm tra thời hạn khi tải trang và chuyển route. Đăng xuất chỉ xóa phiên, giữ dữ liệu giao dịch. Dữ liệu ứng dụng lưu tại key `smart-hub-mvp:v2` và có thể khôi phục từ seed bằng nút ở chân trang sau xác nhận. Prototype không bảo đảm đồng bộ giữa nhiều tab hoặc thiết bị và không bảo vệ khỏi việc sửa localStorage.

## Kiểm tra cục bộ và CI

```bash
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration
npm run test:coverage
npm run build
```

Coverage xuất trong `coverage/` (mở `coverage/index.html` để xem). Phase 1 chỉ theo dõi coverage, chưa đặt ngưỡng chặn. `eslint.config.js` bật ESLint, React Hooks và SonarJS để kiểm tra code smell. Workflow `.github/workflows/ci.yml` chạy `npm ci`, lint, typecheck, unit test, integration test và build khi push hoặc mở PR vào `main`. Nếu job đỏ, mở log của bước lỗi trong GitHub Actions, chạy lại đúng lệnh ở trên trên máy, sửa lỗi rồi push lại. Workflow chưa tự deploy và không cần secret. Trạng thái GitHub Actions chỉ có thể xác nhận sau khi đẩy mã lên GitHub.

## Phạm vi tiếp theo

- Phase 2: sơ đồ campus, lọc Hub, chi tiết Hub, Dijkstra.
- Phase 3: đặt, nhận, trả xe và passcode 5 chữ số.
- Phase 4: phiên sạc mô phỏng.
- Phase 5: cảnh báo quá tải và hoàn thiện kiểm thử.

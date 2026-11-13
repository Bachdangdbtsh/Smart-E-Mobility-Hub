# Smart E-Mobility Hub — Phase 2

Prototype frontend-only theo [đặc tả MVP](../SMART_EMOBILITY_HUB_MVP_SPEC_CI_UPDATED.md). Không có backend, database, OAuth hoặc kết nối xe/trạm sạc thật. Tất cả số liệu Hub, xe, pin, cổng sạc và vị trí đều là dữ liệu minh họa.

## Chạy ứng dụng

Yêu cầu Node.js 22. Trên Windows PowerShell, nếu `npm` bị Execution Policy chặn, dùng `npm.cmd`.

```bash
npm ci
npm run dev
```

Mở URL Vite in ra (mặc định `http://localhost:5173`). Phase 1 cung cấp đăng nhập demo, phân quyền, đăng xuất và khôi phục seed. Phase 2 hiển thị 12 Hub trên bản đồ Leaflet/OpenStreetMap, hỗ trợ tìm kiếm/lọc Hub, trang chi tiết với ba tab Phương tiện/Chỗ đỗ/Cổng sạc. Tọa độ GPS của các Hub là dữ liệu được cung cấp cho bản demo; cần kiểm tra lại vị trí trước khi dùng để dẫn đường thực tế.

Trang tìm Hub hiển thị các Hub có tọa độ trên bản đồ Leaflet/OpenStreetMap bằng logo `public/logo_Emobility_Hub.png`. Chọn marker hoặc thẻ Hub để xem vị trí và thông tin trạm; nút **Chỉ đường ngay!** dẫn đến `/routes?to=<hub-id>`. Tìm kiếm và bộ lọc cũng cập nhật marker. Trang lộ trình dùng cùng bản đồ: bước 1 chọn vị trí hiện tại bằng cách chạm bản đồ, chọn marker hoặc dùng vị trí thiết bị; bước 2 chọn Hub đích (có thể bỏ qua) và bấm **Chỉ đường**. Ứng dụng gợi ý Hub gần nhất theo đường chim bay, vẽ chặng đi bộ từ vị trí đến Hub đó rồi vẽ chặng từ Hub đó đến Hub đích nếu đã chọn. Mỗi chặng có quãng đường, thời gian và tên từng đoạn đường lấy từ dịch vụ định tuyến OpenStreetMap/OSRM công khai. Dịch vụ chọn tuyến nhanh nhất theo cấu hình đi bộ, không bảo đảm tối thiểu hóa quãng đường; tên đường trống được hiển thị là “Lối đi chưa có tên”.

Ứng dụng dùng tile công khai từ `tile.openstreetmap.org` và dịch vụ định tuyến demo từ `routing.openstreetmap.de` để thử nghiệm. Dịch vụ demo giới hạn tối đa một yêu cầu mỗi giây, không có SLA. Khi triển khai quy mô lớn, cần chọn dịch vụ tile/định tuyến phù hợp với lưu lượng và tuân thủ chính sách sử dụng của nhà cung cấp.

Trang chi tiết Hub vẫn có liên kết Google Maps ngoài ứng dụng với Hub làm điểm đến. Liên kết Google Maps URLs không cần API key và không làm thay đổi bản đồ Leaflet trong trang tìm Hub/lộ trình.

Trang chủ `/` giữ lại menu ảnh động của Phase 1 với 5 ảnh trong `public/`. Để thử Phase 2, mở `/hubs`, tìm hoặc lọc Hub, chọn **Chỉ đường ngay!** trên thẻ Hub, chọn vị trí hiện tại và bấm **Chỉ đường**. Các nút đặt xe và đăng ký sạc dẫn đến màn hình giữ chỗ của Phase 3/4; chúng chưa tạo giao dịch.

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

- Phase 3: đặt, nhận, trả xe và passcode 5 chữ số.
- Phase 4: phiên sạc mô phỏng.
- Phase 5: cảnh báo quá tải và hoàn thiện kiểm thử.

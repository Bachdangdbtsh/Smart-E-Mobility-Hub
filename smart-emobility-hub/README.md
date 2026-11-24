# Smart E-Mobility Hub — Phase 5

Prototype frontend-only theo [đặc tả MVP](../SMART_EMOBILITY_HUB_MVP_SPEC_CI_UPDATED.md). Không có backend, database, OAuth hoặc kết nối xe/trạm sạc thật. Tất cả số liệu Hub, xe, pin, cổng sạc và vị trí đều là dữ liệu minh họa.

## Chạy ứng dụng

Yêu cầu Node.js 22. Trên Windows PowerShell, nếu `npm` bị Execution Policy chặn, dùng `npm.cmd`.

```bash
npm ci
npm run dev
```

Mở URL Vite in ra (mặc định `http://localhost:5173`). Phase 1 cung cấp đăng nhập demo, phân quyền, đăng xuất và khôi phục seed. Phase 2 hiển thị 12 Hub trên bản đồ Leaflet/OpenStreetMap, hỗ trợ tìm kiếm/lọc Hub, trang chi tiết với ba tab Phương tiện/Chỗ đỗ/Cổng sạc. Phase 3 bổ sung đặt, nhận, trả, hủy và tự hết hạn lượt thuê xe dùng chung. Phase 4 bổ sung đăng ký, bắt đầu, theo dõi, hoàn tất và hủy sạc mô phỏng. Phase 5 bổ sung dashboard Operator, cảnh báo quá tải cập nhật theo dữ liệu, điều phối xe mô phỏng và kiểm thử luồng vận hành. Tọa độ GPS của các Hub là dữ liệu được cung cấp cho bản demo; cần kiểm tra lại vị trí trước khi dùng để dẫn đường thực tế.

Trang tìm Hub hiển thị các Hub có tọa độ trên bản đồ Leaflet/OpenStreetMap bằng logo `public/new_logo.png`. Chọn marker hoặc thẻ Hub để xem vị trí và thông tin trạm; nút **Chỉ đường ngay!** dẫn đến `/routes?to=<hub-id>`. Tìm kiếm và bộ lọc cũng cập nhật marker. Trang lộ trình dùng cùng bản đồ: bước 1 chọn vị trí hiện tại bằng cách chạm bản đồ, chọn marker hoặc dùng vị trí thiết bị; bước 2 chọn Hub đích (có thể bỏ qua) và bấm **Chỉ đường**. Ứng dụng gợi ý Hub gần nhất theo đường chim bay, vẽ chặng đi bộ từ vị trí đến Hub đó rồi vẽ chặng từ Hub đó đến Hub đích nếu đã chọn. Mỗi chặng có quãng đường, thời gian và tên từng đoạn đường lấy từ dịch vụ định tuyến OpenStreetMap/OSRM công khai. Dịch vụ chọn tuyến nhanh nhất theo cấu hình đi bộ, không bảo đảm tối thiểu hóa quãng đường; tên đường trống được hiển thị là “Lối đi chưa có tên”.

Ứng dụng dùng tile công khai từ `tile.openstreetmap.org` và dịch vụ định tuyến demo từ `routing.openstreetmap.de` để thử nghiệm. Dịch vụ demo giới hạn tối đa một yêu cầu mỗi giây, không có SLA. Khi triển khai quy mô lớn, cần chọn dịch vụ tile/định tuyến phù hợp với lưu lượng và tuân thủ chính sách sử dụng của nhà cung cấp.

Trang chi tiết Hub vẫn có liên kết Google Maps ngoài ứng dụng với Hub làm điểm đến. Liên kết Google Maps URLs không cần API key và không làm thay đổi bản đồ Leaflet trong trang tìm Hub/lộ trình.

Trang chủ `/` giữ lại menu ảnh động của Phase 1 với 5 ảnh trong `public/`. Để thử Phase 2, mở `/hubs`, tìm hoặc lọc Hub, chọn **Chỉ đường ngay!** trên thẻ Hub, chọn vị trí hiện tại và bấm **Chỉ đường**.

Để thử Phase 3, đăng nhập bằng tài khoản Sinh viên ở bảng dưới, mở `/hubs/metro`, chọn xe khả dụng đủ 20% pin, chọn Hub trả còn chỗ rồi xác nhận. Mã passcode 5 chữ số xuất hiện trên trang lượt thuê và có thể hiện lại sau khi tải trang. Chọn **Yêu cầu mở khóa phương tiện**, nhập mã rồi mô phỏng nhận xe; sau đó chọn tình trạng, mức pin và xác nhận trả xe. Trang `/my-activity` hiển thị lượt đang mở và lịch sử. Có thể thử hủy lượt đặt, chờ hết hạn 15 phút, nhập sai 5 lần hoặc bật **Mô phỏng lỗi mở khóa**. Mã và thao tác mở khóa chỉ có giá trị trong bản demo frontend, không đủ an toàn để điều khiển xe thật.

Để thử Phase 4, đăng nhập bằng tài khoản Sinh viên hoặc Chủ xe cá nhân, vào tab **Cổng sạc** của một Hub và chọn **Đăng ký sạc**, hoặc mở `/charging`. Xe cá nhân demo bắt đầu ở 35% pin cho mỗi tài khoản; chọn cổng và mục tiêu 80% hoặc 100%. Có thể sạc ngay hoặc chọn ngày và khung giờ 60 phút (07:00–22:00, trong 7 ngày tới). Lịch tương lai không giữ cổng ngay: cùng cổng vẫn nhận các lịch không chồng giờ, nhưng từ chối lịch trùng giờ; mỗi tài khoản chỉ có một lịch/phiên chưa hoàn tất. Khi đến giờ, phiên tự bắt đầu mô phỏng; có thể hủy trước giờ bắt đầu. Màn hình phiên sạc cho xem pin tăng 1% mỗi 2 giây, kết thúc sớm hoặc hoàn tất nhanh. Cổng trở lại trống sau khi hủy/kết thúc. Tiến trình đang sạc được tính lại từ thời điểm bắt đầu khi tải lại trang. Pin sau phiên hoàn tất được dùng cho lần đăng ký sau; phiên sạc không thay đổi số chỗ đỗ. Nếu dữ liệu trình duyệt đã lưu từ trước khi thêm các Hub/cổng mới, ứng dụng bổ sung các cổng mẫu còn thiếu theo ID. Nút **Khôi phục dữ liệu demo** xóa các giao dịch đã lưu và nạp lại toàn bộ seed.

Khi nhiều tab cùng origin đặt lịch, ứng dụng dùng Web Locks (nếu trình duyệt hỗ trợ), đọc lại `localStorage` ngay trong khóa rồi mới kiểm tra trùng giờ và ghi kết quả; tab đặt sau sẽ nhận lỗi và cập nhật lịch mới nhất. Khi không có Web Locks, chỉ tuần tự hóa thao tác trong cùng tab. Vì dữ liệu vẫn chỉ nằm trong trình duyệt, không có bảo đảm chống trùng lịch giữa **các thiết bị/trình duyệt khác nhau**; trường hợp đó cần backend với giao dịch/unique constraint trước khi sử dụng thực tế.

## Phase 5 — cảnh báo quá tải và điều phối xe mô phỏng

Đăng nhập tài khoản Operator bên dưới rồi mở `/operator`: dashboard hiển thị KPI, bản đồ Hub, danh sách cảnh báo, số chỗ đỗ/cổng sạc, bộ lọc **Chỉ hiện Hub có cảnh báo** và nút **Điều phối phương tiện**. Chọn cảnh báo hoặc tên Hub trong bảng để xem thông số Hub. Trang tìm Hub và chi tiết Hub cũng hiện badge kèm lý do cảnh báo. Tỷ lệ cảnh báo được tính từ state demo: `(đã đỗ + đã giữ) / tổng chỗ ≥ 90%` hoặc `cổng sạc trống / tổng cổng ≤ 10%`; không xét tiêu chí có mẫu số bằng 0. Khi thuê/trả xe, điều phối xe hoặc đăng ký/kết thúc sạc làm thay đổi dữ liệu, cảnh báo được tính lại ngay. Sau khi bấm **Khôi phục dữ liệu demo**, KTX Khu A có sẵn cảnh báo chỗ đỗ để trình diễn. Dữ liệu đã lưu trong trình duyệt được giữ nguyên cho tới khi người dùng chủ động khôi phục.

Trong popup điều phối, chọn Hub gửi có xe khả dụng, Hub nhận còn chỗ đỗ và số xe nguyên từ 1 đến giới hạn thấp hơn giữa hai số này. Hai Hub phải khác nhau và đang hoạt động. Xe được chuyển ngay, giữ trạng thái `AVAILABLE`; số xe khả dụng được tính từ xe có pin ít nhất 20%, không lưu thành trường riêng trên Hub. Số chỗ đỗ đã dùng giảm ở Hub gửi và tăng ở Hub nhận, còn chỗ đã giữ không đổi. Cảnh báo được tính lại theo tải chỗ đỗ/cổng sạc, **không** dùng ngưỡng số xe tùy ý: việc chuyển xe có thể giải tỏa cảnh báo ở Hub gửi nhưng cũng có thể tạo cảnh báo ở Hub nhận. Sau khi xác nhận, thay đổi được ghi vào `localStorage` và tab khác cùng origin cập nhật qua sự kiện `storage`; trang khách hàng đọc cùng dữ liệu. Thử nhanh: chuyển 1 xe từ Ký túc xá Khu A sang Ga Metro ĐHQG, sau đó xem KPI, cảnh báo và trạng thái Hub.

PDF mô tả hệ thống vận hành thật với cảm biến, gửi tin nhắn và điều phối xe. Prototype chỉ mô phỏng việc đổi dữ liệu trong trình duyệt; không tự nhận có IoT, thông báo ngoài ứng dụng hay điều phối phương tiện thực.

## Tài khoản minh họa

## What‑If Simulation — Taskbar Item

Operator mở `/whatif` từ mục **What‑If** trên taskbar, chọn thời lượng tối đa 5 phút và policy JSON hoặc preset. **Bắt đầu** tạo snapshot rồi tự chạy xe theo tick 500 ms = 15 giây ảo (×30; mặc định 2 phút thực = 1 giờ ảo), bắt đầu từ 07:00. Xe khả dụng tự chọn Hub đích, đi theo tuyến OSRM đã lưu, tối đa hai lượt đậu tại cùng một Hub, giảm pin và có thể tự sạc hoặc xếp hàng khi hết cổng. Mỗi lần vào đoạn cấm được ghi vi phạm và phí; đoạn đông làm giảm tốc từ 40 xuống 12 km/h và tăng thời gian hành trình. Bảng live và bản đồ hiển thị xe đang chạy, chuyến hoàn tất, thời gian qua tuyến đông, cảnh báo bến đỗ/sạc và nhật ký hành trình. **Điều phối thử** vẫn là thao tác tùy chọn. Khi dừng hoặc hết giờ, chuyến đang dang dở được hoàn về Hub xuất phát và sạc mô phỏng được kết thúc để không áp dụng trạng thái treo. Snapshot lưu ở `localStorage` với key `smartSimState`; báo cáo JSON gồm Before/After, vi phạm, metrics và hành trình. Dữ liệu thật chỉ đổi sau khi chọn **Áp dụng**; **Bỏ qua** xóa snapshot. Đây là mô phỏng ngẫu nhiên frontend trên mạng tuyến đi bộ đã lưu, không phải dự báo giao thông hay lộ trình xe cơ giới thời gian thực.

### Chọn tuyến trên bản đồ mô phỏng

Trong phần **Mô phỏng các kịch bản**, chọn **Chọn tuyến cấm** hoặc **Chọn tuyến đông đúc** rồi nhấp tuyến trên bản đồ, hoặc chọn tuyến trong **Danh sách tuyến nối Hub** và bấm nút đánh dấu tương ứng. Tuyến cấm được tô đỏ, tuyến đông được tô vàng; nhấp lại hoặc dùng nút bỏ đánh dấu để hoàn tác. Danh sách ID được lưu trong `policyConfig.forbiddenZones` và `policyConfig.highTrafficRoutes`. `src/assets/roads.geojson` lưu 27 tuyến đi bộ OSRM nối 12 Hub: 11 tuyến của cây khung nhỏ nhất ban đầu và các tuyến nối tới ba Hub gần nhất của từng Hub. Mỗi tuyến có tọa độ, quãng đường và tên các đoạn phố; thuật toán chọn lộ trình ngắn nhất trên mạng mở rộng và kiểm tra chính sách trên các tuyến được đi qua. Có thể bổ sung tuyến bằng `npm run generate:whatif-roads`; script dùng lại hình học đã lưu và chỉ gọi OSRM cho tuyến mới, cách nhau ít nhất 1,1 giây. Thêm `-- --refresh-matrix` nếu cần làm mới ma trận khoảng cách. Dữ liệu định tuyến **đi bộ** không phải tuyến hợp lệ cho xe cơ giới hay thông tin cấm đường/ùn tắc thời gian thực. Một số Hub (đặc biệt Ga Metro) có đường vòng dài do dữ liệu và điểm bám đường của dịch vụ; cần kiểm chứng thực địa trước khi dùng ngoài demo.

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Sinh viên | `student@hcmut.edu.vn` | `Demo123!` |
| Chủ xe cá nhân | `owner@example.com` | `Demo123!` |
| Người vận hành | `operator@example.com` | `Demo123!` |
| Tài khoản bị khóa | `locked@hcmut.edu.vn` | `Demo123!` |

Email/mật khẩu so khớp với seed trong TypeScript, không phải xác thực thật. Google mô phỏng cho chọn các email đã định sẵn. Email đã tồn tại giữ nguyên role và trạng thái; email mới chỉ được tạo thành Sinh viên nếu domain khớp danh sách minh họa trong `src/data/demoGoogleAccounts.ts`. Danh sách này cần đối chiếu trước khi dùng ngoài demo.

Phiên mặc định kéo dài 2 giờ và nằm trong `sessionStorage`; chọn **Ghi nhớ đăng nhập** tạo phiên 7 ngày trong `localStorage`. Cả hai được kiểm tra thời hạn khi tải trang và chuyển route. Đăng xuất chỉ xóa phiên, giữ dữ liệu giao dịch. Dữ liệu ứng dụng lưu tại key `smart-hub-mvp:v2` và có thể khôi phục từ seed bằng nút ở chân trang sau xác nhận. Các tab cùng origin nhận thay đổi qua sự kiện `storage`, nhưng prototype không bảo đảm giao dịch đồng thời hoặc đồng bộ giữa thiết bị/trình duyệt khác nhau và không bảo vệ khỏi việc sửa `localStorage`.

## Chạy bằng Docker

Cần Docker và Docker Compose. Từ thư mục dự án, chạy:

```bash
docker compose up --build -d
```

Mở `http://localhost:8080`. Để đổi cổng trên máy chủ, đặt biến `PORT` trước khi chạy Compose (ví dụ `PORT=3000 docker compose up --build -d` trên Linux/macOS hoặc `$env:PORT=3000; docker compose up --build -d` trong PowerShell). Dừng ứng dụng bằng `docker compose down`.

Docker build ứng dụng với Node.js 22 rồi Nginx phục vụ bản tĩnh. Sau khi sửa code, chạy lại `docker compose up --build -d` để cập nhật image; reload trang không tự lấy code mới từ máy. Cấu hình Nginx hỗ trợ tải trực tiếp các đường dẫn như `/hubs` và `/operator`.

Khi phát triển và muốn thấy thay đổi ngay sau khi lưu file, chạy:

```bash
docker compose -f compose.dev.yaml up --build
```

Mở `http://localhost:5173`. Compose dành cho phát triển chạy Vite và gắn các thư mục nguồn vào container. Dừng bằng `Ctrl+C` rồi `docker compose -f compose.dev.yaml down`. Nếu thay đổi dependencies hoặc cấu hình Vite, hãy build lại container.

Dữ liệu demo và phiên đăng nhập vẫn được lưu trong trình duyệt theo origin; container không có database hoặc volume dữ liệu. Bản đồ và tính tuyến cần trình duyệt truy cập được các dịch vụ OpenStreetMap công khai.

## Kiểm tra cục bộ và CI

```bash
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration
npm run test:coverage
npm run build
```

Coverage xuất trong `coverage/` (mở `coverage/index.html` để xem); hiện chỉ theo dõi, chưa đặt ngưỡng chặn. `eslint.config.js` bật ESLint, React Hooks và SonarJS để kiểm tra code smell. Workflow `.github/workflows/ci.yml` chạy `npm ci`, lint, typecheck, unit test, integration test và build khi push hoặc mở PR vào `main`. Nếu job đỏ, mở log của bước lỗi trong GitHub Actions, chạy lại đúng lệnh ở trên trên máy, sửa lỗi rồi push lại. Workflow chưa tự deploy và không cần secret. Trạng thái GitHub Actions chỉ có thể xác nhận sau khi đẩy mã lên GitHub.

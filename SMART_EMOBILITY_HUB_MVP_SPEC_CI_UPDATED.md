# SMART E-MOBILITY HUB — FRONTEND-ONLY MVP SPECIFICATION

> **Chỉ dẫn bắt buộc cho AI coding agent (Codex, Cursor, Copilot, Claude Code):** Tạo **website MVP có tương tác và luồng nghiệp vụ demo hoàn chỉnh**, KHÔNG tạo backend, KHÔNG tạo database, KHÔNG API server, KHÔNG Prisma/Express; đăng nhập/Google và mở khóa xe là mô phỏng phía trình duyệt. Dùng **dữ liệu hard-code trong TypeScript**; sử dụng React state và `localStorage` để lưu thay đổi khi refresh. Giao diện tiếng Việt và tham khảo mockup trong báo cáo Smart E-Mobility Hub — Submission 2. Đây là **prototype chức năng**, không phải hệ thống sản xuất.

## 0. Nguyên tắc triển khai và giới hạn

1. Trước khi code, xem repository hiện có. Giữ lại cấu trúc/stack frontend đang dùng nếu phù hợp; không ghi đè công việc có sẵn.
2. Chỉ triển khai **3 nhóm chức năng chính** (A: Xem Hub & gợi ý lộ trình; B: Thuê/nhận/trả xe; C: Sạc xe mô phỏng), **đăng nhập có phân quyền, tùy chọn Google mô phỏng** là tiện ích nền tảng, và đúng **1 tính năng nâng cao** (cảnh báo Hub quá tải).
3. **Không tạo** backend/API/database/migration/schema ORM; mọi dữ liệu demo được nạp từ các file `src/data/*.ts`.
4. Mọi nút nghiệp vụ phải chạy bằng handler thực, cập nhật giao diện và dữ liệu trong browser. Không làm các nút chỉ để trang trí. **AI phải thiết lập CI tự động chạy unit/integration test, lint kiểm tra code smell, typecheck và build theo mục 11.**
5. Sử dụng `localStorage` để duy trì trạng thái giả lập sau reload, có nút **Khôi phục dữ liệu demo**. Đây không phải dữ liệu đồng bộ nhiều thiết bị.
6. Không tích hợp Google OAuth thật, thanh toán thật, khóa xe/QR/IoT thật, GPS thật, trạm sạc thật, dịch vụ bản đồ trả phí. PHẢI có nút Google mô phỏng và mã passcode 5 chữ số thực sự được kiểm tra trong ứng dụng.
7. Mọi số liệu Hub, xe, vị trí đường đi và mức pin đều phải được ghi rõ là **dữ liệu minh họa/mô phỏng**.
8. Không thêm tính năng ngoài phạm vi chỉ vì chúng xuất hiện trong báo cáo gốc.

## 1. Bối cảnh và ranh giới nghiệp vụ

Ứng dụng phục vụ mạng lưới Hub điện tại khu đô thị ĐHQG-HCM. **Hub Ga Metro ĐHQG là Hub lớn nhất**, các Hub nhỏ đặt ở trường đại học, thư viện, ký túc xá. Người dùng tìm Hub, xem phương tiện, chọn đường đi, đặt xe, nhận và trả xe; có thể sử dụng một phiên sạc mô phỏng. Tài liệu gốc gồm nhiều nghiệp vụ nâng cao, nhưng MVP cần ngắn gọn, dễ demo và phù hợp bài tập lớn.

| Phạm vi | Chức năng liên quan | Mức ưu tiên |
|---|---|---|
| **Nhóm A — Khám phá Hub & lộ trình** | UC03, UC04, UC05 | Bắt buộc |
| **Nhóm B — Thuê xe dùng chung** | UC06, UC08, UC09, UC10 | Bắt buộc |
| **Nhóm C — Sạc xe** | UC11 rút gọn | Bắt buộc |
| **Xác thực demo** | UC01, UC02 rút gọn | Phụ trợ, không tính nhóm chính |
| **Cảnh báo Hub có nguy cơ quá tải** | UC17 rút gọn | **Tính năng nâng cao duy nhất** |

**Ngoài MVP:** quản lý xe/chỗ đỗ cá nhân (UC12/13), điều phối giữa các Hub (UC18), lập lịch sạc thông minh, mô phỏng What-if (UC20–23), thanh toán, báo cáo BI, quản trị người dùng phức tạp, tích hợp thực tế với khóa/cảm biến/trụ sạc.

## 2. Stack và kiến trúc (bắt buộc frontend-only)

- **React + TypeScript + Vite**; **React Router**; **Tailwind CSS**; **Lucide React**. Nếu repo có frontend tương đương, tận dụng stack hiện tại.
- Dùng **Context + useReducer** hoặc Zustand cho trạng thái ứng dụng (chọn một, không pha trộn khó bảo trì).
- Dữ liệu ban đầu: `src/data/demoHubs.ts`, `demoVehicles.ts`, `demoPorts.ts`, `demoGraph.ts`, `demoUsers.ts`.
- `src/services/` gồm các hàm TypeScript chạy **trực tiếp trong browser**: `hubService`, `routeService`, `rentalService`, `chargingService`, `alertService` (không gửi network requests).
- `localStorage` lưu một đối tượng có version; lần đầu truy cập lấy seed, các lần sau nạp state từ storage. Thao tác reset seed phải có xác nhận.
- Bản đồ: ưu tiên **sơ đồ campus SVG / diagram với các Hub và cạnh đường** để demo ngay cả khi offline. Có thể dùng Leaflet + OSM làm lớp nền tùy chọn, nhưng không để chức năng gợi ý tuyến phụ thuộc Internet.
- Đường đi: Dijkstra chạy trên đồ thị node/edge hard-code ở frontend.
- Không cài thêm Express, NestJS, Prisma, SQLite, PostgreSQL, Firebase, Supabase, JSON Server, tRPC, React Query cho server state hoặc bất kỳ dịch vụ lưu trữ từ xa nào.

### Cấu trúc gợi ý

```text
smart-emobility-hub/
  README.md
  package.json
  index.html
  src/
    main.tsx
    App.tsx
    pages/
      ExplorePage.tsx
      LoginPage.tsx
      HubDetailPage.tsx
      RoutePlannerPage.tsx
      BookingPage.tsx
      RentalDetailPage.tsx
      MyActivityPage.tsx
      ChargingPage.tsx
      ChargingSessionPage.tsx
      OperatorPage.tsx
    components/
      Navbar.tsx
      CampusMap.tsx
      HubCard.tsx
      VehicleCard.tsx
      StatusBadge.tsx
      ConfirmDialog.tsx
      Toast.tsx
      PasscodeInput.tsx
    data/
      demoHubs.ts
      demoVehicles.ts
      demoPorts.ts
      demoGraph.ts
      demoUsers.ts
      demoGoogleAccounts.ts
    types/
      models.ts
    store/
      appStore.ts
      persistence.ts
    services/
      hubService.ts
      routeService.ts
      rentalService.ts
      chargingService.ts
      alertService.ts
      authService.ts
    utils/
      dijkstra.ts
      date.ts
    styles/
      index.css
    tests/
      rental.test.ts
      charging.test.ts
      routing.test.ts
      auth.test.ts
      passcode.test.ts
```

**Chạy ứng dụng:** `npm install` → `npm run dev`. `npm run build` phải thành công, không cần chạy DB hay server riêng. **Bắt buộc thiết lập unit/integration test và GitHub Actions CI theo mục 11.** Cấu trúc `src/tests` ban đầu ở trên chỉ mang tính gợi ý; phân chia thực tế `unit/` và `integration/` theo mục 11.

## 3. Hướng dẫn giao diện — tham chiếu mockup PDF

Tham khảo **mục 4 — Thiết kế giao diện người dùng** trong báo cáo gốc, ưu tiên giao diện/bố cục/luồng của:

- **UI-ST-01**: Đăng nhập.
- **UI-ST-02**: Khám phá bản đồ Hub Campus (layout bản đồ lớn bên trái, danh sách/lọc Hub bên phải).
- **UI-ST-03**: Chi tiết Hub với các tab `Phương tiện`, `Chỗ đỗ`, `Cổng sạc`.
- **UI-ST-04**: Đặt xe (xác nhận xe, Hub lấy, Hub trả).
- **UI-ST-05**: Nhận xe (chi tiết lượt đặt, nhập passcode 5 chữ số, mở khóa trên ứng dụng và xác nhận nhận xe).
- **UI-ST-06**: Trả xe (xác nhận Hub trả và tình trạng xe).
- **UI-ST-13/14**: Màn hình đăng ký/xác nhận sạc, **chỉ tham khảo UI**, đơn giản hóa nghiệp vụ.
- **UI-OP-01/02**: Dashboard vận hành, **chỉ** lấy thiết kế bảng trạng thái và cảnh báo.

### Design tokens tham chiếu báo cáo

```css
:root {
  --green-700: #1A6B4A;
  --green-500: #2C9E6E;
  --green-900: #0A3D26;
  --green-50: #EEF8F2;
  --warning: #F5A623;
  --danger: #E63946;
  --charging: #3B82F6;
  --offline: #9CA3AF;
  --bg: #F0F4F3;
  --surface: #FFFFFF;
}
```

- Ưu tiên font **Be Vietnam Pro** cho heading và **Inter** cho nội dung; icon Lucide.
- Giao diện responsive: desktop hiển thị bản đồ ~60–65% + panel Hub, mobile chuyển sang dạng tab/panel dọc.
- Các trạng thái hiển thị **cả màu và chữ**; pin >=60% xanh, 20–59% cam, dưới 20% đỏ.
- Hiển thị thông báo thành công/lỗi; modal xác nhận khi đặt, hủy, nhận, trả xe, bắt đầu/kết thúc sạc.
- Trên giao diện đặt banner/footer nhỏ: **"Dữ liệu mô phỏng phục vụ đồ án — không kết nối xe/trạm sạc thực"**.
- Không yêu cầu pixel-perfect; ưu tiên đúng bố cục, luồng, màu sắc và tính nhất quán của mockup gốc.

### Routes

| URL | Màn hình | Quyền demo |
|---|---|---|
| `/` | Bản đồ Campus, danh sách Hub, tìm kiếm/lọc | Công khai |
| `/login` | Email/mật khẩu, Ghi nhớ đăng nhập, Google mô phỏng | Công khai |
| `/hubs/:id` | Chi tiết Hub, 3 tab | Công khai |
| `/routes` | Chọn điểm đi/đến, hiển thị tuyến gợi ý | Công khai |
| `/rentals/new/:vehicleId` | Xác nhận đặt xe | Student |
| `/rentals/:id` | Lượt thuê: nhận, trả hoặc hủy | Student |
| `/my-activity` | Lượt thuê của Student / phiên sạc của chủ tài khoản | Student, Personal Owner |
| `/charging` | Đặt phiên sạc mô phỏng | Student, Personal Owner |
| `/charging/:id` | Theo dõi, bắt đầu/kết thúc/hủy sạc | Student, Personal Owner |
| `/operator` | Hub và cảnh báo quá tải | Operator |

## 4. Dữ liệu hard-code và trạng thái ứng dụng

Tạo tối thiểu **6 Hub demo**, gồm:

1. Ga Metro ĐHQG — sức chứa lớn nhất.
2. Trường ĐH Bách khoa.
3. Ký túc xá Khu A.
4. Thư viện Trung tâm.
5. Trường ĐH Khoa học Tự nhiên.
6. Ký túc xá Khu B.

Tạo **20–30 phương tiện** E_BIKE/E_SCOOTER với mức pin từ 15–100%, trạng thái khác nhau; **2–6 cổng sạc/Hub** và số chỗ đỗ hợp lý. Có ít nhất một Hub ở mức tải >=90% để demo cảnh báo. `mapX/mapY` là tọa độ layout giả lập; nếu chưa xác minh lat/lng, **không giả làm vị trí GPS chính xác**.

### TypeScript models tham khảo

```ts
type Role = 'STUDENT' | 'PERSONAL_OWNER' | 'OPERATOR';
type VehicleStatus = 'AVAILABLE' | 'RESERVED' | 'IN_USE' | 'CHARGING' | 'MAINTENANCE';
type RentalStatus = 'RESERVED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED' | 'EXPIRED';
type ChargingPortStatus = 'AVAILABLE' | 'RESERVED' | 'CHARGING' | 'OUT_OF_SERVICE';
type ChargingStatus = 'RESERVED' | 'CHARGING' | 'COMPLETED' | 'CANCELLED';

type Hub = {
  id: string; name: string; description: string;
  mapX: number; mapY: number; totalParkingSlots: number;
  status: 'ACTIVE' | 'INACTIVE';
};
type Vehicle = {
  id: string; code: string; type: 'E_BIKE' | 'E_SCOOTER';
  batteryPercent: number; status: VehicleStatus; currentHubId: string | null;
};
type ChargingPort = {
  id: string; hubId: string; code: string;
  type: 'STANDARD' | 'FAST'; status: ChargingPortStatus;
};
type Rental = {
  id: string; userId: string; vehicleId: string;
  pickupHubId: string; returnHubId: string; status: RentalStatus;
  reservedAt: string; expiresAt: string;
  pickedUpAt?: string; returnedAt?: string;
  batteryAtPickup?: number; batteryAtReturn?: number;
  conditionNote?: string;
  pickupPasscode: string; // luôn đúng 5 ký tự số, kể cả số 0 đầu
  failedPasscodeAttempts: number;
  unlockBlocked: boolean;
  unlockedAt?: string;
};
type DemoUser = {
  id: string; name: string; email: string; demoPassword?: string;
  role: Role; status: 'ACTIVE' | 'LOCKED';
};
type AuthSession = {
  userId: string; role: Role; loginAt: string;
  expiresAt: string; rememberMe: boolean;
};
type ChargingSession = {
  id: string; userId: string; hubId: string; portId: string;
  vehicleLabel: string; batteryPercent: number; targetBatteryPercent: number;
  status: ChargingStatus; createdAt: string;
  startedAt?: string; endedAt?: string;
};
type RouteNode = { id: string; name: string; x: number; y: number; hubId?: string };
type RouteEdge = { from: string; to: string; distanceMeters: number; bidirectional: boolean };
```

`ParkingSlot` có thể **đơn giản hóa thành thống kê** `occupiedParkingSlots` và `reservedParkingSlots` theo từng Hub; không cần tạo từng slot nếu không có màn hình quản lý slot. Số chỗ trống luôn tính `total - occupied - reserved`, có kiểm tra không âm. Nếu quản lý slot chi tiết sẽ làm MVP rườm rà, **ưu tiên counters + kiểm tra nhất quán**.

### Cơ chế khởi tạo và lưu trữ

- Tạo `createInitialState()` từ dữ liệu seed bất biến (deep clone để không sửa seed gốc).
- Ghi state vào `localStorage` sau mỗi action. Key ví dụ: `smart-hub-mvp:v2` (tăng version vì thay đổi model).
- `AppState` gồm `hubs`, `vehicles`, `chargingPorts`, `rentals`, `chargingSessions`, `parkingUsageByHub`, `demoUsers`, `schemaVersion`. `authSession` được quản lý **riêng**, tại `sessionStorage` hoặc `localStorage` tùy `rememberMe`; không ghi mặc định session vào AppState persisted. Không xóa dữ liệu lượt thuê khi đăng xuất.
- Load lỗi JSON/version không hợp lệ: tự khôi phục seed, báo toast rõ ràng.
- Nút `Khôi phục dữ liệu demo` xóa state và nạp lại seed sau confirm.
- Dùng `Date.now()` cho thời hạn đặt xe. Khi tải ứng dụng hoặc mở giao dịch, gọi `expireReservations()` để giải phóng tài nguyên đã hết hạn.
- **Chỉ có thể đảm bảo nhất quán trong một phiên frontend/tab đơn giản**; không cam kết chống race condition giữa nhiều browser/thiết bị hoặc chống sửa localStorage. Mọi quyền đăng nhập đều là mô phỏng, không bảo mật production.

## 5. UC01–UC02 — Xác thực, phân quyền và phiên đăng nhập (mô phỏng frontend-only)

**Cơ sở đặc tả:** UC01 trang 16–18 và UC02 trang 19–20 trong báo cáo Submission 2. Bắt buộc có form **Email, Mật khẩu**, checkbox **Ghi nhớ đăng nhập**, nút **Đăng nhập bằng Google**; sau xác thực phải kiểm tra tài khoản hoạt động, xác định vai trò rồi điều hướng tới phân hệ tương ứng. Không thay form bằng hai nút chọn vai trò đơn thuần.

### 5.1. Người dùng, quyền và tài khoản demo

- Vai trò nghiệp vụ: `STUDENT` (Sinh viên), `PERSONAL_OWNER` (Chủ xe cá nhân), `OPERATOR` (Người vận hành); `GUEST` là người chưa đăng nhập, không phải role tài khoản. Có sẵn dữ liệu demo cho đủ ba vai trò; người vận hành **chỉ được cấp sẵn** chứ không được tự tạo bằng Google.
- `GUEST`: xem Hub/xe/chỗ đỗ/cổng sạc, gợi ý lộ trình; khi bấm thuê/sạc thì đưa tới `/login`, ghi nhớ URL đích để quay lại sau đăng nhập.
- `STUDENT`: toàn bộ tra cứu + đặt, hủy, nhận, trả xe dùng chung + xem lượt thuê và sử dụng phiên sạc demo.
- `PERSONAL_OWNER`: tra cứu và sử dụng đăng ký sạc cho xe cá nhân demo; **không tự động được quyền thuê xe dùng chung** trong MVP. UC12/UC13 đầy đủ vẫn ngoài phạm vi.
- `OPERATOR`: xem dashboard `/operator` và cảnh báo quá tải; **không được thực hiện thuê/nhận/trả xe hay chiếm quyền phiên thuê của Student**. Chỉ thêm cơ chế trợ giúp *mô phỏng* khi mã mở khóa bị chặn nếu cần giao diện trợ giúp, không xây quản trị nâng cao.
- Tài khoản seed gồm student, personal owner, operator và ít nhất 1 tài khoản bị khóa (`LOCKED`). Mật khẩu mẫu công khai trong README và UI demo, tuyệt đối không dùng mật khẩu thật. Định nghĩa `DemoUser {id,email,demoPassword,role,status:'ACTIVE'|'LOCKED',name}`. Email so khớp không phân biệt hoa thường; không cho login nếu khóa.

### 5.2. Đăng nhập email/mật khẩu (luồng chính UC01)

1. Hiện form và kiểm tra định dạng email, mật khẩu không rỗng; lỗi hiển thị ngay dưới trường.
2. Đối chiếu `demoUsers`, kiểm tra trạng thái `ACTIVE`, sau đó lấy `role` đã gán; sai tài khoản/mật khẩu hiện `Email hoặc mật khẩu không chính xác`.
3. Điều hướng `OPERATOR -> /operator`, `STUDENT`/`PERSONAL_OWNER -> /` (hoặc URL đích hợp quyền được lưu). Một tài khoản bị khóa hiển thị thông báo theo UC01 và không đăng nhập.
4. Có giới hạn thất bại **demo**: mặc định 5 lần liên tiếp cho một email, khóa đăng nhập thử lại 60 giây trong trình duyệt; đây là **quy ước MVP** vì BR05 chỉ yêu cầu có giới hạn nhưng không nêu con số. Hiện thông báo và thời gian chờ.

### 5.3. Đăng nhập Google mô phỏng (luồng A1 UC01)

- Nút `Đăng nhập bằng Google` mở **modal mô phỏng màn hình chọn tài khoản Google** từ `demoGoogleAccounts.ts`, **không dùng Google OAuth, token, popup thật**, không khẳng định tài khoản ngoài đời đã được xác minh. Nút phải tương tác được; cho chọn email hoặc hủy, có nhánh lỗi giả lập.
- Sau khi chọn, **kiểm tra email đã có trong `demoUsers` trước**. Nếu có, giữ **đúng vai trò và trạng thái đã cấp** (kể cả `OPERATOR` và `PERSONAL_OWNER`); nếu `LOCKED` thì từ chối. Không ghi đè role bằng `STUDENT`.
- Nếu chưa tồn tại, chỉ tự tạo `STUDENT` khi miền email khớp **danh sách domain chính thức được cấu hình trong seed demo** cho các trường thành viên VNU-HCM. Danh sách là dữ liệu cấu hình minh họa cần kiểm tra/đối chiếu, không mặc định mọi đuôi `.edu.vn`, `gmail.com` hoặc email lạ đều hợp lệ. So khớp domain toàn phần, không dùng `includes`.
- Email mới không thuộc danh sách: từ chối tạo tài khoản, hiển thị thông báo E5 theo UC01. Tình huống người dùng hủy chọn Google: trở lại form, hiển thị thông báo E3 nếu phù hợp.
- Google **mô phỏng** có thể chọn checkbox `Ghi nhớ đăng nhập` trên form trước khi bấm. Trong UI luôn hiện `Đăng nhập Google mô phỏng — không xác thực tài khoản thật`.

### 5.4. Duy trì phiên, ghi nhớ đăng nhập, đăng xuất (UC01 A2/A3/BR06; UC02)

- PDF nêu tuân theo *chính sách bảo mật hệ thống* nhưng **không quy định số phút/giờ cụ thể**; dùng chính sách minh họa: mặc định phiên có hạn **2 giờ**, nếu tích `Ghi nhớ đăng nhập` thì **7 ngày** (cả hai là **quy ước MVP**, không trình bày như số liệu từ PDF).
- Lưu `{ userId, role, loginAt, expiresAt, rememberMe }`, không lưu password hay token Google. Nếu `rememberMe=false`, lưu session trong `sessionStorage` để đóng tab hết phiên; nếu `true` dùng `localStorage`, vẫn kiểm tra `expiresAt` trên mỗi load, điều hướng, action nghiệp vụ. Ưu tiên phiên còn hợp lệ và loại bỏ các record phiên cũ/mâu thuẫn; không được tự động đăng nhập qua `currentUserId` cũ.
- Nếu đã có phiên hợp lệ (UC01 A3), bỏ qua form và điều hướng theo role. Nếu hết hạn, xóa session, hiện `Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.`; **không tự hủy lượt thuê đang tồn tại**, chỉ chặn thao tác cho đến khi đăng nhập lại.
- `Đăng xuất`: menu tài khoản -> modal xác nhận. Nếu còn booking/charging đang mở, hiện cảnh báo `Bạn đang có giao dịch chưa hoàn tất. Bạn có muốn tiếp tục đăng xuất không?`, chọn ở lại hoặc tiếp tục. Đăng xuất chỉ xóa phiên, **không hủy dữ liệu giao dịch**; chuyển `/login`.
- UC02 có tùy chọn `Đăng xuất khỏi tất cả thiết bị`: trong mô hình localStorage **không thể vô hiệu hóa thiết bị khác**. Có thể hiện tùy chọn bị vô hiệu hóa kèm nhãn `Không hỗ trợ trong bản demo offline`; không được giả vờ đã đăng xuất nhiều thiết bị.
- Tạo `RequireAuth` + `RequireRole` kiểm tra quyền cho **cả route và handler**, xác minh `rental.userId === session.userId` tại thời điểm thao tác. Đây chỉ là phân quyền frontend, không phải bảo mật thật.


## 6. Nhóm A — Xem Hub, xe, chỗ đỗ, cổng sạc và gợi ý lộ trình

### A1. Bản đồ Hub và danh sách

- Render sơ đồ campus với marker 6 Hub. Chọn marker đồng bộ với HubCard và ngược lại.
- Tìm kiếm theo tên Hub, lọc `Có xe khả dụng`, `Có cổng sạc trống`.
- HubCard hiển thị: tên, tổng xe khả dụng đủ pin, chỗ đỗ trống, cổng sạc trống, badge cảnh báo nếu quá tải.
- Nút `Xem chi tiết` mở `/hubs/:id`.

### A2. Chi tiết Hub

- Tab **Phương tiện**: xe theo mã/loại/mức pin/trạng thái; `Đặt xe` chỉ kích hoạt khi xe AVAILABLE, pin >=20%.
- Tab **Chỗ đỗ**: tổng sức chứa, đang dùng, đã giữ, còn trống. Đây là phần xem, không có đặt chỗ đỗ xe cá nhân.
- Tab **Cổng sạc**: loại cổng, trạng thái, `Đăng ký sạc` nếu còn trống và là Student.
- Số liệu lấy từ **app store in-memory**, cập nhật ngay khi đặt/nhận/trả/hủy/sạc; không fetch API.

### A3. Gợi ý hành trình

- Cho chọn điểm bắt đầu/điểm đến từ `RouteNode` đã hard-code; không cần GPS.
- Dijkstra theo `distanceMeters` tìm tuyến ngắn nhất; dựng đường highlight trên sơ đồ campus.
- Nếu người dùng chọn chế độ **đi xe điện**, gợi ý Hub lấy xe gần điểm đầu (có xe đủ pin) và Hub trả gần đích (có chỗ trống). Hiển thị 3 chặng: đi bộ tới Hub lấy → xe điện → đi bộ tới đích.
- Trả về đường đi, khoảng cách giả định và một hoặc hai Hub đề xuất; click `Thuê xe tại Hub này` điều hướng sang chọn xe.
- Không có đường hoặc không có xe/chỗ trả phù hợp: thông báo đúng nguyên nhân, không tự tạo đường giả hoặc xe mới.
- Gắn nhãn **"Tuyến và khoảng cách minh họa; không phải chỉ đường thực tế"**.

## 7. Nhóm B — Thuê, nhận và trả xe

**Trạng thái lượt thuê:** `RESERVED -> ACTIVE -> COMPLETED`; `RESERVED -> CANCELLED` hoặc `RESERVED -> EXPIRED`.

### B1. Đặt xe

1. Student chọn xe `AVAILABLE` với pin >=20% và Hub trả.
2. Chỉ cho đặt khi còn chỗ trống ở Hub trả; Student chưa có Rental `RESERVED`/`ACTIVE`.
3. Click `Xác nhận đặt xe`: reducer/service **trong một action** tạo `Rental RESERVED`, sinh **passcode gồm đúng 5 chữ số** (ví dụ `04217`), gán **riêng cho rental ID**, `failedPasscodeAttempts=0`, `unlockBlocked=false`; chuyển xe `RESERVED`, tăng `reservedParkingSlots` của Hub trả, đặt `expiresAt = thời điểm nhận dự kiến + 15 phút` (với `Lấy xe ngay`, mốc là hiện tại).
4. Ngay sau đặt thành công, hiển thị **thông báo trong ứng dụng** `Đặt xe thành công — Mã mở khóa xe của bạn: 04217` với thông tin xe, Hub nhận/trả, countdown. Hiển thị mã một lần tại trang xác nhận và cho xem lại ở **chi tiết lượt đặt thuộc đúng tài khoản** (có nút ẩn/hiện); đây không phải SMS/email thật. Persist localStorage.
5. Nếu trùng trạng thái xe hoặc thiếu chỗ trả, hiện thông báo lỗi và không thay đổi dữ liệu.

**Quy ước demo:** chỉ làm `Lấy xe ngay`; áp dụng **15 phút** giữ xe và thông báo khi còn **5 phút** theo UC06 BR03. Không triển khai đặt trước theo lịch hoặc quét QR. **Bắt buộc sinh passcode tại bước đặt xe theo yêu cầu cập nhật**, dù UC09 gốc sinh khi yêu cầu mở khóa.

### B2. Nhận xe và mở khóa bằng passcode 5 chữ số trong ứng dụng

- Điều kiện: user đang đăng nhập có vai trò `STUDENT`, là **chủ phiên thuê**, Rental `RESERVED`, chưa hết 15 phút, Vehicle `RESERVED`, đúng vehicleId và Hub nhận xe. Không cho Operator hoặc tài khoản khác lấy xe.
- Tại `/rentals/:id` chọn `Yêu cầu mở khóa phương tiện`; hiển thị màn hình nhập **đúng 5 chữ số** (`inputMode=numeric`, cho phép số `0` đầu), nút `Mở khóa xe`. **Không tạo lại passcode tại đây**: mã đã được phát lúc đặt xe thành công.
- Khi xác nhận, kiểm tra **session userId, rentalId, vehicleId, mã chính xác, chưa quá hạn và chưa bị chặn**. Nếu sai: tăng `failedPasscodeAttempts`, hiện `Mã passcode không chính xác (còn N lượt thử)`; ở **lần sai thứ 5** đặt `unlockBlocked=true`, disable nhập, hiện `Đã khóa chức năng mở xe. Vui lòng liên hệ Operator tại Hub` (theo UC09 A2). Không được đổi Vehicle `IN_USE` hoặc sửa counters khi nhập sai.
- Nếu mã đúng và chưa bị chặn, hiển thị hiệu ứng `Đang gửi lệnh mở khóa...` rồi `Mở khóa thành công (mô phỏng)`; **thực hiện một action atomic**: Rental `RESERVED -> ACTIVE`, Vehicle `RESERVED -> IN_USE`, `currentHubId=null`, ghi `unlockedAt`, `pickedUpAt`, `batteryAtPickup`; giảm occupiedParkingSlots tại Hub lấy 1. Vẫn giữ slot ở Hub trả. **Không có lệnh tới khóa vật lý**.
- Trường hợp ngoại lệ E1: thêm tùy chọn demo `Mô phỏng lỗi mở khóa` để test. Dù passcode đúng, báo `Không thể mở khóa xe, liên hệ Operator tại Hub`; vẫn giữ Rental `RESERVED`, Vehicle `RESERVED`, không thay counters; không tiêu hao lượt nhập sai.
- Nút `Hủy nhận xe` mở confirm với nội dung từ UC09 A1; nếu đồng ý gọi hủy booking (chỉ khi RESERVED) và giải phóng xe/chỗ giữ. Nếu mã bị chặn, phiên đặt vẫn tồn tại cho đến khi hủy/hết hạn; có thông tin liên hệ hỗ trợ **mô phỏng** (không tự reset số lần sai).
- Sau refresh, passcode/lượt nhập sai/trạng thái khóa phải được khôi phục từ `localStorage`; khi CANCELLED/EXPIRED/COMPLETED mã không còn hiệu lực, ẩn khỏi UI. Mã chỉ có giá trị cho **một phiên thuê cụ thể** và không thể dùng để mở xe khác.
- **Giới hạn an toàn:** 5 chữ số lưu tại frontend/localStorage là **mô phỏng phục vụ đồ án, không đủ an toàn để mở khóa xe thật**; không xây cơ chế unlock thiết bị thực.

### B3. Trả xe

- Chỉ khi Rental `ACTIVE` của user, tại Hub trả đã chọn và có một chỗ đang giữ cho lượt này.
- Form: Hub trả, tình trạng xe `Bình thường / Có sự cố`, ghi chú tùy chọn, mức pin khi trả (giá trị demo <= pin khi nhận, 0–100).
- Click `Xác nhận trả xe`: Rental -> `COMPLETED`; `reservedParkingSlots` Hub trả -1, `occupiedParkingSlots` Hub trả +1; Vehicle về Hub trả, mức pin mới; Vehicle `AVAILABLE` nếu bình thường và pin >=20%, nếu có sự cố -> `MAINTENANCE`; nếu pin <20% -> `MAINTENANCE` trong bản MVP đơn giản, ghi chú "Cần sạc/kiểm tra".
- Không thể trả hai lần; không để counter âm, vượt sức chứa hoặc xe vừa AVAILABLE vừa có lượt thuê mở.

### B4. Hủy và hết hạn

- Chỉ hủy Rental `RESERVED`: đổi Rental -> CANCELLED, xe -> AVAILABLE, slot giữ ở Hub trả -1.
- Hết hạn sau 15 phút: đổi EXPIRED và giải phóng xe/chỗ trả như hủy.
- Kiểm tra hết hạn khi load app, trước action thuê/nhận, và khi hiển thị countdown. `setInterval` có thể dùng để cập nhật đồng hồ; **không** cần job server.
- Trang `/my-activity`: xem lượt đang hoạt động và lịch sử đã hoàn thành/hủy/hết hạn.

## 8. Nhóm C — Đăng ký sạc xe (hoàn toàn mô phỏng)

Để không triển khai UC12/UC13 phức tạp, tạo **một xe cá nhân demo cố định** thuộc tài khoản Student, có nhãn `Xe cá nhân demo`, pin ban đầu 35%. Đăng ký phiên sạc không bao gồm việc đặt vị trí đỗ cho xe cá nhân.

1. Chọn Hub và cổng `AVAILABLE`, target 80% hoặc 100% (phải > pin hiện tại).
2. Click `Đăng ký sạc`: tạo ChargingSession `RESERVED`, cổng -> `RESERVED`.
3. Click `Bắt đầu sạc (mô phỏng)`: phiên -> `CHARGING`, cổng -> `CHARGING`.
4. Thanh tiến trình mức pin tăng theo bộ đếm giả lập có giới hạn target (hoặc có nút `Mô phỏng sạc hoàn tất` để demo nhanh). Khi đạt target, phiên -> `COMPLETED`, cổng -> `AVAILABLE`.
5. `Hủy` chỉ khi phiên `RESERVED`, đổi CANCELLED và trả cổng AVAILABLE. `Kết thúc sạc sớm` nếu đang CHARGING thì hoàn tất với mức pin hiện tại.
6. Không cho hai phiên chưa hoàn tất dùng một cổng, không cho xe demo có hai phiên đang mở.
7. Nếu localStorage reload lúc đang sạc, khôi phục tiến độ dựa trên `startedAt` và tốc độ tăng pin **giả định**, không cần timer chạy khi tắt trình duyệt.
8. Hiển thị nhãn: **"Mô phỏng thao tác sạc — không kết nối/truyền lệnh tới trụ sạc thật"**.

## 9. Một tính năng nâng cao: cảnh báo Hub quá tải

Dựa trên dữ liệu store:

```ts
parkingOccupancy = (occupiedParkingSlots + reservedParkingSlots) / totalParkingSlots;
freePortRatio = availableChargingPorts / totalChargingPorts;
isOverloaded = parkingOccupancy >= 0.90 || freePortRatio <= 0.10;
```

- Nếu totalChargingPorts=0, không xét tiêu chí sạc; tương tự nếu totalParkingSlots=0 thì bỏ qua tiêu chí đỗ.
- Badge `Nguy cơ quá tải` và lý do (`Chỗ đỗ gần đầy` hoặc `Cổng sạc gần hết`) trên HubCard/HubDetail.
- Trang `/operator` là dashboard **chỉ đọc**, có bảng tóm tắt Hub và lọc Hub đang cảnh báo.
- Cảnh báo tính lại tự động từ state sau mỗi nghiệp vụ, không cần bảng Alert, notifications, ML hoặc điều phối xe.

## 10. Quy tắc kỹ thuật & test chấp nhận

- Mọi `dispatch` phải tạo state mới bất biến và kiểm tra tiền điều kiện trước khi sửa nhiều trường.
- Cùng một xe không thể bị đặt hai lần liên tiếp; cùng cổng sạc không có hai session mở.
- Không cho một Student có hai Rental `RESERVED/ACTIVE`.
- `availableParking = total - occupied - reserved` phải trong `[0, total]`.
- Nếu action không hợp lệ, giữ nguyên toàn bộ state và hiển thị thông báo rõ ràng.
- Dữ liệu xe/chỗ đỗ/cổng sạc phải cập nhật tức thì trên map, HubDetail, rental/charging và operator.
- Reload trang: lượt thuê/sạc và trạng thái còn như trước; reset demo khôi phục dữ liệu seed.
- Không gửi API request hay Google OAuth request, không cần `.env`, không thiết lập server riêng. Nếu sử dụng OSM tùy chọn thì cần fallback SVG offline.

**Test/demo bắt buộc:**

1. Guest xem và lọc 6 Hub; xem chi tiết 3 tab. Kiểm tra form đăng nhập, 3 role, tài khoản khóa, Google mô phỏng (existing operator giữ role, email mới đúng/sai domain), ghi nhớ 2 giờ/7 ngày, logout và session hết hạn.
2. Chọn điểm A/B và thấy đường ngắn nhất trên đồ thị hard-code; báo lỗi khi không có đường.
3. Student đăng nhập qua email/mật khẩu hoặc Google mô phỏng, đặt xe và nhận passcode 5 số; Hub và xe phản ánh trạng thái mới.
4. Không đặt lại được xe RESERVED; Hub trả hết chỗ thì không đặt được.
5. Nhận xe chỉ sau khi nhập đúng passcode 5 số của phiên thuê, đúng chủ tài khoản; xe đổi IN_USE và số chỗ trống Hub lấy tăng. Sai 5 lần thì chặn mở; mô phỏng lỗi phần cứng không đổi trạng thái.
6. Trả xe chuyển COMPLETED, cập nhật Hub trả/pin; không thể trả lần hai.
7. Hủy/đặt hết hạn giải phóng xe và chỗ trả.
8. Đăng ký → bắt đầu → kết thúc sạc; cổng trở lại AVAILABLE.
9. Trùng cổng hoặc sạc hai phiên đồng thời phải bị từ chối.
10. Hub vượt ngưỡng 90% hoặc số cổng trống <=10% có cảnh báo.
11. Refresh trình duyệt vẫn lưu dữ liệu demo; reset khôi phục đúng trạng thái ban đầu.
12. `npm run build` thành công và trang responsive ở desktop/mobile.

**Lưu ý:** Vì mọi dữ liệu nằm ở browser, các test trên chỉ kiểm tra nhất quán **cục bộ**, không phải kiểm thử cạnh tranh đa người dùng thực, an toàn đăng nhập hay giao dịch production.

## 11. CI Pipeline — tự động chạy test và kiểm tra code smell (bắt buộc)

**Mục tiêu:** Khi có Pull Request (PR) vào `main` hoặc push lên `main`, GitHub Actions tự động kiểm tra chất lượng mã nguồn. **CI là quy trình kiểm thử mã frontend, không phải backend hoặc tính năng nghiệp vụ thứ tư.** Không sử dụng database, server API, tài khoản Google thật hay thiết bị xe/sạc.

### 11.1. Bộ công cụ và cấu hình tối thiểu

- **GitHub Actions**: tạo workflow `.github/workflows/ci.yml` để chạy tự động trên Ubuntu, Node.js **22**, cài bằng `npm ci` từ `package-lock.json` đã commit; dùng `actions/checkout@v4` và `actions/setup-node@v4` với npm cache.
- **Vitest**: chạy **unit test** cho services, reducers, thuật toán, validators; dùng `vitest run` (không phải watch mode trong CI).
- **React Testing Library + @testing-library/user-event + jest-dom + jsdom**: chạy **integration test frontend** giữa page/component + store/router + browser storage giả lập, ví dụ đăng nhập → đặt xe → nhận xe → trả xe. Không kết nối API thật.
- **ESLint + typescript-eslint + eslint-plugin-react-hooks + eslint-plugin-sonarjs**: kiểm tra code smell; ít nhất bao gồm unused imports/variables, React hooks sai quy tắc, logic phức tạp/nhánh thừa, biểu thức dễ gây lỗi và các quy tắc SonarJS hợp lý. **Không mặc định mọi SonarJS rule là lỗi**: cấu hình phù hợp phiên bản plugin và codebase thực tế.
- **TypeScript**: `tsc --noEmit` hoặc `tsc -b` theo cấu hình repo để phát hiện lỗi kiểu; không dùng `any` tràn lan để né lỗi.
- **Build Vite**: `npm run build` phải thành công. Không bắt buộc SonarQube server/Cloud, Docker, database hoặc secret.
- **Code smell gate**: `npm run lint` trả mã lỗi khác 0 nếu có error; cấu hình `--max-warnings 0` nếu nhóm thống nhất dọn sạch cả warning. Dùng rule có mức hợp lý, không tự ý tắt toàn bộ lint để CI xanh.

### 11.2. Cấu trúc file AI phải tạo hoặc điều chỉnh

```text
.github/
  workflows/
    ci.yml
src/
  tests/
    unit/
      auth.test.ts
      passcode.test.ts
      rental.test.ts
      charging.test.ts
      routing.test.ts
      alert.test.ts
    integration/
      login-flow.test.tsx
      rental-flow.test.tsx
      charging-flow.test.tsx
      route-guards.test.tsx
  test/
    setup.ts
eslint.config.js             # hoặc .mjs/.ts phù hợp dự án
vitest.config.ts              # hoặc cấu hình test trong vite.config.ts
package.json
package-lock.json
```

File test có thể nằm tại đường dẫn khác nếu repo đã có quy ước; chỉ yêu cầu phân biệt rõ unit và integration. **Không tạo lại test đã tồn tại chỉ vì khác thư mục**. Trong `src/test/setup.ts`, thêm matchers `@testing-library/jest-dom/vitest`, cleanup sau test, mock/clear `localStorage` và `sessionStorage` giữa các test; cố định thời gian bằng fake timers khi kiểm tra 15 phút đặt xe, 2 giờ/7 ngày session hoặc quá trình sạc.

### 11.3. Scripts bắt buộc trong `package.json`

AI phải hợp nhất các scripts sau với scripts có sẵn (không ghi đè script hợp lệ, điều chỉnh đường dẫn nếu khác):

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "typecheck": "tsc --noEmit",
    "lint": "eslint . --max-warnings 0",
    "test": "vitest run",
    "test:unit": "vitest run src/tests/unit",
    "test:integration": "vitest run src/tests/integration",
    "test:coverage": "vitest run --coverage"
  }
}
```

**Lưu ý kỹ thuật:** `typecheck` ở trên là ví dụ cho repo có `tsconfig` phù hợp. Với template Vite sử dụng project references, hãy dùng `tsc -b --pretty false` thay vì `tsc --noEmit` nếu cần; `build` cũng phải khớp cấu hình `tsconfig` hiện hữu. Cài các devDependencies bằng npm để cập nhật `package-lock.json`: `vitest`, `@vitest/coverage-v8`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `eslint`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-sonarjs` (và package bổ sung thực sự cần thiết cho setup của repo). Cấu hình Vitest nhận `jsdom` cho test UI; dùng đúng `test`/`include` hoặc `projects` theo phiên bản đã cài. **Các scripts phải chạy được thực tế**, không chỉ chép nguyên mẫu khi cấu trúc dự án khác.

### 11.4. Workflow GitHub Actions tham khảo — `.github/workflows/ci.yml`

```yaml
name: Frontend CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

permissions:
  contents: read

jobs:
  quality-and-tests:
    name: Lint, Typecheck, Unit, Integration, Build
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Check code smells (ESLint + SonarJS)
        run: npm run lint

      - name: Type checking
        run: npm run typecheck

      - name: Run unit tests
        run: npm run test:unit

      - name: Run integration tests
        run: npm run test:integration

      - name: Build production bundle
        run: npm run build
```

- Nếu nhánh mặc định của nhóm không phải `main`, đổi `branches` theo nhánh thực tế.
- `npm ci` yêu cầu `package-lock.json` tồn tại và khớp `package.json`; **phải commit lockfile**.
- Không sử dụng `continue-on-error: true` cho lint/test/build; một bước thất bại thì job đỏ. Workflow này chỉ kiểm tra mã, **không tự deploy**.
- Không bật yêu cầu secrets/token bên thứ ba cho MVP; CI chạy hoàn toàn với dữ liệu seed/mock offline. Nếu bản đồ dùng nguồn online tùy chọn, test phải mock hoặc kiểm tra SVG fallback.
- Khuyến nghị bật **branch protection** trên `main` và yêu cầu job `quality-and-tests` thành công trước khi merge (thiết lập bằng GitHub UI nếu nhóm có quyền).

### 11.5. Các ca kiểm thử bắt buộc

| Mức | Nghiệp vụ | Ca kiểm thử tối thiểu |
|---|---|---|
| Unit | Auth/role | Email/mật khẩu đúng/sai; tài khoản khóa; Google mô phỏng giữ vai trò tài khoản đã tồn tại; miền email mới hợp lệ/không hợp lệ; role guard |
| Unit | Session | `rememberMe` 2 giờ/7 ngày, storage tương ứng, session hết hạn/đăng xuất, chặn hành động sau logout |
| Unit | Rental/passcode | Đặt xe phát đúng mã **5 ký tự số** (giữ số 0 đầu); mã gắn với đúng rental; sai 5 lần khóa; mã hết hạn/hủy không dùng được; đúng mã cập nhật state/counters |
| Unit | Hub/routing | Dijkstra chọn đường ngắn nhất; không có tuyến/xe/chỗ trả; xe pin thấp không đủ điều kiện đặt |
| Unit | Charging/alert | Không trùng cổng sạc; hoàn tất/hủy trả cổng; cảnh báo tỷ lệ đỗ >=90% hoặc cổng trống <=10% |
| Integration | Đăng nhập | Render form → login hoặc Google giả lập → điều hướng đúng role → refresh giữ session → logout chặn trang cần quyền |
| Integration | Thuê/nhận/trả | Từ trang Hub chọn xe → đặt thành công → xem passcode → nhập mã ở màn nhận → mở khóa mô phỏng → trả xe; các UI cập nhật cùng store và storage |
| Integration | Ngoại lệ thuê xe | Sai mã đủ 5 lần/xe bị đặt/phiên hết hạn/lỗi mở khóa: hiện cảnh báo phù hợp, không làm hỏng state |
| Integration | Sạc | Chọn cổng → đăng ký → bắt đầu → hoàn tất/hủy → quay lại Hub nhìn thấy trạng thái cổng cập nhật |

- Dùng data fixture riêng cho test, setup/reset browser storage ở `beforeEach` hoặc helper, không phụ thuộc dữ liệu từ lần chạy trước.
- Test các transition chính ở cấp service/reducer, rồi test ít nhất **một happy path tích hợp hoàn chỉnh** cho thuê xe và đăng nhập.
- Test tích hợp có nghĩa là **kết hợp nhiều module UI + store + router**, không phải integration với server (vì MVP không có server).
- Nếu muốn ngưỡng coverage để theo dõi, cấu hình khuyến nghị tối thiểu **70% lines và functions** cho `src/services/`, `src/store/`, `src/utils/`; giai đoạn đầu có thể chỉ xuất báo cáo, sau đó bật gate khi test ổn định. Không đưa HTML/CSS hoặc dữ liệu seed vào yêu cầu coverage.

### 11.6. Lệnh kiểm tra trên máy và tiêu chí chấp nhận CI

```bash
npm install
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration
npm run test:coverage
npm run build
```

Hoàn thành khi: (1) chạy được tất cả scripts trên máy; (2) workflow xuất hiện trong GitHub Actions khi mở PR vào `main` hoặc push `main`; (3) PR có lỗi lint/type/test/build phải bị báo thất bại; (4) sau khi sửa lỗi và push lại thì job xanh; (5) README giải thích cách chạy test, xem coverage và xử lý CI đỏ. **Không tuyên bố CI đã chạy thành công khi chưa thực sự chạy trên repo.**

## 12. Kế hoạch triển khai AI theo từng giai đoạn

**Phase 1 — Khung ứng dụng + CI nền tảng:** Vite/React/TS/Tailwind, router, design tokens, seed, store/localStorage, **email/password + Google mô phỏng, 3 role, session 2 giờ/7 ngày, route guards, logout**, reset dữ liệu. Khởi tạo thêm ESLint, Vitest, React Testing Library, `.github/workflows/ci.yml`, scripts và 1–2 unit test mẫu. Xong khi chạy `npm run dev`, các phiên còn hiệu lực được giữ đúng loại lưu trữ, session hết hạn bị chặn và `npm run lint`, `npm run test:unit` chạy được.

**Phase 2 — Hub & gợi ý đường:** Map SVG, danh sách và bộ lọc Hub, chi tiết 3 tab, Dijkstra và hiển thị tuyến. Xong khi điều hướng/truy vấn chạy từ data TypeScript, không cần API.

**Phase 3 — Thuê xe:** Đặt xe sinh mã 5 số, nhận xe nhập/kiểm tra mã và mô phỏng unlock, khóa sau 5 lần sai, trả/hủy, countdown 15 phút, cập nhật xe và chỗ đỗ, lịch sử, test reducer. Xong khi một hành trình demo hoàn chỉnh hoạt động và lưu sau reload.

**Phase 4 — Sạc:** chọn Hub/cổng, tạo phiên, bắt đầu, tiến trình mô phỏng, kết thúc/hủy, trạng thái và test. Xong khi cổng được giải phóng đúng và không đặt trùng.

**Phase 5 — Cảnh báo + hoàn thiện + kiểm định CI:** dashboard operator chỉ đọc, cảnh báo quá tải, responsive, toast/modal, kiểm thử, README. Bổ sung đủ unit/integration tests và code-smell rules; chạy lint, typecheck, test:unit, test:integration, build; hoàn thiện README. Xong khi build pass, toàn bộ luồng demo được trình diễn từ trình duyệt và các bước CI chạy được trong repo.

Sau mỗi phase, AI cần báo file đã sửa, tính năng đã chạy, cách test, phần chưa làm; tránh code thừa.

## 13. Checklist nghiệm thu

- [ ] Frontend-only; không có backend, API server hay database.
- [ ] Dữ liệu Hub/xe/cổng sạc/tuyến đường nằm trong các file `.ts` hard-code.
- [ ] `localStorage` giữ trạng thái sau refresh, có reset dữ liệu demo.
- [ ] Đúng 3 nhóm chức năng chính + UC01/UC02: phân quyền 3 role, email/mật khẩu, Google mô phỏng, ghi nhớ đăng nhập, thời hạn phiên + 1 nâng cao.
- [ ] Mockup tham khảo đúng các màn hình UI-ST trong PDF; thiết kế responsive.
- [ ] Hub Ga Metro ĐHQG là Hub lớn nhất.
- [ ] Xem Hub, xe, pin, chỗ đỗ, cổng sạc; bản đồ & Dijkstra hoạt động.
- [ ] Đặt xe sinh passcode 5 số riêng theo phiên; nhận xe nhập passcode để mở khóa trong app; chặn ở lần sai thứ 5; giữ trạng thái nếu mở khóa lỗi.
- [ ] Đặt, nhận, trả, hủy và hết hạn 15 phút vận hành đúng logic.
- [ ] Đăng ký, bắt đầu, kết thúc/hủy sạc mô phỏng.
- [ ] Cảnh báo Hub quá tải cập nhật theo state.
- [ ] Không có chức năng IoT/QR thật, thanh toán thật, điều phối hay What-if.
- [ ] Chạy được với `npm install && npm run dev`; `npm run build` thành công.
- [ ] Có `.github/workflows/ci.yml` chạy khi push/PR vào `main` (hoặc nhánh mặc định thực tế).
- [ ] Unit test + integration test chạy bằng Vitest/React Testing Library, bao phủ UC01/02/06/09 và luồng sạc.
- [ ] Có ESLint + SonarJS kiểm tra code smell; TypeScript typecheck; CI fail nếu lint/test/build fail.
- [ ] Có `package-lock.json`, scripts kiểm thử và README hướng dẫn chạy CI cục bộ.

## 14. Điểm đơn giản hóa so với báo cáo gốc

Báo cáo gốc mô tả ứng dụng với nhiều tác nhân, UC, luồng kỹ thuật và trạng thái, còn tài liệu này **chỉ là bản chọn lọc để AI dựng MVP frontend-only**. Các chuyển trạng thái xe/sạc chỉ diễn ra trong bộ nhớ browser và localStorage; tài khoản là tài khoản demo, không xác thực thật; số xe, Hub, cổng, pin, tuyến đường và dung lượng là giả lập. Mở khóa bằng **passcode 5 chữ số sinh lúc đặt xe và nhập trong ứng dụng** (chỉ mô phỏng, không điều khiển xe thật); thay phần sạc thật/lịch sạc thông minh bằng một quy trình sạc demo; thay điều phối/What-if bằng một quy tắc cảnh báo tải đơn giản. Không được mô tả bản demo như hệ thống nhiều người dùng vận hành thực tế.

## 15. Prompt khởi động để dán vào AI coding agent

> Hãy đọc hết file `SMART_EMOBILITY_HUB_MVP_SPEC_CI_UPDATED.md` và PDF báo cáo/mô hình mockup kèm theo. Kiểm tra repository hiện tại và triển khai **Phase 1**, rồi tiếp tục từng phase khi phase trước chạy ổn định. **Tuyệt đối không tạo backend, database, Prisma, Express hoặc API server.** UC01/02 phải có form email/mật khẩu, Google mô phỏng theo domain và role, ghi nhớ session 2 giờ/7 ngày; UC06 sinh passcode 5 số khi đặt thành công, UC09 yêu cầu nhập mã để mô phỏng mở khóa, chặn sau 5 lần sai. Dùng React + TypeScript, các file dữ liệu mẫu hard-code, Context/useReducer hoặc Zustand và localStorage để demo mọi luồng. Tạo website hoạt động thật trên trình duyệt (không chỉ giao diện tĩnh), tập trung đúng 3 nhóm: xem Hub/gợi ý đường, thuê/nhận/trả xe và sạc mô phỏng; thêm một chức năng nâng cao duy nhất là cảnh báo quá tải. Bám mockup UI-ST-02/03/04/05/06 và giao diện sạc từ PDF. **Bắt buộc thiết lập GitHub Actions CI** theo mục 11: mỗi push/PR vào main chạy ESLint + SonarJS (code smell), typecheck, Vitest unit test, React Testing Library integration test và build; thêm scripts, test fixtures, README, không yêu cầu backend hay database. Sau mỗi phase hãy kiểm tra build và mô tả cách chạy, không bổ sung nghiệp vụ ngoài phạm vi.

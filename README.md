# Last-MileExpressLogistics-ParcelTrackingSystem

- **Tên đề tài:** `Last-MileExpressLogistics-ParcelTrackingSystem`
- **Tên ứng dụng web của nhóm:** CloudShip
- **Tên tiếng Việt:** Hệ thống quản lý giao hàng chặng cuối và theo dõi kiện hàng
- **Môn học:** Công nghệ phần mềm (502045), Nhóm 9, Đại học Tôn Đức Thắng
- **Giảng viên hướng dẫn:** ThS. Võ Thị Kim Anh

CloudShip hỗ trợ tạo đơn, tính phí, phân công tài xế, xử lý tại trung tâm phân loại (hub) và theo dõi kiện hàng đến khi giao. Hướng dẫn dưới đây dùng cho bản chạy cục bộ.

## Chức năng theo vai tr

| Người dùng | Thao tác chính |
|---|---|
| Khách hàng | Đăng ký, đăng nhập, tính phí, tạo đơn và xem **Đơn của tôi** |
| Người tra cứu | Dùng mã vận đơn để xem lịch sử trạng thái và vị trí tài xế khi có dữ liệu |
| Tài xế | Xem đơn được giao, xác nhận lấy hàng, xuất phát về hub, gửi GPS và ghi nhận kết quả giao |
| Quản trị viên | Chọn hub đích, gán tài xế khả dụng gần nhất và điều phối giao chặng cuối |
| Nhân viên kho | Chọn hub, xác nhận đã quét mã để tiếp nhận đơn và chuyển tiếp khi cần |

## Kiến trúc và công nghệ

- **Giao diện:** React, TypeScript, Vite, React Router và MapLibre GL. Bản đồ dùng OpenFreeMap và có nền OSM dự phòng.
- **Máy chủ:** NestJS, REST API và Socket.IO. Kiến trúc nguyên khối dạng mô-đun. Máy trạng thái kiểm tra điều kiện chuyển, ghi trạng thái và lịch sử trong cùng giao dịch rồi phát thông báo.
- **Dữ liệu và bảo mật:** PostgreSQL, Prisma, JWT, kiểm tra quyền theo vai trò và giới hạn tần suất HTTP. Webhook ký HMAC-SHA256 có thể bật qua cấu hình.
- **Theo dõi:** Khi kết nối lại, ứng dụng tham gia lại phòng theo dõi và lấy trạng thái, vị trí gần nhất qua REST. Tài xế có thể gửi GPS trình duyệt hoặc dùng nguồn giả lập khi trình duyệt không cung cấp vị trí.

## Chạy nhanh

Cần Git, Docker với Compose v2, và Node.js **22** cho frontend theo CI. Backend trong Docker dùng Node.js **20** và PostgreSQL **16**. Giữ trống các cổng `3000`, `5432` và `5173`.

Mở hai terminal tại thư mục gốc của repo đã tải hoặc giải nén.

**Terminal 1 — API và PostgreSQL**

```bash
cd backend
docker compose up --build -d
docker compose ps
```

Compose chạy migration và seed trước khi khởi động API. Chờ PostgreSQL báo `healthy` và mở `http://localhost:3000/` để kiểm tra HTTP 200. Nếu API chưa lên, xem `docker compose logs api` từ thư mục `backend/`.

**Terminal 2 — giao diện**

```bash
cd Frontend
npm ci
npm run dev -- --strictPort
```

Mở **http://localhost:5173**. Frontend mặc định dùng API thật. Khi cần ghi đè, tạo `Frontend/.env.local` theo [tệp mẫu](./Frontend/.env.example):

```dotenv
VITE_API_BASE_URL=http://localhost:3000
VITE_SOCKET_URL=http://localhost:3000
VITE_USE_MOCK=false
```

Khởi động lại Vite sau khi đổi cấu hình. Nếu đổi địa chỉ frontend, đặt `CORS_ORIGIN` của API khớp origin trên trình duyệt. `VITE_USE_MOCK=true` dùng khi phát triển giao diện. Để demo và nghiệm thu, giữ `false`. Xem thêm [hướng dẫn frontend](./Frontend/README.md) và [cấu hình backend mẫu](./backend/.env.example).

## Tài khoản và kịch bản demo

| Vai trò | Email | Trang đăng nhập | Mật khẩu | Ghi chú |
|---|---|---|---|---|
| Khách hàng | `customer@example.test` | `/login` | Giá trị khi seed | Có thể tự tạo tài khoản tại `/register` |
| Tài xế 1 | `shipper1@example.test` | `/driver/login` | Giá trị khi seed | Dùng tài khoản được gán cho đơn |
| Tài xế 2 | `shipper2@example.test` | `/driver/login` | Giá trị khi seed | Dùng tài khoản được gán cho đơn |
| Quản trị viên | `admin@example.test` | `/ops/login` | Giá trị khi seed | Gán và điều phối |
| Nhân viên kho | `warehouse@example.test` | `/ops/login` | Giá trị khi seed | Tiếp nhận và chuyển hub |

Có thể đặt `DEMO_SEED_PASSWORD` trong `backend/.env` **trước lần seed đầu**. Dùng tối thiểu 12 ký tự và tối đa 72 byte. Nếu không đặt, dùng giá trị mặc định cục bộ khai báo trong [Compose](./backend/docker-compose.yml). Seed giữ mật khẩu của tài khoản đã tồn tại. Tài khoản tự đăng ký dùng mật khẩu người dùng đã chọn. [Mã seed](./backend/prisma/seed.ts)

1. **Khách hàng:** đăng nhập, tạo đơn tại `/new`, sao chép mã vận đơn và mở `/tracking/<mã>` ở tab khách.
2. **Quản trị viên:** tại `/ops`, chọn hub đích rồi bấm **Gán tài xế gần nhất**.
3. **Tài xế được gán:** mở `/driver`, bấm **Đã lấy hàng**, rồi **Xuất phát về hub**.
4. **Nhân viên kho:** chọn đúng hub đích, tích **Đã quét mã vận đơn tại hub** và bấm **Tiếp nhận tại hub**.
5. **Quản trị viên:** bấm **Điều phối giao chặng cuối**. Dùng tài khoản tài xế nhận phân công mới, có thể khác tài xế lấy hàng.
6. **Tài xế chặng cuối:** khi đơn đang giao, bật chia sẻ vị trí nếu demo GPS. Nhập mã tham chiếu bằng chứng và bấm **Giao thành công**. Tab khách hiển thị `DELIVERED` trong lịch sử.

## API và sự kiện tiêu biểu

| REST API | Công dụng |
|---|---|
| `POST /auth/login` | Đăng nhập và nhận JWT |
| `POST /api/parcels/calculate-fee` | Tính phí |
| `POST /api/parcels` · `GET /api/parcels/mine` | Tạo đơn · lấy đơn của tài khoản đang đăng nhập ở chế độ API thật |
| `GET /api/parcels/assigned/mine` | Xem phân công của tài xế |
| `PATCH /api/parcels/:id/assign-courier` · `PATCH /api/parcels/:id/status` | Gán tài xế · cập nhật theo quyền và máy trạng thái |
| `GET /api/public/track/:code` | Tra cứu công khai và lấy dữ liệu gần nhất |

Client theo dõi gửi `join:parcel` và `leave:parcel`. Tài xế gửi `driver:location` qua socket có JWT. Máy chủ phát `parcel.status.updated`, `parcel.delivery.completed` và `parcel.location.updated`. Xem [OpenAPI](./docs/openapi-spec.yaml).

## Cấu trúc repo

```text
Frontend/           Giao diện khách, tài xế và vận hành
backend/            API, gateway, Prisma, seed và kiểm thử backend
docs/               SRS, User Story, UML, OpenAPI và minh chứng
.github/workflows/  Quy trình kiểm thử tự động
TEAM.md             Phân công
README.md           Hướng dẫn bàn giao
```

## Kiểm thử và nghiệm thu

| Mốc | Kết quả có minh chứng |
|---|---|
| [CI #122](https://github.com/Lilian576/Last-MileExpressLogistics-ParcelTrackingSystem/actions/runs/47675794085) · `87e15c2` | Workflow tự động thành công trên commit `87e15c2be5300a9ea57d98c5daeb51b77df21d28`. Cấu hình và lệnh chạy nằm trong [workflow CI](./.github/workflows/ci.yml). |
| Q03 lịch sử · `9b2603a` | Luồng giao thành công có trạng thái `DELIVERED` và phân công hoàn tất. Xem [log DB](./docs/evidence/q03-db-verification-9b2603a.log) và [ảnh trang khách](./docs/evidence/q03-customer-delivered.png). |
| 07/12/2026 · `87e15c2` | Nghiệm thu cục bộ trên Chromium với API thật và PostgreSQL 15 tạm. Menu, tên tài khoản và đăng xuất đạt cho bốn vai trò. Q03-04 đạt với **GPS giả lập**: cùng tab khách nhận vị trí bị lỡ sau reconnect rồi tiếp tục nhận vị trí mới mà không F5. Ảnh và log thuộc gói minh chứng nghiệm thu 07/12 đi kèm hồ sơ bàn giao. |

[Checklist M4 trên repo](./docs/M4_ACCEPTANCE_CHECKLIST.md) ghi nhận một lượt cũ chưa xác minh reconnect. Kết quả ngày 07/12 là lượt riêng trên SHA mới. Chưa xác minh GPS phần cứng trong lượt này. Để chạy kiểm thử giao diện, dùng `npm test` trong `Frontend/`. Với backend, dùng `npm test -- --runInBand` trong `backend/` sau khi cài phụ thuộc. Các bước chuẩn bị PostgreSQL, migration, seed và chạy E2E xem trong workflow CI.

## Quy trình phát triển và phân công

Nhóm truy vết từ [SRS](./docs/SRS.md) và [User Story](./docs/issues/README.md) qua [UML/ERD](./docs/uml/README.md), hợp đồng API, hiện thực trên nhánh tính năng, Pull Request, CI và nghiệm thu. Xem [hồ sơ Git](./docs/GIT_SUBMISSION.md) và [phân công](./TEAM.md).

| Thành viên | Phụ trách |
|---|---|
| M1 · Hoàng Ngọc Mỹ Anh | Giao diện, tracking và trải nghiệm theo vai trò |
| M2 · Lê Thị Như Quỳnh | API tính phí, vòng đời đơn, gán tài xế, realtime, webhook và tích hợp |
| M3 · Nguyễn Hoàng Thảo Vy | Prisma/PostgreSQL, máy trạng thái, xác thực và tài liệu thiết kế/API |
| M4 · Phạm Gia Liêm | Kiểm thử tự động, CI, Docker và nghiệm thu |

## Hạn chế và tài liệu bàn giao

Điều phối dùng khoảng cách Haversine để chọn tài xế khả dụng. Các phép chuyển xử lý giao lại và quá hạn đã có quy tắc nhưng chưa có tác vụ nền tự kích hoạt. Chưa có kết quả kiểm thử tải được xác minh để công bố. Khi đưa ra môi trường công khai, cần rà lại CORS, giới hạn tần suất và quyền tham gia phòng tracking.

Báo cáo cuối kỳ và gói minh chứng nghiệm thu đi kèm hồ sơ nộp môn. Tài liệu trong repo gồm [SRS](./docs/SRS.md), [mô hình UML/ERD](./docs/uml/README.md), [OpenAPI](./docs/openapi-spec.yaml) và [hướng dẫn tích hợp](./docs/INTEGRATION.md).

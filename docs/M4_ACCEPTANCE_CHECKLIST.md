# M4 - Checklist nghiệm thu

## Nghiệm thu frontend sau merge — 07/12/2026

- **Commit đã nghiệm thu:** `87e15c2be5300a9ea57d98c5daeb51b77df21d28`.
- **Môi trường:** Chromium, frontend và backend thật, PostgreSQL 15 tạm.
- **Menu, tên tài khoản và đăng xuất:** PASS với khách hàng, tài xế, quản trị viên và nhân viên kho. Khi phiên khách hàng và quản trị viên cùng tồn tại, đăng xuất quản trị viên vẫn giữ phiên khách hàng.
- **Q03-04 — Kết nối lại:** PASS với GPS giả lập. Khi tab khách offline, backend vẫn nhận vị trí tài xế. Sau khi khôi phục mạng, cùng tab khách tự hiển thị vị trí bị lỡ lúc 12:23:50 và nhận tiếp vị trí mới lúc 12:24:01 (giờ Việt Nam), không tải lại trang.
- **GPS phần cứng:** Chưa xác minh trong lượt này.
- **Minh chứng:** Ảnh và log nằm trong gói `CloudShip_Nghiem_thu_87e15c2.zip` đi kèm hồ sơ bàn giao.
- **Kiểm thử tự động:** [LastMile CI #122](https://github.com/Lilian576/Last-MileExpressLogistics-ParcelTrackingSystem/actions/runs/47675794085) đã chạy thành công trên cùng commit.

## Hồ sơ nghiệm thu ngày 26/11/2026

**Thời điểm ghi nhận:** 18:21, giờ Việt Nam.  
**Tóm tắt:** Q01/Q02 có kết quả CI và Docker Compose đạt trên SHA ứng viên. Q03 xác nhận luồng giao thành công. Ca kết nối lại chưa xác minh được trong lượt này và đã được kiểm tra lại vào ngày 07/12 như ghi ở trên.

### SHA và CI

- **SHA ứng viên đã nghiệm thu:** `9b2603aa8fb9e08db3d5f355beefe41bb9ed3d9a`.
- **CI:** [LastMile CI #115](https://github.com/Lilian576/Last-MileExpressLogistics-ParcelTrackingSystem/actions/runs/45773545059) chạy thành công trên SHA ứng viên.
- **Kiểm thử tự động:** Backend đạt 57/57 kiểm thử đơn vị với độ bao phủ dòng mã 75,09%. Cả 5 ca Jest E2E và 2 ca Playwright API đều đạt. Kiểm tra lint, test, build frontend và build backend đều đạt.
- **Docker Compose:** `docker compose up --build -d` chạy thành công. PostgreSQL báo `healthy`, cả 5 migration và seed hoàn tất, API trả HTTP 200.
- **Minh chứng:** [Log Docker Compose](./evidence/q03-compose-9b2603a.log) và [log đối chiếu cơ sở dữ liệu](./evidence/q03-db-verification-9b2603a.log).

### Q03 — Luồng giao hàng và cập nhật trạng thái

- Luồng giao diện từ tạo đơn đến `DELIVERED` đạt. Cơ sở dữ liệu xác nhận trạng thái cuối `DELIVERED`, phân công lấy hàng và giao chặng cuối đã hoàn tất, lịch sử có đủ 7 trạng thái.
- Trang khách nhận thay đổi trạng thái mà không cần F5. Năm thời gian quan sát được lần lượt là **100, 101, 180, 105 và 213 ms**. Đây là số đo gần đúng từ lượt nghiệm thu, chưa đo độ trễ từ thao tác đến khi giao diện hiển thị bằng công cụ chuyên dụng.
- Ảnh minh chứng: [trang khách](./evidence/q03-customer-delivered.png), [trang tài xế](./evidence/q03-driver-delivered.png) và [màn hình vận hành](./evidence/q03-ops-delivered.png).

### Q03 — Kết nối lại chưa xác minh ở lượt 26/11

- **Đơn kiểm tra:** `PCL19443f19944ab74cbac02dc02249d44f`, trạng thái `OUT_FOR_DELIVERY`, tài xế Demo Shipper 2 đã bật chia sẻ vị trí.
- **Quan sát:** Khoảng 18:13, giao diện tài xế hiển thị nhãn `GPS thiết bị` và mốc gửi tăng từ 18:13:31 lên 18:13:51. Tab khách vẫn báo mất kết nối, giữ vị trí cũ `10.78123, 106.70568` từ 16:16:07. Nhãn trên giao diện chưa đủ để xác minh nguồn GPS phần cứng.
- **Điều kiện kiểm tra:** DevTools trên tab khách hiển thị `Disabled: No throttling`, nhưng yêu cầu vẫn lỗi `net::ERR_INTERNET_DISCONNECTED` hoặc `TypeError: Failed to fetch`. Không bấm F5 và không bấm giao thành công.
- **Kết quả:** Chưa quan sát được khách tự đồng bộ vị trí bị lỡ hoặc nhận vị trí mới. Vì tab khách chưa khôi phục mạng, chưa đủ căn cứ để xác định nguyên nhân thuộc ứng dụng.

### Bản sửa và kiểm thử tại thời điểm 26/11

- Frontend lấy vị trí GPS từ dữ liệu tra cứu, đồng bộ sau khi máy chủ xác nhận đã tham gia phòng theo dõi, bỏ qua tọa độ cũ và chỉ báo kết nối thời gian thực sau khi tham gia phòng thành công.
- Kiểm thử tự động trên mã đã sửa tại thời điểm đó: frontend đạt **16/16** ca tracking và reconnect, lint và build đạt. Backend đạt **15/15** ca trong `parcels.service.spec.ts` và build đạt.
- Tại thời điểm ghi nhận, các thay đổi trên chưa được commit và SHA của frontend đang chạy tại `localhost:5174` chưa được xác minh. Vì vậy, lượt quan sát trên giao diện ngày 26/11 chưa đủ căn cứ để kết luận bản sửa reconnect đã đạt.

## Cách chạy lại ca Q03-04

1. Khởi động frontend và backend từ phiên bản cần nghiệm thu. Đặt `VITE_USE_MOCK=false` và ghi SHA thực tế của bản đang chạy.
2. Mở trang tài xế và trang tra cứu khách ở hai tab riêng. Chỉ chuyển tab khách sang `Offline`. Giữ tab tài xế online và đợi tài xế gửi vị trí mới.
3. Chuyển cùng tab khách về `No throttling`, không bấm F5. Kiểm tra khách tự hiển thị vị trí bị lỡ và tiếp tục nhận vị trí mới sau đó.
4. Ghi kết quả PASS khi quan sát được cả hai lần cập nhật. Lưu SHA, nguồn GPS và ảnh hoặc video của lượt kiểm tra.

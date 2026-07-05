# TÀI LIỆU API BACKEND

## Website Đặt Và Quản Lý Tour Du Lịch Trong Nước

Tài liệu này mô tả các API của backend phục vụ đề tài luận văn tốt nghiệp: xây dựng website đặt và quản lý tour du lịch trong nước. Backend sử dụng Node.js, Express, SQL Server và JWT.

## 1. Thông Tin Chung

**Base URL**

```txt
http://localhost:5000/api/v1
```

**Health check**

```http
GET /
GET /health
```

**Định dạng response thành công**

```json
{
  "success": true,
  "message": "Thông báo thành công",
  "data": {}
}
```

Một số API danh sách có thêm phân trang:

```json
{
  "success": true,
  "message": "Lấy danh sách thành công",
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10
  }
}
```

**Định dạng response lỗi**

```json
{
  "success": false,
  "message": "Thông báo lỗi",
  "error": "ERROR_CODE"
}
```

**Xác thực**

Các API yêu cầu đăng nhập cần gửi JWT ở header:

```txt
Authorization: Bearer <TOKEN>
```

**Nhóm quyền**

```txt
Khách hàng
Admin / Quản trị viên
```

Tài khoản bị khóa không được đăng nhập và token cũ của tài khoản bị khóa cũng không được truy cập API.

## 2. Quy Ước Nghiệp Vụ Chính

Hệ thống quản lý tour du lịch trong nước theo các thực thể chính: quyền, người dùng, khu vực, địa điểm, danh mục tour, tour, lịch tour, đặt tour, hành khách, thanh toán, yêu cầu tour đoàn và lịch sử trạng thái booking.

Các quy tắc nghiệp vụ quan trọng:

- Tour chỉ quản lý thông tin khách sạn và phương tiện dưới dạng mô tả, không tách thành phân hệ riêng.
- Một tour có thể đi qua nhiều địa điểm thông qua bảng trung gian `TOUR_DIADIEM`.
- Giá tour được quản lý theo từng lịch khởi hành trong `LICHTOUR`.
- Khi tạo booking, hệ thống kiểm tra lịch còn mở bán và đủ số chỗ.
- Tổng hành khách khai báo phải bằng `so_nguoi_lon + so_tre_em`.
- Giá người lớn, giá trẻ em và phụ thu áp dụng tại thời điểm đặt được lưu lại trong `DATTOUR`.
- Số chỗ được trừ khi tạo booking và hoàn lại khi booking bị hủy hợp lệ.
- Khách hàng chỉ được tự hủy booking nếu còn ít nhất 20 ngày trước ngày khởi hành.
- Booking dưới 20 ngày trước ngày khởi hành phải thanh toán toàn bộ.
- Tiền cọc tối thiểu bằng 25% tổng tiền booking.
- Chỉ thanh toán có trạng thái `Đã xác nhận` mới được tính vào doanh thu và số tiền đã thanh toán.
- Hệ thống không tự động xử lý hoàn tiền.
- Yêu cầu tour đoàn chỉ áp dụng cho đoàn từ 20 khách trở lên.
- Một yêu cầu tour đoàn chỉ được tạo một tour riêng.

**Trạng thái tài khoản**

```txt
Hoạt động
Bị khóa
```

**Trạng thái tour**

```txt
Đang hoạt động
Tạm ngưng
Ngừng bán
```

**Trạng thái lịch tour**

```txt
Còn chỗ
Hết chỗ
Tạm ngưng
Đã khởi hành
Đã kết thúc
```

**Trạng thái booking**

```txt
Chờ thanh toán
Chờ xác nhận thanh toán
Đã đặt cọc
Đã xác nhận
Đã hủy
Đã hoàn thành
```

**Trạng thái thanh toán**

```txt
Chờ xác nhận
Đã xác nhận
Từ chối
```

**Trạng thái yêu cầu tour đoàn**

```txt
Chờ tư vấn
Đang xử lý
Đã báo giá
Đã tạo tour
Đã hủy
```

## 3. Auth APIs

### 3.1. Đăng Ký

```http
POST /auth/register
```

**Quyền:** Công khai

**Body**

```json
{
  "ho_ten": "Nguyễn Văn A",
  "email": "user@gmail.com",
  "mat_khau": "123456",
  "so_dien_thoai": "0909123456",
  "dia_chi": "TP. Hồ Chí Minh"
}
```

**Ghi chú**

- `ho_ten`, `email`, `mat_khau` là bắt buộc.
- Email không được trùng.
- Tài khoản đăng ký mặc định là khách hàng.

### 3.2. Đăng Nhập

```http
POST /auth/login
```

**Quyền:** Công khai

**Body**

```json
{
  "email": "user@gmail.com",
  "mat_khau": "123456"
}
```

**Response data**

```json
{
  "token": "jwt_token",
  "user": {
    "ma_nguoi_dung": 2,
    "ho_ten": "Nguyễn Văn A",
    "email": "user@gmail.com",
    "quyen": "Khách hàng"
  }
}
```

## 4. Tours APIs

### 4.1. Lấy Danh Sách Tour Công Khai

```http
GET /tours
```

**Quyền:** Công khai

**Query**

| Tên | Kiểu | Mô tả |
| --- | --- | --- |
| `keyword` | string | Tìm theo tên, mô tả hoặc địa điểm |
| `ma_khu_vuc` | number | Lọc theo khu vực của địa điểm chính của tour |
| `ma_danh_muc` | number | Lọc theo danh mục |
| `page` | number | Trang hiện tại, mặc định 1 |
| `limit` | number | Số dòng mỗi trang, mặc định 10 |

Chỉ trả về tour có trạng thái `Đang hoạt động`.

### 4.2. Xem Chi Tiết Tour

```http
GET /tours/:id
```

**Quyền:** Công khai

Trả về thông tin tour, danh mục, địa điểm, mô tả khách sạn, phương tiện, dịch vụ bao gồm, dịch vụ không bao gồm và quy định tour.

### 4.3. Xem Lịch Khởi Hành Của Tour

```http
GET /tours/:id/schedules
```

**Quyền:** Công khai

Trả về các lịch khởi hành tương lai có trạng thái `Còn chỗ` hoặc `Hết chỗ`.

## 5. Bookings APIs

### 5.1. Tạo Booking

```http
POST /bookings
```

**Quyền:** Khách hàng đã đăng nhập

**Body**

```json
{
  "ma_lich": 1,
  "so_nguoi_lon": 2,
  "so_tre_em": 1,
  "phu_thu": 0,
  "yeu_cau_phong_don": false,
  "ten_lien_he": "Nguyễn Văn A",
  "sdt_lien_he": "0909123456",
  "email_lien_he": "user@gmail.com",
  "ghi_chu": "Cần tư vấn thêm",
  "hanh_khach": [
    {
      "ho_ten": "Nguyễn Văn A",
      "ngay_sinh": "1998-01-01",
      "gioi_tinh": "Nam",
      "loai_khach": "Người lớn",
      "so_giay_to": "012345678901",
      "ghi_chu": null
    },
    {
      "ho_ten": "Nguyễn Văn B",
      "ngay_sinh": "2018-01-01",
      "gioi_tinh": "Nam",
      "loai_khach": "Trẻ em",
      "so_giay_to": null,
      "ghi_chu": null
    }
  ]
}
```

**Quy tắc**

- `ma_lich`, `ten_lien_he`, `sdt_lien_he`, `email_lien_he` là bắt buộc.
- Danh sách `hanh_khach` là bắt buộc.
- Số hành khách phải khớp tổng số người lớn và trẻ em.
- Loại khách hợp lệ: `Người lớn`, `Trẻ em`.
- Lịch tour phải có trạng thái `Còn chỗ`.
- Số chỗ còn lại phải đủ.
- Nếu `yeu_cau_phong_don = true`, hệ thống tự áp dụng `phu_thu_phong_don` của lịch khởi hành.

**Response data**

```json
{
  "ma_dat_tour": 1,
  "ma_booking": "BK20260001",
  "tong_tien": 12000000,
  "tien_coc_toi_thieu": 3000000,
  "trang_thai_booking": "Chờ thanh toán"
}
```

### 5.2. Xem Booking Của Tôi

```http
GET /bookings/my
```

**Quyền:** Khách hàng đã đăng nhập

**Alias đang được hỗ trợ**

```http
GET /bookings/me
```

### 5.3. Xem Chi Tiết Booking Của Tôi

```http
GET /bookings/my/:id
```

**Quyền:** Khách hàng đã đăng nhập

**Alias đang được hỗ trợ**

```http
GET /bookings/:id
```

Trả về thông tin booking, tour, lịch tour, hành khách, thanh toán và lịch sử trạng thái.

### 5.4. Khách Hàng Hủy Booking

```http
PATCH /bookings/:id/cancel
```

**Quyền:** Khách hàng đã đăng nhập

**Alias đang được hỗ trợ**

```http
PUT /bookings/:id/cancel
```

**Body**

```json
{
  "ly_do_huy": "Tôi có việc bận nên không thể tham gia"
}
```

**Quy tắc**

- Chỉ chủ booking được hủy.
- Chỉ được tự hủy nếu còn ít nhất 20 ngày trước ngày khởi hành.
- Khi hủy hợp lệ, booking chuyển sang `Đã hủy` và số chỗ được hoàn lại.

## 6. Payments APIs

### 6.1. Khởi Tạo Thanh Toán VNPay Sandbox

```http
POST /payments/vnpay/create-url
```

**Quyền:** Chủ booking, bao gồm tài khoản khách vãng lai có guest token

**Body**

```json
{
  "ma_dat_tour": 1,
  "loai_thanh_toan": "Đặt cọc",
  "so_tien": 3000000
}
```

**Response data**

```json
{
  "payment_url": "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?...",
  "ma_thanh_toan": 10,
  "ma_dat_tour": 1,
  "so_tien": 3000000,
  "het_han_luc": "2026-06-23T08:15:00.000Z"
}
```

Frontend chuyển trình duyệt đến `payment_url`. Phiên thanh toán có hiệu lực 15 phút và sử dụng nhóm ngân hàng nội địa `VNBANK`.

**Biến môi trường backend**

```env
FRONTEND_URL=http://localhost:5173
VNPAY_TMN_CODE=your_vnpay_tmn_code
VNPAY_HASH_SECRET=your_vnpay_hash_secret
VNPAY_PAYMENT_URL=https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
VNPAY_RETURN_URL=http://localhost:5000/api/v1/payments/vnpay/return
```

### 6.2. VNPay Return Và IPN

```http
GET /payments/vnpay/return
GET /payments/vnpay/ipn
```

Hai endpoint này không yêu cầu JWT vì được VNPay gọi trực tiếp. Backend xác minh chữ ký HMAC-SHA512, mã website, mã thanh toán và số tiền trước khi cập nhật giao dịch.

- `return`: nhận kết quả khi trình duyệt quay về và chuyển tiếp đến `/payment/vnpay-return` của frontend.
- `ipn`: nhận thông báo máy chủ từ VNPay và trả về `{ "RspCode", "Message" }`.
- Chỉ giao dịch có `vnp_ResponseCode = 00` và `vnp_TransactionStatus = 00` mới được xác nhận.
- IPN khi triển khai phải là URL HTTPS công khai và được cấu hình trong tài khoản VNPay.

### 6.3. Gửi Thanh Toán Thủ Công

```http
POST /payments
```

**Quyền:** Khách hàng đã đăng nhập

**Body**

```json
{
  "ma_dat_tour": 1,
  "phuong_thuc": "Chuyển khoản",
  "loai_thanh_toan": "Đặt cọc",
  "so_tien": 3000000,
  "noi_dung_chuyen_khoan": "Thanh toan coc BK20260001",
  "ma_giao_dich": "GD123456",
  "ghi_chu": "Khách đã chuyển khoản"
}
```

**Phương thức hợp lệ**

```txt
Chuyển khoản
Tiền mặt
Thanh toán tại công ty
```

**Loại thanh toán hợp lệ**

```txt
Đặt cọc
Thanh toán toàn bộ
Thanh toán còn lại
```

**Quy tắc**

- Booking phải thuộc người dùng hiện tại.
- Booking đã hủy hoặc đã hoàn thành không được thanh toán.
- Thanh toán gửi lên ban đầu có trạng thái `Chờ xác nhận`.
- Tổng số tiền đang chờ xác nhận và đã xác nhận không được vượt quá tổng tiền booking.
- Nếu thanh toán cọc, số tiền phải đạt tối thiểu 25% tổng tiền booking.
- Nếu còn dưới 20 ngày trước ngày khởi hành và chưa có thanh toán xác nhận, khách phải thanh toán toàn bộ.

Endpoint này được giữ lại cho thanh toán tiền mặt hoặc quy trình xác nhận thủ công của quản trị viên.

### 6.4. Xem Danh Sách Thanh Toán Của Booking

```http
GET /payments/booking/:maDatTour
```

**Quyền:** Chủ booking hoặc admin

**Alias đang được hỗ trợ**

```http
GET /payments/bookings/:id/payments
```

### 6.5. Xem Tóm Tắt Thanh Toán Của Booking

```http
GET /payments/booking/:maDatTour/summary
```

**Quyền:** Chủ booking hoặc admin

**Alias đang được hỗ trợ**

```http
GET /payments/bookings/:id/payment-summary
```

**Response data gồm**

```txt
Tổng tiền booking
Số tiền đã xác nhận
Số tiền chờ xác nhận
Số tiền bị từ chối
Số tiền còn lại
Tiền cọc tối thiểu
Số ngày trước khởi hành
```

## 7. Tour Requests APIs

### 7.1. Khách Hàng Gửi Yêu Cầu Tour Đoàn

```http
POST /tour-requests
```

**Quyền:** Khách hàng đã đăng nhập

**Body**

```json
{
  "ten_khach_hang": "Công ty ABC",
  "so_dien_thoai": "0909123456",
  "email": "abc@gmail.com",
  "so_luong_khach": 25,
  "dia_diem_mong_muon": "Đà Nẵng - Hội An - Huế",
  "ngay_du_kien": "2026-08-20",
  "ngan_sach_du_kien": 150000000,
  "yeu_cau_khac": "Khách sạn 4 sao, có gala dinner"
}
```

**Quy tắc**

- Chỉ nhận yêu cầu từ 20 khách trở lên.
- Ngày dự kiến không được nhỏ hơn ngày hiện tại.
- Trạng thái ban đầu là `Chờ tư vấn`.

### 7.2. Xem Yêu Cầu Tour Đoàn Của Tôi

```http
GET /tour-requests/my
```

**Quyền:** Khách hàng đã đăng nhập

### 7.3. Xem Chi Tiết Yêu Cầu Tour Đoàn Của Tôi

```http
GET /tour-requests/my/:id
```

**Quyền:** Khách hàng đã đăng nhập

Chỉ chủ yêu cầu được xem chi tiết.

## 8. Admin Master Data APIs

Tất cả API trong nhóm này yêu cầu quyền `Admin` hoặc `Quản trị viên`.

### 8.1. Danh Mục Tour

```http
GET /admin/master-data/categories
POST /admin/master-data/categories
PATCH /admin/master-data/categories/:id
```

**Query GET**

| Tên | Kiểu | Mô tả |
| --- | --- | --- |
| `keyword` | string | Tìm theo tên hoặc mô tả |
| `page` | number | Trang hiện tại |
| `limit` | number | Số dòng mỗi trang |

**Body POST/PATCH**

```json
{
  "ten_danh_muc": "Tour nghỉ dưỡng",
  "mo_ta": "Tour phù hợp nghỉ dưỡng gia đình"
}
```

### 8.2. Khu Vực

```http
GET /admin/master-data/regions
POST /admin/master-data/regions
PATCH /admin/master-data/regions/:id
```

**Body POST/PATCH**

```json
{
  "ten_khu_vuc": "Miền Trung",
  "mo_ta": "Các tour biển, nghỉ dưỡng và di sản văn hóa"
}
```

### 8.3. Địa Điểm

```http
GET /admin/master-data/destinations
POST /admin/master-data/destinations
PATCH /admin/master-data/destinations/:id
```

**Query GET**

| Tên | Kiểu | Mô tả |
| --- | --- | --- |
| `keyword` | string | Tìm theo địa điểm, tỉnh thành hoặc khu vực |
| `ma_khu_vuc` | number | Lọc theo khu vực |
| `page` | number | Trang hiện tại |
| `limit` | number | Số dòng mỗi trang |

**Body POST/PATCH**

```json
{
  "ma_khu_vuc": 2,
  "ten_dia_diem": "Đà Nẵng",
  "tinh_thanh": "Đà Nẵng",
  "mo_ta": "Thành phố biển hiện đại",
  "hinh_anh": "danang.jpg"
}
```

## 9. Admin Tours APIs

Tất cả API trong nhóm này yêu cầu quyền `Admin` hoặc `Quản trị viên`.

### 9.1. Lấy Danh Sách Tour Quản Trị

```http
GET /admin/tours
```

**Query**

| Tên | Kiểu | Mô tả |
| --- | --- | --- |
| `keyword` | string | Tìm theo tên, mô tả hoặc danh mục |
| `ma_danh_muc` | number | Lọc theo danh mục |
| `trang_thai` | string | Lọc theo trạng thái tour |
| `la_tour_rieng` | boolean | Lọc tour riêng |
| `page` | number | Trang hiện tại |
| `limit` | number | Số dòng mỗi trang |

### 9.2. Tạo Tour

```http
POST /admin/tours
```

**Body**

```json
{
  "ma_danh_muc": 3,
  "ma_yeu_cau": null,
  "ten_tour": "Tour Đà Nẵng - Hội An - Huế 4N3Đ",
  "mo_ta": "Tour biển và di sản miền Trung",
  "lich_trinh_chi_tiet": "Ngày 1: Đà Nẵng. Ngày 2: Hội An...",
  "so_ngay": 4,
  "so_dem": 3,
  "co_may_bay": true,
  "khach_san_mo_ta": "Khách sạn tiêu chuẩn 3 sao",
  "phuong_tien_mo_ta": "Máy bay và xe du lịch",
  "dich_vu_bao_gom": "Vé máy bay, khách sạn, xe, vé tham quan",
  "dich_vu_khong_bao_gom": "Chi phí cá nhân, VAT",
  "quy_dinh_tour": "Khách vui lòng có mặt đúng giờ",
  "hinh_dai_dien": "danang-hoian-hue.jpg",
  "la_tour_rieng": false,
  "trang_thai": "Đang hoạt động",
  "dia_diems": [
    {
      "ma_dia_diem": 4,
      "thu_tu_tham_quan": 1,
      "la_dia_diem_chinh": true
    },
    {
      "ma_dia_diem": 5,
      "thu_tu_tham_quan": 2,
      "la_dia_diem_chinh": false
    }
  ]
}
```

**Quy tắc**

- `ma_danh_muc`, `ten_tour`, `so_ngay`, `so_dem` là bắt buộc.
- `so_ngay` phải lớn hơn 0, `so_dem` không được âm.
- Nếu có `ma_yeu_cau`, yêu cầu tour đoàn phải tồn tại, chưa hủy và chưa được tạo tour riêng.
- Không được lặp địa điểm trong `dia_diems`.

### 9.3. Xem Chi Tiết Tour Quản Trị

```http
GET /admin/tours/:id
```

### 9.4. Cập Nhật Tour

```http
PATCH /admin/tours/:id
```

Body giống tạo tour, có thể gửi một phần các trường cần cập nhật. Nếu gửi `dia_diems`, hệ thống thay thế danh sách địa điểm của tour bằng danh sách mới.

### 9.5. Cập Nhật Trạng Thái Tour

```http
PATCH /admin/tours/:id/status
```

**Body**

```json
{
  "trang_thai": "Tạm ngưng"
}
```

## 10. Admin Schedules APIs

Tất cả API trong nhóm này yêu cầu quyền `Admin` hoặc `Quản trị viên`.

### 10.1. Lấy Danh Sách Lịch Tour

```http
GET /admin/schedules
```

**Query**

| Tên | Kiểu | Mô tả |
| --- | --- | --- |
| `keyword` | string | Tìm theo tên tour |
| `ma_tour` | number | Lọc theo tour |
| `trang_thai` | string | Lọc theo trạng thái lịch |
| `page` | number | Trang hiện tại |
| `limit` | number | Số dòng mỗi trang |

### 10.2. Tạo Lịch Tour

```http
POST /admin/schedules
```

**Body**

```json
{
  "ma_tour": 1,
  "ngay_khoi_hanh": "2026-07-30",
  "ngay_ket_thuc": "2026-08-01",
  "so_cho_toi_da": 40,
  "so_cho_con_lai": 40,
  "gia_nguoi_lon": 4500000,
  "gia_tre_em": 3000000,
  "phu_thu_phong_don": 800000,
  "trang_thai": "Còn chỗ"
}
```

**Quy tắc**

- Tour phải tồn tại.
- Ngày kết thúc phải lớn hơn hoặc bằng ngày khởi hành.
- Số chỗ tối đa phải lớn hơn 0.
- Số chỗ còn lại không được âm và không được lớn hơn số chỗ tối đa.
- Giá và phụ thu không được âm.

### 10.3. Xem Chi Tiết Lịch Tour

```http
GET /admin/schedules/:id
```

### 10.4. Cập Nhật Lịch Tour

```http
PATCH /admin/schedules/:id
```

Body giống tạo lịch tour, có thể gửi một phần các trường cần cập nhật. Khi giảm `so_cho_toi_da`, giá trị mới không được nhỏ hơn số chỗ đã đặt.

### 10.5. Cập Nhật Trạng Thái Lịch Tour

```http
PATCH /admin/schedules/:id/status
```

**Body**

```json
{
  "trang_thai": "Tạm ngưng"
}
```

## 11. Admin Bookings APIs

Tất cả API trong nhóm này yêu cầu quyền `Admin` hoặc `Quản trị viên`.

### 11.1. Lấy Danh Sách Booking

```http
GET /admin/bookings
```

**Query**

| Tên | Kiểu | Mô tả |
| --- | --- | --- |
| `keyword` | string | Tìm theo mã booking, khách hàng, liên hệ hoặc tên tour |
| `status` | string | Lọc theo trạng thái booking |
| `fromDate` | date | Lọc từ ngày đặt |
| `toDate` | date | Lọc đến ngày đặt |
| `page` | number | Trang hiện tại |
| `limit` | number | Số dòng mỗi trang |

### 11.2. Xem Chi Tiết Booking

```http
GET /admin/bookings/:id
```

Trả về thông tin booking, hành khách, thanh toán và lịch sử trạng thái.

### 11.3. Cập Nhật Trạng Thái Booking

```http
PATCH /admin/bookings/:id/status
```

**Body**

```json
{
  "trang_thai_booking": "Đã xác nhận",
  "ghi_chu": "Khách đã thanh toán đủ"
}
```

**Quy tắc**

- Trạng thái phải thuộc danh sách trạng thái booking hợp lệ.
- Không cập nhật booking đã hủy hoặc đã hoàn thành.
- Không chuyển sang `Đã đặt cọc` nếu chưa thanh toán đủ 25%.
- Không chuyển sang `Đã xác nhận` nếu chưa thanh toán đủ toàn bộ.
- Mỗi lần đổi trạng thái được ghi vào lịch sử trạng thái booking.

### 11.4. Admin Hủy Booking

```http
PATCH /admin/bookings/:id/cancel
```

**Body**

```json
{
  "ly_do_huy": "Khách yêu cầu hủy qua điện thoại"
}
```

Khi hủy, booking chuyển sang `Đã hủy`, lưu ngày hủy, lý do hủy và hoàn lại số chỗ.

### 11.5. Xem Booking Theo Lịch Tour

```http
GET /admin/bookings/schedule/:maLich
```

Trả về tổng quan lịch tour và danh sách booking thuộc lịch đó.

## 12. Admin Payments APIs

Các API trong nhóm này yêu cầu đăng nhập và quyền admin. Service sẽ kiểm tra quyền admin trước khi xử lý.

### 12.1. Admin Xác Nhận Thanh Toán

```http
PATCH /admin/payments/:id/confirm
```

**Alias đang được hỗ trợ**

```http
PUT /admin/payments/:id/confirm
```

**Body**

```json
{
  "ghi_chu": "Thông tin chuyển khoản hợp lệ"
}
```

**Quy tắc**

- Thanh toán phải tồn tại.
- Chỉ thanh toán đang `Chờ xác nhận` mới được xác nhận.
- Sau khi xác nhận, booking được trigger SQL cập nhật trạng thái phù hợp.

### 12.2. Admin Từ Chối Thanh Toán

```http
PATCH /admin/payments/:id/reject
```

**Alias đang được hỗ trợ**

```http
PUT /admin/payments/:id/reject
```

**Body**

```json
{
  "ghi_chu": "Không tìm thấy giao dịch chuyển khoản"
}
```

Thanh toán bị từ chối không được tính vào số tiền đã thanh toán và doanh thu.

## 13. Admin Tour Requests APIs

Tất cả API trong nhóm này yêu cầu quyền `Admin` hoặc `Quản trị viên`.

### 13.1. Lấy Danh Sách Yêu Cầu Tour Đoàn

```http
GET /admin/tour-requests
```

**Query**

| Tên | Kiểu | Mô tả |
| --- | --- | --- |
| `keyword` | string | Tìm theo khách hàng, SĐT, email, địa điểm hoặc tour đã tạo |
| `status` | string | Lọc theo trạng thái yêu cầu |
| `page` | number | Trang hiện tại |
| `limit` | number | Số dòng mỗi trang |

### 13.2. Xem Chi Tiết Yêu Cầu Tour Đoàn

```http
GET /admin/tour-requests/:id
```

### 13.3. Cập Nhật Trạng Thái Yêu Cầu

```http
PATCH /admin/tour-requests/:id/status
```

**Body**

```json
{
  "trang_thai": "Đang xử lý"
}
```

Không nên chuyển ngược trạng thái nếu yêu cầu đã ở trạng thái `Đã tạo tour`.

### 13.4. Tạo Tour Riêng Từ Yêu Cầu

```http
POST /admin/tour-requests/:id/create-private-tour
```

**Body**

```json
{
  "ma_danh_muc": 4,
  "ten_tour": "Tour đoàn riêng Đà Nẵng - Hội An - Huế 3N2Đ",
  "mo_ta": "Tour riêng thiết kế theo yêu cầu cho đoàn công ty.",
  "lich_trinh_chi_tiet": "Ngày 1: Đà Nẵng. Ngày 2: Hội An. Ngày 3: Huế.",
  "so_ngay": 3,
  "so_dem": 2,
  "co_may_bay": true,
  "khach_san_mo_ta": "Khách sạn 4 sao.",
  "phuong_tien_mo_ta": "Xe du lịch đời mới.",
  "dich_vu_bao_gom": "Xe, khách sạn, ăn uống, vé tham quan, hướng dẫn viên.",
  "dich_vu_khong_bao_gom": "Chi phí cá nhân, VAT.",
  "quy_dinh_tour": "Áp dụng theo hợp đồng tour đoàn.",
  "hinh_dai_dien": null,
  "trang_thai": "Tạm ngưng"
}
```

**Quy tắc**

- Yêu cầu phải tồn tại và có từ 20 khách trở lên.
- Không tạo tour từ yêu cầu đã hủy.
- Không tạo tour lần hai từ cùng một yêu cầu.
- Tour tạo ra có `la_tour_rieng = 1` và liên kết `ma_yeu_cau`.
- Yêu cầu được chuyển sang trạng thái `Đã tạo tour`.

## 14. Admin Dashboard APIs

Tất cả API trong nhóm này yêu cầu quyền `Admin` hoặc `Quản trị viên`.

### 14.1. Dashboard Tổng Quan

```http
GET /admin/dashboard/overview
```

**Query**

| Tên | Kiểu | Mô tả |
| --- | --- | --- |
| `fromDate` | date | Lọc từ ngày |
| `toDate` | date | Lọc đến ngày |

**Dữ liệu gồm**

```txt
Tổng tour đang hoạt động
Tổng lịch khởi hành
Tổng booking
Tổng booking hiệu lực
Tổng booking đã hủy
Tổng khách hàng
Tổng hành khách
Tổng doanh thu đã xác nhận
Tổng tiền còn lại phải thu
Số thanh toán chờ xác nhận
Số yêu cầu tour đoàn chờ xử lý
```

### 14.2. Thống Kê Doanh Thu Theo Tháng

```http
GET /admin/dashboard/revenue?year=2026
```

Doanh thu chỉ tính các thanh toán `Đã xác nhận`.

### 14.3. Thống Kê Booking

```http
GET /admin/dashboard/bookings?year=2026
```

Trả về thống kê booking theo tháng và theo trạng thái.

### 14.4. Lịch Tour Sắp Khởi Hành

```http
GET /admin/dashboard/upcoming-schedules?limit=10
```

### 14.5. Top Tour

```http
GET /admin/dashboard/top-tours?metric=revenue&limit=10
```

**Metric hợp lệ**

```txt
revenue
bookings
```

### 14.6. Việc Cần Xử Lý

```http
GET /admin/dashboard/pending-actions
```

Trả về các thanh toán chờ xác nhận và yêu cầu tour đoàn đang chờ xử lý.

## 15. Admin Users APIs

Tất cả API trong nhóm này yêu cầu quyền `Admin` hoặc `Quản trị viên`.

### 15.1. Lấy Danh Sách Người Dùng

```http
GET /admin/users
```

**Query**

| Tên | Kiểu | Mô tả |
| --- | --- | --- |
| `keyword` | string | Tìm theo họ tên, email hoặc số điện thoại |
| `ma_quyen` | number | Lọc theo quyền |
| `trang_thai` | string | Lọc theo trạng thái tài khoản |
| `page` | number | Trang hiện tại |
| `limit` | number | Số dòng mỗi trang |

### 15.2. Lấy Danh Sách Quyền

```http
GET /admin/users/roles
```

### 15.3. Xem Chi Tiết Người Dùng

```http
GET /admin/users/:id
```

Trả về thông tin tài khoản, quyền, trạng thái, thống kê booking, số tiền đã thanh toán và booking gần đây.

### 15.4. Khóa Hoặc Mở Khóa Tài Khoản

```http
PATCH /admin/users/:id/status
```

**Body**

```json
{
  "trang_thai": "Bị khóa"
}
```

**Quy tắc**

- Admin không được tự khóa chính mình.
- Admin không được khóa tài khoản quản trị viên khác.
- Trạng thái hợp lệ: `Hoạt động`, `Bị khóa`.

### 15.5. Đổi Quyền Người Dùng

```http
PATCH /admin/users/:id/role
```

**Body**

```json
{
  "ma_quyen": 2
}
```

**Quy tắc**

- Admin không được tự thay đổi quyền của chính mình.
- Admin không được thay đổi quyền của tài khoản quản trị viên khác.
- Quyền mới phải tồn tại trong bảng `QUYEN`.

## 16. Mã Lỗi Thường Gặp

| Mã lỗi | Ý nghĩa |
| --- | --- |
| `NO_TOKEN` | Không gửi token |
| `INVALID_TOKEN` | Token không hợp lệ hoặc hết hạn |
| `ACCOUNT_LOCKED` | Tài khoản bị khóa |
| `FORBIDDEN` | Không có quyền truy cập |
| `MISSING_FIELDS` | Thiếu trường bắt buộc |
| `EMAIL_EXISTS` | Email đã tồn tại |
| `INVALID_LOGIN` | Email hoặc mật khẩu không đúng |
| `TOUR_NOT_FOUND` | Không tìm thấy tour |
| `SCHEDULE_NOT_FOUND` | Không tìm thấy lịch tour |
| `SCHEDULE_NOT_OPEN` | Lịch tour không còn mở bán |
| `NOT_ENOUGH_SEATS` | Không đủ số chỗ |
| `PASSENGERS_REQUIRED` | Thiếu danh sách hành khách |
| `PASSENGER_COUNT_NOT_MATCH` | Số hành khách không khớp |
| `PASSENGER_TYPE_NOT_MATCH` | Loại hành khách không khớp |
| `BOOKING_NOT_FOUND` | Không tìm thấy booking |
| `BOOKING_CANCELLED` | Booking đã hủy |
| `BOOKING_COMPLETED` | Booking đã hoàn thành |
| `BOOKING_ALREADY_PAID` | Booking đã thanh toán đủ |
| `PAYMENT_EXCEED_TOTAL` | Số tiền thanh toán vượt tổng tiền còn lại |
| `DEPOSIT_NOT_ENOUGH` | Tiền cọc dưới 25% |
| `FULL_PAYMENT_REQUIRED` | Booking dưới 20 ngày phải thanh toán toàn bộ |
| `PAYMENT_NOT_FOUND` | Không tìm thấy thanh toán |
| `PAYMENT_ALREADY_PROCESSED` | Thanh toán đã được xử lý |
| `TOUR_REQUEST_NOT_FOUND` | Không tìm thấy yêu cầu tour đoàn |
| `TOUR_REQUEST_CANCELLED` | Yêu cầu tour đoàn đã hủy |
| `TOUR_REQUEST_ALREADY_HAS_TOUR` | Yêu cầu tour đoàn đã được tạo tour |

## 17. Checklist Test Theo Luồng Nghiệp Vụ

**Auth**

| STT | Trường hợp | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Đăng ký tài khoản mới | Thành công |
| 2 | Đăng ký email đã tồn tại | Báo lỗi `EMAIL_EXISTS` |
| 3 | Đăng nhập đúng thông tin | Trả về JWT |
| 4 | Đăng nhập sai mật khẩu | Báo lỗi `INVALID_LOGIN` |
| 5 | Đăng nhập tài khoản bị khóa | Báo lỗi `ACCOUNT_LOCKED` |
| 6 | Dùng token cũ của tài khoản bị khóa | Không được truy cập API |

**Tour Và Lịch Tour**

| STT | Trường hợp | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Xem danh sách tour công khai | Chỉ hiện tour đang hoạt động |
| 2 | Xem chi tiết tour tồn tại | Thành công |
| 3 | Xem tour không tồn tại | Báo lỗi |
| 4 | Xem lịch khởi hành của tour | Thành công |
| 5 | Admin tạo/cập nhật tour | Thành công |
| 6 | Admin tạo lịch có ngày kết thúc nhỏ hơn ngày khởi hành | Báo lỗi |
| 7 | Admin giảm số chỗ tối đa nhỏ hơn số chỗ đã đặt | Báo lỗi |

**Booking**

| STT | Trường hợp | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Tạo booking khi đủ chỗ | Thành công |
| 2 | Tạo booking khi không đủ chỗ | Báo lỗi `NOT_ENOUGH_SEATS` |
| 3 | Số hành khách không khớp | Báo lỗi |
| 4 | Xem booking của tôi | Thành công |
| 5 | Khách hủy booking trước ngày khởi hành từ 20 ngày trở lên | Thành công |
| 6 | Khách hủy booking dưới 20 ngày trước khởi hành | Báo lỗi |
| 7 | Hủy booking thì số chỗ được hoàn lại | Đúng |
| 8 | Mỗi lần đổi trạng thái booking có lịch sử | Đúng |

**Thanh Toán**

| STT | Trường hợp | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Gửi thanh toán đặt cọc đủ 25% | Thành công |
| 2 | Gửi thanh toán đặt cọc dưới 25% | Báo lỗi `DEPOSIT_NOT_ENOUGH` |
| 3 | Booking dưới 20 ngày gửi đặt cọc | Báo lỗi `FULL_PAYMENT_REQUIRED` |
| 4 | Gửi thanh toán vượt tổng tiền còn lại | Báo lỗi `PAYMENT_EXCEED_TOTAL` |
| 5 | Admin xác nhận thanh toán | Thành công |
| 6 | Admin từ chối thanh toán | Thành công |
| 7 | Thanh toán bị từ chối không tính vào doanh thu | Đúng |
| 8 | Thanh toán đã xác nhận được tính vào số tiền đã thanh toán | Đúng |

**Yêu Cầu Tour Đoàn**

| STT | Trường hợp | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Khách gửi yêu cầu từ 20 khách trở lên | Thành công |
| 2 | Khách gửi yêu cầu dưới 20 khách | Báo lỗi |
| 3 | Khách xem yêu cầu của mình | Thành công |
| 4 | Admin cập nhật trạng thái yêu cầu | Thành công |
| 5 | Admin tạo tour riêng từ yêu cầu | Thành công |
| 6 | Tạo tour riêng lần hai từ cùng yêu cầu | Báo lỗi |
| 7 | Tạo tour từ yêu cầu đã hủy | Báo lỗi |

**Admin Users Và Dashboard**

| STT | Trường hợp | Kết quả mong đợi |
| --- | --- | --- |
| 1 | Admin xem danh sách người dùng | Thành công |
| 2 | Admin khóa khách hàng | Thành công |
| 3 | Admin tự khóa chính mình | Báo lỗi |
| 4 | Admin khóa admin khác | Báo lỗi |
| 5 | Admin đổi quyền khách hàng | Thành công |
| 6 | Admin đổi quyền admin khác | Báo lỗi |
| 7 | Dashboard doanh thu chỉ tính thanh toán đã xác nhận | Đúng |
| 8 | Dashboard không tính thanh toán từ chối vào doanh thu | Đúng |

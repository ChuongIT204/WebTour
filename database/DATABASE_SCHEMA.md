# DATABASE_SCHEMA.md - QL_TOUR_DULICH

Tài liệu này mô tả schema database hiện tại của dự án **Website Đặt và Quản Lý Tour Du Lịch Trong Nước**. Backend phải tuân thủ tài liệu này khi viết query, service, controller và validate nghiệp vụ.

Database hiện tại vẫn là:

```txt
QL_TOUR_DULICH
```

Database cũ đã được migrate theo ERD/lược đồ quan hệ mới. Không tạo database mới.

---

# 1. Danh sách bảng chính

Database chỉ sử dụng 13 bảng chính:

```txt
QUYEN
NGUOIDUNG
KHUVUC
DIADIEM
DANHMUCTOUR
YEUCAUTOURDOAN
TOUR
TOUR_DIADIEM
LICHTOUR
DATTOUR
HANHKHACH
THANHTOAN
LICHSUTRANGTHAIBOOKING
```

Không sử dụng các bảng backup, bảng test hoặc bảng cũ.

---

# 2. QUYEN

```txt
QUYEN(
    ma_quyen INT PRIMARY KEY,
    ten_quyen NVARCHAR(50),
    mo_ta NVARCHAR(255)
)
```

Dữ liệu chính:

```txt
Admin
Khách hàng
```

Quan hệ:

```txt
QUYEN 1 - N NGUOIDUNG
```

---

# 3. NGUOIDUNG

```txt
NGUOIDUNG(
    ma_nguoi_dung INT PRIMARY KEY,
    ma_quyen INT FOREIGN KEY REFERENCES QUYEN(ma_quyen),
    ho_ten NVARCHAR(150),
    email NVARCHAR(150),
    mat_khau NVARCHAR(255),
    so_dien_thoai NVARCHAR(20),
    dia_chi NVARCHAR(255),
    trang_thai NVARCHAR(30),
    ngay_tao DATETIME2
)
```

Trạng thái hợp lệ:

```txt
Hoạt động
Bị khóa
```

Backend cần đảm bảo:

```txt
- Mật khẩu được mã hóa bằng bcrypt.
- Tài khoản Bị khóa không được đăng nhập.
- Token cũ của tài khoản Bị khóa cũng không được tiếp tục sử dụng.
```

---

# 4. KHUVUC

```txt
KHUVUC(
    ma_khu_vuc INT PRIMARY KEY,
    ten_khu_vuc NVARCHAR(100),
    mo_ta NVARCHAR(500)
)
```

Ví dụ dữ liệu:

```txt
Miền Bắc
Miền Trung
Miền Nam
```

Quan hệ:

```txt
KHUVUC 1 - N DIADIEM
```

---

# 5. DIADIEM

```txt
DIADIEM(
    ma_dia_diem INT PRIMARY KEY,
    ma_khu_vuc INT FOREIGN KEY REFERENCES KHUVUC(ma_khu_vuc),
    ten_dia_diem NVARCHAR(150),
    tinh_thanh NVARCHAR(100),
    mo_ta NVARCHAR(1000),
    hinh_anh NVARCHAR(500)
)
```

Quan hệ:

```txt
DIADIEM N - N TOUR thông qua TOUR_DIADIEM
```

---

# 6. DANHMUCTOUR

```txt
DANHMUCTOUR(
    ma_danh_muc INT PRIMARY KEY,
    ten_danh_muc NVARCHAR(100),
    mo_ta NVARCHAR(500)
)
```

Ví dụ dữ liệu:

```txt
Tour khám phá
Tour nghỉ dưỡng
Tour biển đảo
Tour hành hương
Tour miền Tây
Tour cuối tuần
```

Quan hệ:

```txt
DANHMUCTOUR 1 - N TOUR
```

---

# 7. YEUCAUTOURDOAN

```txt
YEUCAUTOURDOAN(
    ma_yeu_cau INT PRIMARY KEY,
    ma_nguoi_dung INT FOREIGN KEY REFERENCES NGUOIDUNG(ma_nguoi_dung),
    ten_khach_hang NVARCHAR(150),
    so_dien_thoai NVARCHAR(20),
    email NVARCHAR(150),
    so_luong_khach INT,
    dia_diem_mong_muon NVARCHAR(255),
    ngay_du_kien DATE,
    ngan_sach_du_kien DECIMAL(18,2),
    yeu_cau_khac NVARCHAR(1000),
    trang_thai NVARCHAR(50),
    ngay_gui DATETIME2
)
```

Trạng thái hợp lệ:

```txt
Chờ tư vấn
Đang xử lý
Đã báo giá
Đã tạo tour
Đã hủy
```

Luật nghiệp vụ:

```txt
- Tour đoàn chỉ nhận từ 20 khách trở lên.
- so_luong_khach phải >= 20.
- Khi admin tạo tour riêng từ yêu cầu, TOUR.ma_yeu_cau phải trỏ về YEUCAUTOURDOAN.ma_yeu_cau.
- TOUR.la_tour_rieng = 1 nếu là tour riêng.
```

Không dùng bảng cũ:

```txt
YEUCAUTUVAN
```

Tên bảng đúng:

```txt
YEUCAUTOURDOAN
```

---

# 8. TOUR

```txt
TOUR(
    ma_tour INT PRIMARY KEY,
    ma_danh_muc INT FOREIGN KEY REFERENCES DANHMUCTOUR(ma_danh_muc),
    nguoi_tao INT FOREIGN KEY REFERENCES NGUOIDUNG(ma_nguoi_dung),
    ma_yeu_cau INT NULL FOREIGN KEY REFERENCES YEUCAUTOURDOAN(ma_yeu_cau),
    ten_tour NVARCHAR(255),
    mo_ta NVARCHAR(1000),
    lich_trinh_chi_tiet NVARCHAR(MAX),
    so_ngay INT,
    so_dem INT,
    co_may_bay BIT,
    khach_san_mo_ta NVARCHAR(1000),
    phuong_tien_mo_ta NVARCHAR(1000),
    dich_vu_bao_gom NVARCHAR(MAX),
    dich_vu_khong_bao_gom NVARCHAR(MAX),
    quy_dinh_tour NVARCHAR(MAX),
    hinh_dai_dien NVARCHAR(500),
    la_tour_rieng BIT,
    trang_thai NVARCHAR(50),
    ngay_tao DATETIME2
)
```

Trạng thái hợp lệ:

```txt
Đang hoạt động
Tạm ngưng
Ngừng bán
```

Lưu ý rất quan trọng:

```txt
TOUR không lưu giá.
TOUR không có gia_goc.
TOUR không có gia_khuyen_mai.
```

Backend không được query, insert hoặc update:

```txt
gia_goc
gia_khuyen_mai
```

Giá tour phải lấy từ `LICHTOUR`.

---

# 9. TOUR_DIADIEM

```txt
TOUR_DIADIEM(
    ma_tour INT FOREIGN KEY REFERENCES TOUR(ma_tour),
    ma_dia_diem INT FOREIGN KEY REFERENCES DIADIEM(ma_dia_diem),
    thu_tu_tham_quan INT,
    la_dia_diem_chinh BIT,
    PRIMARY KEY(ma_tour, ma_dia_diem)
)
```

Ý nghĩa:

```txt
- Một tour có nhiều địa điểm.
- Một địa điểm có thể thuộc nhiều tour.
- thu_tu_tham_quan dùng để sắp xếp thứ tự điểm tham quan.
- la_dia_diem_chinh dùng để xác định địa điểm chính của tour.
```

Backend cần dùng bảng này khi:

```txt
- Lọc tour theo khu vực.
- Lọc tour theo địa điểm.
- Hiển thị địa điểm trong chi tiết tour.
- Admin tạo/sửa tour và gắn địa điểm.
```

---

# 10. LICHTOUR

```txt
LICHTOUR(
    ma_lich INT PRIMARY KEY,
    ma_tour INT FOREIGN KEY REFERENCES TOUR(ma_tour),
    ngay_khoi_hanh DATE,
    ngay_ket_thuc DATE,
    so_cho_toi_da INT,
    so_cho_con_lai INT,
    gia_nguoi_lon DECIMAL(18,2),
    gia_tre_em DECIMAL(18,2),
    phu_thu_phong_don DECIMAL(18,2),
    trang_thai NVARCHAR(50)
)
```

Trạng thái hợp lệ:

```txt
Còn chỗ
Hết chỗ
Tạm ngưng
Đã khởi hành
Đã kết thúc
```

Luật nghiệp vụ:

```txt
- ngay_ket_thuc >= ngay_khoi_hanh.
- so_cho_con_lai không được nhỏ hơn 0.
- so_cho_con_lai không được lớn hơn so_cho_toi_da.
- Giá tour nằm ở LICHTOUR, không nằm ở TOUR.
```

Khi frontend cần hiển thị "Giá từ", backend nên lấy:

```sql
MIN(gia_nguoi_lon)
```

của các lịch tour còn chỗ.

---

# 11. DATTOUR

```txt
DATTOUR(
    ma_dat_tour INT PRIMARY KEY,
    ma_nguoi_dung INT FOREIGN KEY REFERENCES NGUOIDUNG(ma_nguoi_dung),
    ma_lich INT FOREIGN KEY REFERENCES LICHTOUR(ma_lich),
    ma_booking NVARCHAR(30),
    so_nguoi_lon INT,
    so_tre_em INT,
    phu_thu DECIMAL(18,2),
    tong_tien DECIMAL(18,2),
    gia_nguoi_lon_ap_dung DECIMAL(18,2),
    gia_tre_em_ap_dung DECIMAL(18,2),
    phu_thu_phong_don_ap_dung DECIMAL(18,2),
    ten_lien_he NVARCHAR(150),
    sdt_lien_he NVARCHAR(20),
    email_lien_he NVARCHAR(150),
    ghi_chu NVARCHAR(1000),
    trang_thai_booking NVARCHAR(50),
    ngay_dat DATETIME2,
    ngay_huy DATETIME2,
    ly_do_huy NVARCHAR(1000)
)
```

Trạng thái hợp lệ:

```txt
Chờ thanh toán
Chờ xác nhận thanh toán
Đã đặt cọc
Đã xác nhận
Đã hủy
Đã hoàn thành
```

Luật nghiệp vụ khi tạo booking:

```txt
- Phải kiểm tra lịch tour còn đủ chỗ.
- Phải lưu giá tại thời điểm đặt.
- Lấy giá từ LICHTOUR:
  gia_nguoi_lon
  gia_tre_em
  phu_thu_phong_don
- Lưu vào DATTOUR:
  gia_nguoi_lon_ap_dung
  gia_tre_em_ap_dung
  phu_thu_phong_don_ap_dung
```

Công thức tổng tiền:

```txt
tong_tien =
so_nguoi_lon * gia_nguoi_lon_ap_dung
+ so_tre_em * gia_tre_em_ap_dung
+ phu_thu
```

Trong đó:

```txt
phu_thu có thể bao gồm phụ thu phòng đơn hoặc phụ thu khác.
```

---

# 12. HANHKHACH

```txt
HANHKHACH(
    ma_hanh_khach INT PRIMARY KEY,
    ma_dat_tour INT FOREIGN KEY REFERENCES DATTOUR(ma_dat_tour),
    ho_ten NVARCHAR(150),
    ngay_sinh DATE,
    gioi_tinh NVARCHAR(10),
    loai_khach NVARCHAR(20),
    so_giay_to NVARCHAR(50),
    ghi_chu NVARCHAR(500)
)
```

Giá trị hợp lệ của `gioi_tinh`:

```txt
Nam
Nữ
Khác
```

Giá trị hợp lệ của `loai_khach`:

```txt
Người lớn
Trẻ em
```

Luật nghiệp vụ:

```txt
- Một booking có nhiều hành khách.
- Tổng số hành khách phải bằng so_nguoi_lon + so_tre_em trong DATTOUR.
- Backend tạo booking phải insert danh sách hành khách nếu frontend gửi lên.
```

---

# 13. THANHTOAN

```txt
THANHTOAN(
    ma_thanh_toan INT PRIMARY KEY,
    ma_dat_tour INT FOREIGN KEY REFERENCES DATTOUR(ma_dat_tour),
    nguoi_xac_nhan INT NULL FOREIGN KEY REFERENCES NGUOIDUNG(ma_nguoi_dung),
    phuong_thuc NVARCHAR(50),
    loai_thanh_toan NVARCHAR(50),
    so_tien DECIMAL(18,2),
    noi_dung_chuyen_khoan NVARCHAR(500),
    trang_thai_thanh_toan NVARCHAR(50),
    ma_giao_dich NVARCHAR(100),
    ngay_thanh_toan DATETIME2,
    ngay_xac_nhan DATETIME2,
    ghi_chu NVARCHAR(1000)
)
```

Phương thức hợp lệ:

```txt
Chuyển khoản
Tiền mặt
Thanh toán tại công ty
```

Loại thanh toán hợp lệ:

```txt
Đặt cọc
Thanh toán toàn bộ
Thanh toán còn lại
```

Trạng thái hợp lệ:

```txt
Chờ xác nhận
Đã xác nhận
Từ chối
```

Lưu ý rất quan trọng:

```txt
THANHTOAN không có anh_bien_lai.
```

Backend không được query, insert hoặc update:

```txt
anh_bien_lai
```

Luật nghiệp vụ:

```txt
- Một booking có thể có nhiều lần thanh toán.
- Chỉ thanh toán có trạng thái Đã xác nhận mới tính vào số tiền đã thanh toán.
- Chỉ thanh toán Đã xác nhận mới tính vào doanh thu.
- Tổng thanh toán đã xác nhận không được vượt quá tong_tien của DATTOUR.
- Nếu đặt cọc, số tiền cọc tối thiểu là 25% tong_tien.
- Nếu còn dưới 20 ngày trước ngày khởi hành thì phải thanh toán toàn bộ.
- Không được tạo thanh toán cho booking Đã hủy.
```

---

# 14. LICHSUTRANGTHAIBOOKING

```txt
LICHSUTRANGTHAIBOOKING(
    ma_lich_su INT PRIMARY KEY,
    ma_dat_tour INT FOREIGN KEY REFERENCES DATTOUR(ma_dat_tour),
    nguoi_thuc_hien INT NULL FOREIGN KEY REFERENCES NGUOIDUNG(ma_nguoi_dung),
    trang_thai_cu NVARCHAR(50),
    trang_thai_moi NVARCHAR(50),
    thoi_gian DATETIME2,
    ghi_chu NVARCHAR(1000)
)
```

Luật nghiệp vụ:

```txt
- Khi booking đổi trạng thái, phải ghi lịch sử.
- Các thao tác cần ghi lịch sử:
  + Tạo booking
  + Xác nhận thanh toán làm đổi trạng thái booking
  + Hủy booking
  + Admin cập nhật trạng thái booking
  + Hoàn thành booking
```

---

# 15. Stored Procedure hiện có

Database có các stored procedure nghiệp vụ:

```txt
SP_XACNHAN_THANHTOAN
SP_TUCHOI_THANHTOAN
SP_KHACH_HUY_BOOKING
```

Backend admin payment nên gọi:

```txt
SP_XACNHAN_THANHTOAN
SP_TUCHOI_THANHTOAN
```

Backend khách hủy booking nên gọi:

```txt
SP_KHACH_HUY_BOOKING
```

Không nên tự update trạng thái thanh toán/booking lung tung nếu stored procedure đã xử lý.

---

# 16. Trigger

Hệ thống xử lý cập nhật số chỗ, hủy booking và xác nhận thanh toán thông qua backend service kết hợp stored procedure.

Trigger không được sử dụng trong phiên bản hiện tại để tránh trùng lặp logic nghiệp vụ. Nếu database thật còn các trigger cũ như `TRG_DATTOUR_GIAM_CHO`, `TRG_DATTOUR_HOAN_CHO_KHI_HUY`, `TRG_THANHTOAN_KHONG_VUOT_TONGTIEN` thì cần tắt hoặc không bật lại khi backend service/stored procedure đã xử lý nghiệp vụ tương ứng.

---

# 17. Quy tắc backend bắt buộc tuân thủ

```txt
1. Không dùng TOUR.gia_goc.
2. Không dùng TOUR.gia_khuyen_mai.
3. Không dùng THANHTOAN.anh_bien_lai.
4. Không dùng bảng YEUCAUTUVAN.
5. Giá tour lấy từ LICHTOUR.
6. Booking lưu giá áp dụng vào DATTOUR.
7. Booking phải insert HANHKHACH.
8. Tour nhiều địa điểm phải dùng TOUR_DIADIEM.
9. Dashboard doanh thu chỉ tính THANHTOAN.trang_thai_thanh_toan = 'Đã xác nhận'.
10. Tour đoàn chỉ nhận từ 20 khách trở lên.
11. Tài khoản Bị khóa không được login và không được dùng token cũ.
12. Trạng thái phải dùng đúng tiếng Việt có dấu như schema.
```

---

# 18. Từ khóa cần scan trong backend

Khi kiểm tra backend, hãy tìm toàn bộ các từ khóa sau:

```txt
anh_bien_lai
gia_goc
gia_khuyen_mai
YEUCAUTUVAN
YEUCAUTOURDOAN
phu_thu_phong_don
phu_thu_phong_don_ap_dung
gia_nguoi_lon_ap_dung
gia_tre_em_ap_dung
TOUR_DIADIEM
HANHKHACH
LICHSUTRANGTHAIBOOKING
```

Nếu thấy backend còn dùng field/bảng đã bỏ như:

```txt
anh_bien_lai
gia_goc
gia_khuyen_mai
YEUCAUTUVAN
```

thì phải sửa cho khớp database hiện tại.

---

# 19. Mục tiêu kiểm tra backend

Khi audit backend, cần kiểm tra các module:

```txt
auth
tours
bookings
payments
adminPayments
adminBookings
tourRequests
adminTourRequests
adminDashboard
adminUsers
adminMasterData
adminTours
adminSchedules
```

Cần xác định:

```txt
- Module nào còn dùng sai field.
- Module nào còn dùng sai bảng.
- Module nào còn dùng sai trạng thái.
- Module nào thiếu validate nghiệp vụ.
- Module nào có nguy cơ crash sau khi database đổi.
```

Bước đầu tiên chỉ audit và báo cáo. Chưa tự sửa code nếu chưa được yêu cầu.

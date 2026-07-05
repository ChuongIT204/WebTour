const { sql, connectDB } = require("../../config/db");
const { BOOKING_STATUS, PAYMENT_STATUS } = require("../../utils/domainConstants");

function isAdmin(user) {
  const role = user?.quyen || user?.role || user?.ten_quyen;
  return role === "Admin" || role === "Quản trị viên";
}

async function getPaymentById(pool, maThanhToan) {
  const result = await pool.request()
    .input("ma_thanh_toan", sql.Int, maThanhToan)
    .input("paymentConfirmed", sql.NVarChar(100), PAYMENT_STATUS.CONFIRMED)
    .query(`
      SELECT
        tt.ma_thanh_toan,
        tt.ma_dat_tour,
        tt.so_tien,
        tt.trang_thai_thanh_toan,
        dt.tong_tien,
        dt.trang_thai_booking,
        ISNULL(confirmed.so_tien_da_xac_nhan, 0) AS so_tien_da_xac_nhan
      FROM THANHTOAN tt
      INNER JOIN DATTOUR dt ON dt.ma_dat_tour = tt.ma_dat_tour
      OUTER APPLY (
        SELECT SUM(so_tien) AS so_tien_da_xac_nhan
        FROM THANHTOAN
        WHERE ma_dat_tour = tt.ma_dat_tour
          AND trang_thai_thanh_toan = @paymentConfirmed
          AND ma_thanh_toan <> tt.ma_thanh_toan
      ) confirmed
      WHERE tt.ma_thanh_toan = @ma_thanh_toan;
    `);

  return result.recordset[0];
}

async function getAllPayments(query = {}) {
  const pool = await connectDB();

  const page = Number(query.page) > 0 ? Number(query.page) : 1;
  const limit = Number(query.limit) > 0 ? Number(query.limit) : 10;
  const offset = (page - 1) * limit;
  const keyword = query.keyword || null;
  const status = query.status || null;
  const fromDate = query.fromDate || null;
  const toDate = query.toDate || null;

  const request = pool.request()
    .input("offset", sql.Int, offset)
    .input("limit", sql.Int, limit)
    .input("keyword", sql.NVarChar(255), keyword ? `%${keyword}%` : null)
    .input("status", sql.NVarChar(100), status)
    .input("fromDate", sql.Date, fromDate)
    .input("toDate", sql.Date, toDate);

  const result = await request.query(`
    SELECT
      tt.ma_thanh_toan,
      tt.ma_dat_tour,
      tt.phuong_thuc,
      tt.loai_thanh_toan,
      tt.so_tien,
      tt.noi_dung_chuyen_khoan,
      tt.trang_thai_thanh_toan,
      tt.ma_giao_dich,
      tt.ngay_thanh_toan,
      tt.ngay_xac_nhan,
      tt.ghi_chu,

      dt.ma_booking,
      dt.ten_lien_he,
      dt.email_lien_he,
      dt.sdt_lien_he,
      dt.tong_tien,
      dt.trang_thai_booking,

      kh.ho_ten AS ten_khach_hang,
      kh.email AS email_tai_khoan,
      kh.so_dien_thoai AS sdt_tai_khoan,

      t.ma_tour,
      t.ten_tour,

      admin.ho_ten AS ten_nguoi_xac_nhan,

      COUNT(*) OVER() AS total_rows
    FROM THANHTOAN tt
    INNER JOIN DATTOUR dt ON dt.ma_dat_tour = tt.ma_dat_tour
    INNER JOIN NGUOIDUNG kh ON kh.ma_nguoi_dung = dt.ma_nguoi_dung
    INNER JOIN LICHTOUR lt ON lt.ma_lich = dt.ma_lich
    INNER JOIN TOUR t ON t.ma_tour = lt.ma_tour
    LEFT JOIN NGUOIDUNG admin ON admin.ma_nguoi_dung = tt.nguoi_xac_nhan
    WHERE
      (@status IS NULL OR tt.trang_thai_thanh_toan = @status)
      AND (@fromDate IS NULL OR tt.ngay_thanh_toan >= @fromDate)
      AND (@toDate IS NULL OR tt.ngay_thanh_toan < DATEADD(DAY, 1, @toDate))
      AND (
        @keyword IS NULL
        OR CONVERT(NVARCHAR(30), tt.ma_thanh_toan) LIKE @keyword
        OR CONVERT(NVARCHAR(30), tt.ma_dat_tour) LIKE @keyword
        OR dt.ma_booking LIKE @keyword
        OR tt.ma_giao_dich LIKE @keyword
        OR kh.ho_ten LIKE @keyword
        OR kh.email LIKE @keyword
        OR kh.so_dien_thoai LIKE @keyword
        OR dt.ten_lien_he LIKE @keyword
        OR dt.email_lien_he LIKE @keyword
        OR dt.sdt_lien_he LIKE @keyword
        OR t.ten_tour LIKE @keyword
      )
    ORDER BY tt.ngay_thanh_toan DESC, tt.ma_thanh_toan DESC
    OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;
  `);

  const items = result.recordset;
  const total = items.length > 0 ? items[0].total_rows : 0;

  return {
    items: items.map(({ total_rows, ...item }) => item),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

async function getPaymentDetail(maThanhToan) {
  const pool = await connectDB();

  const result = await pool.request()
    .input("ma_thanh_toan", sql.Int, maThanhToan)
    .query(`
      SELECT
        tt.ma_thanh_toan,
        tt.ma_dat_tour,
        tt.phuong_thuc,
        tt.loai_thanh_toan,
        tt.so_tien,
        tt.noi_dung_chuyen_khoan,
        tt.trang_thai_thanh_toan,
        tt.ma_giao_dich,
        tt.ngay_thanh_toan,
        tt.ngay_xac_nhan,
        tt.ghi_chu,

        dt.ma_booking,
        dt.ten_lien_he,
        dt.email_lien_he,
        dt.sdt_lien_he,
        dt.tong_tien,
        dt.trang_thai_booking,

        kh.ho_ten AS ten_khach_hang,
        kh.email AS email_tai_khoan,
        kh.so_dien_thoai AS sdt_tai_khoan,

        t.ma_tour,
        t.ten_tour,

        admin.ho_ten AS ten_nguoi_xac_nhan
      FROM THANHTOAN tt
      INNER JOIN DATTOUR dt ON dt.ma_dat_tour = tt.ma_dat_tour
      INNER JOIN NGUOIDUNG kh ON kh.ma_nguoi_dung = dt.ma_nguoi_dung
      INNER JOIN LICHTOUR lt ON lt.ma_lich = dt.ma_lich
      INNER JOIN TOUR t ON t.ma_tour = lt.ma_tour
      LEFT JOIN NGUOIDUNG admin ON admin.ma_nguoi_dung = tt.nguoi_xac_nhan
      WHERE tt.ma_thanh_toan = @ma_thanh_toan;
    `);

  const payment = result.recordset[0];

  if (!payment) {
    throw new Error("PAYMENT_NOT_FOUND");
  }

  return payment;
}

function ensurePendingPayment(payment) {
  if (!payment) {
    throw new Error("PAYMENT_NOT_FOUND");
  }

  if (payment.trang_thai_thanh_toan !== PAYMENT_STATUS.PENDING) {
    throw new Error("PAYMENT_ALREADY_PROCESSED");
  }
}

function ensureConfirmablePayment(payment) {
  ensurePendingPayment(payment);

  if (payment.trang_thai_booking === BOOKING_STATUS.CANCELLED) {
    throw new Error("BOOKING_CANCELLED");
  }

  if (payment.trang_thai_booking === BOOKING_STATUS.COMPLETED) {
    throw new Error("BOOKING_COMPLETED");
  }

  const totalAfterConfirm = Number(payment.so_tien_da_xac_nhan || 0) + Number(payment.so_tien || 0);
  if (totalAfterConfirm > Number(payment.tong_tien || 0)) {
    throw new Error("PAYMENT_EXCEED_TOTAL");
  }
}

async function confirmPayment(maThanhToan, currentUser, ghiChu) {
  if (!isAdmin(currentUser)) {
    throw new Error("FORBIDDEN");
  }

  const currentUserId =
    currentUser?.ma_nguoi_dung || currentUser?.id || currentUser?.userId;

  const pool = await connectDB();
  const payment = await getPaymentById(pool, maThanhToan);

  ensureConfirmablePayment(payment);

  await pool.request()
    .input("ma_thanh_toan", sql.Int, maThanhToan)
    .input("nguoi_xac_nhan", sql.Int, currentUserId)
    .input("ghi_chu", sql.NVarChar, ghiChu || "Admin xác nhận thanh toán")
    .query(`
      EXEC SP_XACNHAN_THANHTOAN
        @ma_thanh_toan = @ma_thanh_toan,
        @nguoi_xac_nhan = @nguoi_xac_nhan,
        @ghi_chu = @ghi_chu
    `);

  const result = await pool.request()
    .input("ma_thanh_toan", sql.Int, maThanhToan)
    .query(`
      SELECT 
        tt.ma_thanh_toan,
        tt.ma_dat_tour,
        tt.phuong_thuc,
        tt.loai_thanh_toan,
        tt.so_tien,
        tt.trang_thai_thanh_toan,
        tt.ma_giao_dich,
        tt.ngay_thanh_toan,
        tt.ngay_xac_nhan,
        tt.ghi_chu,
        nd.ho_ten AS nguoi_xac_nhan,
        dt.ma_booking,
        dt.tong_tien,
        dt.trang_thai_booking
      FROM THANHTOAN tt
      JOIN DATTOUR dt ON tt.ma_dat_tour = dt.ma_dat_tour
      LEFT JOIN NGUOIDUNG nd ON tt.nguoi_xac_nhan = nd.ma_nguoi_dung
      WHERE tt.ma_thanh_toan = @ma_thanh_toan
    `);

  return result.recordset[0];
}

async function rejectPayment(maThanhToan, currentUser, ghiChu) {
  if (!isAdmin(currentUser)) {
    throw new Error("FORBIDDEN");
  }

  const currentUserId =
    currentUser?.ma_nguoi_dung || currentUser?.id || currentUser?.userId;

  const pool = await connectDB();
  const payment = await getPaymentById(pool, maThanhToan);

  ensurePendingPayment(payment);

  await pool.request()
    .input("ma_thanh_toan", sql.Int, maThanhToan)
    .input("nguoi_xac_nhan", sql.Int, currentUserId)
    .input("ghi_chu", sql.NVarChar, ghiChu || "Admin từ chối thanh toán")
    .query(`
      EXEC SP_TUCHOI_THANHTOAN
        @ma_thanh_toan = @ma_thanh_toan,
        @nguoi_xac_nhan = @nguoi_xac_nhan,
        @ghi_chu = @ghi_chu
    `);

  const result = await pool.request()
    .input("ma_thanh_toan", sql.Int, maThanhToan)
    .query(`
      SELECT 
        tt.ma_thanh_toan,
        tt.ma_dat_tour,
        tt.phuong_thuc,
        tt.loai_thanh_toan,
        tt.so_tien,
        tt.trang_thai_thanh_toan,
        tt.ma_giao_dich,
        tt.ngay_thanh_toan,
        tt.ngay_xac_nhan,
        tt.ghi_chu,
        nd.ho_ten AS nguoi_xac_nhan,
        dt.ma_booking,
        dt.tong_tien,
        dt.trang_thai_booking
      FROM THANHTOAN tt
      JOIN DATTOUR dt ON tt.ma_dat_tour = dt.ma_dat_tour
      LEFT JOIN NGUOIDUNG nd ON tt.nguoi_xac_nhan = nd.ma_nguoi_dung
      WHERE tt.ma_thanh_toan = @ma_thanh_toan
    `);

  return result.recordset[0];
}

module.exports = {
  getAllPayments,
  getPaymentDetail,
  confirmPayment,
  rejectPayment
};

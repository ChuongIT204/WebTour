const { sql, connectDB } = require("../../config/db");
const {
  BOOKING_STATUS,
  PAYMENT_STATUS,
  TOUR_REQUEST_STATUS,
  TOUR_STATUS,
} = require("../../utils/domainConstants");

function getDateRange(query) {
  return {
    fromDate: query.fromDate || null,
    toDate: query.toDate || null,
  };
}

async function getOverview(query = {}) {
  const pool = await connectDB();
  const { fromDate, toDate } = getDateRange(query);

  const request = pool.request();

  request.input("fromDate", sql.Date, fromDate);
  request.input("toDate", sql.Date, toDate);

  request.input("tourActive", sql.NVarChar(100), TOUR_STATUS.ACTIVE);

  request.input("paymentConfirmed", sql.NVarChar(100), PAYMENT_STATUS.CONFIRMED);
  request.input("paymentPending", sql.NVarChar(100), PAYMENT_STATUS.PENDING);

  request.input("bookingCancelled", sql.NVarChar(100), BOOKING_STATUS.CANCELLED);

  request.input("requestWaiting", sql.NVarChar(100), TOUR_REQUEST_STATUS.WAITING);
  request.input("requestProcessing", sql.NVarChar(100), TOUR_REQUEST_STATUS.PROCESSING);

  const result = await request.query(`
    SELECT
      (
        SELECT COUNT(*)
        FROM TOUR
        WHERE trang_thai = @tourActive
      ) AS tong_tour_dang_hoat_dong,

      (
        SELECT COUNT(*)
        FROM LICHTOUR
      ) AS tong_lich_khoi_hanh,

      (
        SELECT COUNT(*)
        FROM DATTOUR dt
        WHERE
          (@fromDate IS NULL OR dt.ngay_dat >= @fromDate)
          AND (@toDate IS NULL OR dt.ngay_dat < DATEADD(DAY, 1, @toDate))
      ) AS tong_booking,

      (
        SELECT COUNT(*)
        FROM DATTOUR dt
        WHERE dt.trang_thai_booking <> @bookingCancelled
          AND (@fromDate IS NULL OR dt.ngay_dat >= @fromDate)
          AND (@toDate IS NULL OR dt.ngay_dat < DATEADD(DAY, 1, @toDate))
      ) AS tong_booking_hieu_luc,

      (
        SELECT COUNT(*)
        FROM DATTOUR dt
        WHERE dt.trang_thai_booking = @bookingCancelled
          AND (@fromDate IS NULL OR dt.ngay_dat >= @fromDate)
          AND (@toDate IS NULL OR dt.ngay_dat < DATEADD(DAY, 1, @toDate))
      ) AS tong_booking_da_huy,

      (
        SELECT COUNT(*)
        FROM NGUOIDUNG nd
        LEFT JOIN QUYEN q ON q.ma_quyen = nd.ma_quyen
        WHERE nd.email NOT LIKE N'guest-%@guest.webtour.local'
          AND (
            q.ten_quyen IS NULL
            OR q.ten_quyen NOT IN (N'Admin', N'Quản trị viên')
          )
      ) AS tong_khach_hang,

      (
        SELECT COUNT(*)
        FROM HANHKHACH hk
        INNER JOIN DATTOUR dt ON dt.ma_dat_tour = hk.ma_dat_tour
        WHERE dt.trang_thai_booking <> @bookingCancelled
          AND (@fromDate IS NULL OR dt.ngay_dat >= @fromDate)
          AND (@toDate IS NULL OR dt.ngay_dat < DATEADD(DAY, 1, @toDate))
      ) AS tong_hanh_khach,

      (
        SELECT ISNULL(SUM(tt.so_tien), 0)
        FROM THANHTOAN tt
        INNER JOIN DATTOUR dt ON dt.ma_dat_tour = tt.ma_dat_tour
        WHERE tt.trang_thai_thanh_toan = @paymentConfirmed
          AND (@fromDate IS NULL OR COALESCE(tt.ngay_xac_nhan, tt.ngay_thanh_toan) >= @fromDate)
          AND (@toDate IS NULL OR COALESCE(tt.ngay_xac_nhan, tt.ngay_thanh_toan) < DATEADD(DAY, 1, @toDate))
      ) AS tong_doanh_thu_da_xac_nhan,

      (
        SELECT ISNULL(SUM(dt.tong_tien - ISNULL(paid.da_thanh_toan, 0)), 0)
        FROM DATTOUR dt
        OUTER APPLY (
          SELECT SUM(tt.so_tien) AS da_thanh_toan
          FROM THANHTOAN tt
          WHERE tt.ma_dat_tour = dt.ma_dat_tour
            AND tt.trang_thai_thanh_toan = @paymentConfirmed
        ) paid
        WHERE dt.trang_thai_booking <> @bookingCancelled
          AND dt.tong_tien - ISNULL(paid.da_thanh_toan, 0) > 0
          AND (@fromDate IS NULL OR dt.ngay_dat >= @fromDate)
          AND (@toDate IS NULL OR dt.ngay_dat < DATEADD(DAY, 1, @toDate))
      ) AS tong_tien_con_lai_phai_thu,

      (
        SELECT COUNT(*)
        FROM THANHTOAN
        WHERE trang_thai_thanh_toan = @paymentPending
      ) AS so_thanh_toan_cho_xac_nhan,

      (
        SELECT COUNT(*)
        FROM YEUCAUTOURDOAN
        WHERE trang_thai IN (@requestWaiting, @requestProcessing)
      ) AS so_yeu_cau_tour_doan_cho_xu_ly;
  `);

  return result.recordset[0];
}

async function getRevenueStats(query = {}) {
  const pool = await connectDB();

  const year = Number(query.year) || new Date().getFullYear();

  const result = await pool.request()
    .input("year", sql.Int, year)
    .input("paymentConfirmed", sql.NVarChar(100), PAYMENT_STATUS.CONFIRMED)
    .query(`
      SELECT
        MONTH(COALESCE(tt.ngay_xac_nhan, tt.ngay_thanh_toan)) AS thang,
        COUNT(tt.ma_thanh_toan) AS so_giao_dich,
        ISNULL(SUM(tt.so_tien), 0) AS doanh_thu
      FROM THANHTOAN tt
      WHERE tt.trang_thai_thanh_toan = @paymentConfirmed
        AND COALESCE(tt.ngay_xac_nhan, tt.ngay_thanh_toan) IS NOT NULL
        AND YEAR(COALESCE(tt.ngay_xac_nhan, tt.ngay_thanh_toan)) = @year
      GROUP BY MONTH(COALESCE(tt.ngay_xac_nhan, tt.ngay_thanh_toan))
      ORDER BY thang ASC;
    `);

  const revenueByMonth = Array.from({ length: 12 }, (_, index) => {
    const month = index + 1;
    const found = result.recordset.find((item) => item.thang === month);

    return {
      thang: month,
      so_giao_dich: found ? found.so_giao_dich : 0,
      doanh_thu: found ? found.doanh_thu : 0,
    };
  });

  return {
    year,
    revenueByMonth,
  };
}

async function getBookingStats(query = {}) {
  const pool = await connectDB();

  const year = Number(query.year) || new Date().getFullYear();

  const byMonthResult = await pool.request()
    .input("year", sql.Int, year)
    .input("bookingCancelled", sql.NVarChar(100), BOOKING_STATUS.CANCELLED)
    .query(`
      SELECT
        MONTH(ngay_dat) AS thang,
        COUNT(*) AS tong_booking,
        SUM(CASE WHEN trang_thai_booking = @bookingCancelled THEN 1 ELSE 0 END) AS booking_da_huy,
        SUM(CASE WHEN trang_thai_booking <> @bookingCancelled THEN 1 ELSE 0 END) AS booking_hieu_luc
      FROM DATTOUR
      WHERE ngay_dat IS NOT NULL
        AND YEAR(ngay_dat) = @year
      GROUP BY MONTH(ngay_dat)
      ORDER BY thang ASC;
    `);

  const byStatusResult = await pool.request()
    .query(`
      SELECT
        trang_thai_booking,
        COUNT(*) AS so_luong
      FROM DATTOUR
      GROUP BY trang_thai_booking
      ORDER BY so_luong DESC;
    `);

  const bookingsByMonth = Array.from({ length: 12 }, (_, index) => {
    const month = index + 1;
    const found = byMonthResult.recordset.find((item) => item.thang === month);

    return {
      thang: month,
      tong_booking: found ? found.tong_booking : 0,
      booking_hieu_luc: found ? found.booking_hieu_luc : 0,
      booking_da_huy: found ? found.booking_da_huy : 0,
    };
  });

  return {
    year,
    bookingsByMonth,
    bookingsByStatus: byStatusResult.recordset,
  };
}

async function getUpcomingSchedules(query = {}) {
  const pool = await connectDB();

  const limit = Number(query.limit) > 0 ? Number(query.limit) : 10;

  const result = await pool.request()
    .input("limit", sql.Int, limit)
    .input("paymentConfirmed", sql.NVarChar(100), PAYMENT_STATUS.CONFIRMED)
    .input("bookingCancelled", sql.NVarChar(100), BOOKING_STATUS.CANCELLED)
    .query(`
      SELECT TOP (@limit)
        lt.ma_lich,
        lt.ma_tour,
        t.ten_tour,
        lt.ngay_khoi_hanh,
        lt.ngay_ket_thuc,
        lt.so_cho_toi_da,
        lt.so_cho_con_lai,
        ISNULL(SUM(dt.so_nguoi_lon + dt.so_tre_em), 0) AS so_cho_da_dat,
        lt.trang_thai AS trang_thai_lich,

        COUNT(dt.ma_dat_tour) AS tong_booking,
        ISNULL(SUM(dt.so_nguoi_lon + dt.so_tre_em), 0) AS tong_hanh_khach,
        ISNULL(SUM(dt.tong_tien), 0) AS tong_tien_booking,
        ISNULL(SUM(paid.da_thanh_toan), 0) AS tong_da_thanh_toan,
        ISNULL(SUM(dt.tong_tien - ISNULL(paid.da_thanh_toan, 0)), 0) AS tong_con_lai
      FROM LICHTOUR lt
      INNER JOIN TOUR t ON t.ma_tour = lt.ma_tour
      LEFT JOIN DATTOUR dt
        ON dt.ma_lich = lt.ma_lich
        AND dt.trang_thai_booking <> @bookingCancelled
      OUTER APPLY (
        SELECT SUM(tt.so_tien) AS da_thanh_toan
        FROM THANHTOAN tt
        WHERE tt.ma_dat_tour = dt.ma_dat_tour
          AND tt.trang_thai_thanh_toan = @paymentConfirmed
      ) paid
      WHERE lt.ngay_khoi_hanh >= CAST(GETDATE() AS DATE)
      GROUP BY
        lt.ma_lich,
        lt.ma_tour,
        t.ten_tour,
        lt.ngay_khoi_hanh,
        lt.ngay_ket_thuc,
        lt.so_cho_toi_da,
        lt.so_cho_con_lai,
        lt.trang_thai
      ORDER BY lt.ngay_khoi_hanh ASC;
    `);

  return result.recordset;
}

async function getTopTours(query = {}) {
  const pool = await connectDB();

  const limit = Number(query.limit) > 0 ? Number(query.limit) : 10;
  const metric = query.metric || "revenue";

  const orderBy =
    metric === "bookings"
      ? "tong_booking DESC"
      : "doanh_thu_da_xac_nhan DESC";

  const result = await pool.request()
    .input("limit", sql.Int, limit)
    .input("paymentConfirmed", sql.NVarChar(100), PAYMENT_STATUS.CONFIRMED)
    .input("bookingCancelled", sql.NVarChar(100), BOOKING_STATUS.CANCELLED)
    .query(`
      SELECT TOP (@limit)
        t.ma_tour,
        t.ten_tour,
        t.hinh_dai_dien,
        t.la_tour_rieng,
        t.trang_thai,

        COUNT(DISTINCT dt.ma_dat_tour) AS tong_booking,
        ISNULL(SUM(dt.so_nguoi_lon + dt.so_tre_em), 0) AS tong_hanh_khach,
        ISNULL(SUM(dt.tong_tien), 0) AS tong_gia_tri_booking,
        ISNULL(SUM(paid.da_thanh_toan), 0) AS doanh_thu_da_xac_nhan
      FROM TOUR t
      LEFT JOIN LICHTOUR lt ON lt.ma_tour = t.ma_tour
      LEFT JOIN DATTOUR dt
        ON dt.ma_lich = lt.ma_lich
        AND dt.trang_thai_booking <> @bookingCancelled
      OUTER APPLY (
        SELECT SUM(tt.so_tien) AS da_thanh_toan
        FROM THANHTOAN tt
        WHERE tt.ma_dat_tour = dt.ma_dat_tour
          AND tt.trang_thai_thanh_toan = @paymentConfirmed
      ) paid
      GROUP BY
        t.ma_tour,
        t.ten_tour,
        t.hinh_dai_dien,
        t.la_tour_rieng,
        t.trang_thai
      ORDER BY ${orderBy};
    `);

  return {
    metric,
    items: result.recordset,
  };
}

async function getPendingActions() {
  const pool = await connectDB();

  const pendingPaymentsResult = await pool.request()
    .input("paymentPending", sql.NVarChar(100), PAYMENT_STATUS.PENDING)
    .query(`
      SELECT TOP 10
        tt.ma_thanh_toan,
        tt.ma_dat_tour,
        dt.ma_booking,
        tt.phuong_thuc,
        tt.loai_thanh_toan,
        tt.so_tien,
        tt.ngay_thanh_toan,
        tt.trang_thai_thanh_toan,
        dt.ten_lien_he,
        dt.sdt_lien_he,
        dt.email_lien_he
      FROM THANHTOAN tt
      INNER JOIN DATTOUR dt ON dt.ma_dat_tour = tt.ma_dat_tour
      WHERE tt.trang_thai_thanh_toan = @paymentPending
      ORDER BY tt.ngay_thanh_toan ASC, tt.ma_thanh_toan ASC;
    `);

  const pendingRequestsResult = await pool.request()
    .input("requestWaiting", sql.NVarChar(100), TOUR_REQUEST_STATUS.WAITING)
    .input("requestProcessing", sql.NVarChar(100), TOUR_REQUEST_STATUS.PROCESSING)
    .query(`
      SELECT TOP 10
        ma_yeu_cau,
        ten_khach_hang,
        so_dien_thoai,
        email,
        so_luong_khach,
        dia_diem_mong_muon,
        ngay_du_kien,
        trang_thai,
        ngay_gui
      FROM YEUCAUTOURDOAN
      WHERE trang_thai IN (@requestWaiting, @requestProcessing)
      ORDER BY ngay_gui ASC, ma_yeu_cau ASC;
    `);

  return {
    thanh_toan_cho_xac_nhan: pendingPaymentsResult.recordset,
    yeu_cau_tour_doan_cho_xu_ly: pendingRequestsResult.recordset,
  };
}

module.exports = {
  getOverview,
  getRevenueStats,
  getBookingStats,
  getUpcomingSchedules,
  getTopTours,
  getPendingActions,
};

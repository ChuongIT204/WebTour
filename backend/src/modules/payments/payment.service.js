const { sql, connectDB } = require("../../config/db");
const { getCurrentUserId } = require("../../utils/authUser");
const { BOOKING_STATUS, PAYMENT_STATUS } = require("../../utils/domainConstants");

function isAdmin(user) {
  const role = user?.quyen || user?.role || user?.ten_quyen;
  return role === "Admin" || role === "Quản trị viên";
}

function getDaysBeforeDeparture(ngayKhoiHanh) {
  const today = new Date();
  const departureDate = new Date(ngayKhoiHanh);

  today.setHours(0, 0, 0, 0);
  departureDate.setHours(0, 0, 0, 0);

  const diffTime = departureDate - today;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

function makeRequest(executor) {
  return executor ? new sql.Request(executor) : null;
}

async function getBookingForPayment(maDatTour, currentUserId, executor = null) {
  const pool = executor ? null : await connectDB();
  const request = makeRequest(executor) || pool.request();

  const result = await request
    .input("ma_dat_tour", sql.Int, maDatTour)
    .input("ma_nguoi_dung", sql.Int, currentUserId)
    .query(`
      SELECT 
        dt.ma_dat_tour,
        dt.ma_nguoi_dung,
        dt.ma_booking,
        dt.tong_tien,
        dt.trang_thai_booking,
        lt.ngay_khoi_hanh,
        t.ten_tour
      FROM DATTOUR dt WITH (UPDLOCK, HOLDLOCK)
      JOIN LICHTOUR lt ON dt.ma_lich = lt.ma_lich
      JOIN TOUR t ON lt.ma_tour = t.ma_tour
      WHERE dt.ma_dat_tour = @ma_dat_tour
        AND dt.ma_nguoi_dung = @ma_nguoi_dung
    `);

  if (result.recordset.length === 0) {
    throw new Error("BOOKING_NOT_FOUND");
  }

  return result.recordset[0];
}

async function getPaymentTotals(maDatTour, executor = null) {
  const pool = executor ? null : await connectDB();
  const request = makeRequest(executor) || pool.request();

  const result = await request
    .input("ma_dat_tour", sql.Int, maDatTour)
    .input("paymentConfirmed", sql.NVarChar(100), PAYMENT_STATUS.CONFIRMED)
    .input("paymentPending", sql.NVarChar(100), PAYMENT_STATUS.PENDING)
    .input("paymentRejected", sql.NVarChar(100), PAYMENT_STATUS.REJECTED)
    .query(`
      SELECT
        ISNULL(SUM(CASE 
          WHEN trang_thai_thanh_toan = @paymentConfirmed 
          THEN so_tien 
          ELSE 0 
        END), 0) AS so_tien_da_xac_nhan,

        ISNULL(SUM(CASE 
          WHEN trang_thai_thanh_toan = @paymentPending 
          THEN so_tien 
          ELSE 0 
        END), 0) AS so_tien_cho_xac_nhan,

        ISNULL(SUM(CASE 
          WHEN trang_thai_thanh_toan = @paymentRejected 
          THEN so_tien 
          ELSE 0 
        END), 0) AS so_tien_bi_tu_choi
      FROM THANHTOAN WITH (UPDLOCK, HOLDLOCK)
      WHERE ma_dat_tour = @ma_dat_tour
    `);

  return result.recordset[0];
}

async function createPayment(currentUserId, data) {
  const {
    ma_dat_tour,
    phuong_thuc,
    loai_thanh_toan,
    so_tien,
    noi_dung_chuyen_khoan,
    ma_giao_dich,
    ghi_chu
  } = data;

  if (!ma_dat_tour || !phuong_thuc || !loai_thanh_toan || !so_tien) {
    throw new Error("MISSING_FIELDS");
  }

  const soTien = Number(so_tien);

  if (soTien <= 0) {
    throw new Error("INVALID_AMOUNT");
  }

  const validMethods = [
    "Chuyển khoản",
    "Thanh toán tại công ty"
  ];

  const validTypes = [
    "Đặt cọc",
    "Thanh toán toàn bộ",
    "Thanh toán còn lại"
  ];

  if (!validMethods.includes(phuong_thuc)) {
    throw new Error("INVALID_PAYMENT_METHOD");
  }

  if (!validTypes.includes(loai_thanh_toan)) {
    throw new Error("INVALID_PAYMENT_TYPE");
  }

  const pool = await connectDB();
  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);

    const booking = await getBookingForPayment(ma_dat_tour, currentUserId, transaction);

    if (booking.trang_thai_booking === BOOKING_STATUS.CANCELLED) {
      throw new Error("BOOKING_CANCELLED");
    }

    if (booking.trang_thai_booking === BOOKING_STATUS.COMPLETED) {
      throw new Error("BOOKING_COMPLETED");
    }

    const totals = await getPaymentTotals(ma_dat_tour, transaction);

    const tongTien = Number(booking.tong_tien);
    const daXacNhan = Number(totals.so_tien_da_xac_nhan);
    const choXacNhan = Number(totals.so_tien_cho_xac_nhan);

    const conLaiTheoDaXacNhan = tongTien - daXacNhan;
    const conLaiTheoDangXuLy = tongTien - daXacNhan - choXacNhan;

    if (conLaiTheoDaXacNhan <= 0) {
      throw new Error("BOOKING_ALREADY_PAID");
    }

    if (soTien > conLaiTheoDangXuLy) {
      throw new Error("PAYMENT_EXCEED_TOTAL");
    }

    const daysBeforeDeparture = getDaysBeforeDeparture(booking.ngay_khoi_hanh);
    const tienCocToiThieu = tongTien * 0.25;

    if (loai_thanh_toan === "Đặt cọc") {
      if (daysBeforeDeparture < 20) {
        throw new Error("FULL_PAYMENT_REQUIRED");
      }

      if (soTien < tienCocToiThieu) {
        throw new Error("DEPOSIT_NOT_ENOUGH");
      }
    }

    if (daysBeforeDeparture < 20 && daXacNhan === 0) {
      if (loai_thanh_toan !== "Thanh toán toàn bộ" || soTien < conLaiTheoDaXacNhan) {
        throw new Error("FULL_PAYMENT_REQUIRED");
      }
    }

    const result = await new sql.Request(transaction)
      .input("ma_dat_tour", sql.Int, ma_dat_tour)
      .input("phuong_thuc", sql.NVarChar, phuong_thuc)
      .input("loai_thanh_toan", sql.NVarChar, loai_thanh_toan)
      .input("so_tien", sql.Decimal(18, 2), soTien)
      .input("noi_dung_chuyen_khoan", sql.NVarChar, noi_dung_chuyen_khoan || null)
      .input("ma_giao_dich", sql.NVarChar, ma_giao_dich || null)
      .input("ghi_chu", sql.NVarChar, ghi_chu || null)
      .input("paymentPending", sql.NVarChar(100), PAYMENT_STATUS.PENDING)
      .query(`
        DECLARE @newId INT;

        INSERT INTO THANHTOAN (
          ma_dat_tour,
          phuong_thuc,
          loai_thanh_toan,
          so_tien,
          noi_dung_chuyen_khoan,
          trang_thai_thanh_toan,
          ma_giao_dich,
          ghi_chu
        )
        VALUES (
          @ma_dat_tour,
          @phuong_thuc,
          @loai_thanh_toan,
          @so_tien,
          @noi_dung_chuyen_khoan,
          @paymentPending,
          @ma_giao_dich,
          @ghi_chu
        );

        SET @newId = SCOPE_IDENTITY();

        SELECT 
          ma_thanh_toan,
          ma_dat_tour,
          phuong_thuc,
          loai_thanh_toan,
          so_tien,
          noi_dung_chuyen_khoan,
          trang_thai_thanh_toan,
          ma_giao_dich,
          ngay_thanh_toan,
          ghi_chu
        FROM THANHTOAN
        WHERE ma_thanh_toan = @newId;
      `);

    await transaction.commit();

    return result.recordset[0];
  } catch (error) {
    try {
      await transaction.rollback();
    } catch (rollbackError) {
      console.error("Rollback error:", rollbackError.message);
    }

    throw error;
  }
}

async function getPaymentsByBooking(maDatTour, currentUser) {
  const pool = await connectDB();
  const currentUserId = getCurrentUserId(currentUser);

  const bookingResult = await pool.request()
    .input("ma_dat_tour", sql.Int, maDatTour)
    .query(`
      SELECT ma_dat_tour, ma_nguoi_dung
      FROM DATTOUR
      WHERE ma_dat_tour = @ma_dat_tour
    `);

  if (bookingResult.recordset.length === 0) {
    throw new Error("BOOKING_NOT_FOUND");
  }

  const booking = bookingResult.recordset[0];

  if (!isAdmin(currentUser) && booking.ma_nguoi_dung !== currentUserId) {
    throw new Error("FORBIDDEN");
  }

  const result = await pool.request()
    .input("ma_dat_tour", sql.Int, maDatTour)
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
        nd.ho_ten AS nguoi_xac_nhan
      FROM THANHTOAN tt
      LEFT JOIN NGUOIDUNG nd ON tt.nguoi_xac_nhan = nd.ma_nguoi_dung
      WHERE tt.ma_dat_tour = @ma_dat_tour
      ORDER BY tt.ngay_thanh_toan DESC
    `);

  return result.recordset;
}

async function getPaymentSummary(maDatTour, currentUser) {
  const pool = await connectDB();
  const currentUserId = getCurrentUserId(currentUser);

  const bookingResult = await pool.request()
    .input("ma_dat_tour", sql.Int, maDatTour)
    .query(`
      SELECT 
        dt.ma_dat_tour,
        dt.ma_nguoi_dung,
        dt.ma_booking,
        dt.tong_tien,
        dt.trang_thai_booking,
        lt.ngay_khoi_hanh,
        t.ten_tour
      FROM DATTOUR dt
      JOIN LICHTOUR lt ON dt.ma_lich = lt.ma_lich
      JOIN TOUR t ON lt.ma_tour = t.ma_tour
      WHERE dt.ma_dat_tour = @ma_dat_tour
    `);

  if (bookingResult.recordset.length === 0) {
    throw new Error("BOOKING_NOT_FOUND");
  }

  const booking = bookingResult.recordset[0];

  if (!isAdmin(currentUser) && booking.ma_nguoi_dung !== currentUserId) {
    throw new Error("FORBIDDEN");
  }

  const totals = await getPaymentTotals(maDatTour);

  const tongTien = Number(booking.tong_tien);
  const daXacNhan = Number(totals.so_tien_da_xac_nhan);
  const choXacNhan = Number(totals.so_tien_cho_xac_nhan);
  const biTuChoi = Number(totals.so_tien_bi_tu_choi);

  return {
    ma_dat_tour: booking.ma_dat_tour,
    ma_booking: booking.ma_booking,
    ten_tour: booking.ten_tour,
    ngay_khoi_hanh: booking.ngay_khoi_hanh,
    trang_thai_booking: booking.trang_thai_booking,
    tong_tien: tongTien,
    so_tien_da_xac_nhan: daXacNhan,
    so_tien_cho_xac_nhan: choXacNhan,
    so_tien_bi_tu_choi: biTuChoi,
    so_tien_con_lai: tongTien - daXacNhan,
    tien_coc_toi_thieu: tongTien * 0.25,
    so_ngay_truoc_khoi_hanh: getDaysBeforeDeparture(booking.ngay_khoi_hanh)
  };
}

module.exports = {
  createPayment,
  getPaymentsByBooking,
  getPaymentSummary
};

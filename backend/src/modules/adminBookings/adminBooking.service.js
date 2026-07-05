const { sql, connectDB } = require("../../config/db");
const { getCurrentUserId: getAdminId } = require("../../utils/authUser");
const { BOOKING_STATUS, PAYMENT_STATUS } = require("../../utils/domainConstants");

async function getPool() {
  return await connectDB();
}

async function createBookingHistory(transaction, {
  maDatTour,
  adminId,
  oldStatus,
  newStatus,
  ghiChu,
}) {
  await new sql.Request(transaction)
    .input("ma_dat_tour", sql.Int, maDatTour)
    .input("nguoi_thuc_hien", sql.Int, adminId)
    .input("trang_thai_cu", sql.NVarChar(100), oldStatus)
    .input("trang_thai_moi", sql.NVarChar(100), newStatus)
    .input("ghi_chu", sql.NVarChar(500), ghiChu || null)
    .query(`
      INSERT INTO LICHSUTRANGTHAIBOOKING (
        ma_dat_tour,
        nguoi_thuc_hien,
        trang_thai_cu,
        trang_thai_moi,
        ghi_chu
      )
      SELECT
        @ma_dat_tour,
        @nguoi_thuc_hien,
        @trang_thai_cu,
        @trang_thai_moi,
        @ghi_chu
      
      WHERE NOT EXISTS (
        SELECT 1
        FROM LICHSUTRANGTHAIBOOKING
        WHERE ma_dat_tour = @ma_dat_tour
          AND ISNULL(trang_thai_cu, N'') = ISNULL(@trang_thai_cu, N'')
          AND trang_thai_moi = @trang_thai_moi
          AND DATEDIFF(SECOND, thoi_gian, SYSDATETIME()) BETWEEN 0 AND 5
      );
    `);
}

async function getAllBookings(query) {
  const pool = await getPool();

  const page = Number(query.page) > 0 ? Number(query.page) : 1;
  const limit = Number(query.limit) > 0 ? Number(query.limit) : 10;
  const offset = (page - 1) * limit;

  const keyword = query.keyword || null;
  const status = query.status || null;
  const fromDate = query.fromDate || null;
  const toDate = query.toDate || null;

  const request = pool.request();

  request.input("offset", sql.Int, offset);
  request.input("limit", sql.Int, limit);
  request.input("keyword", sql.NVarChar(255), keyword ? `%${keyword}%` : null);
  request.input("status", sql.NVarChar(100), status);
  request.input("fromDate", sql.Date, fromDate);
  request.input("toDate", sql.Date, toDate);
  request.input("paymentConfirmed", sql.NVarChar(100), PAYMENT_STATUS.CONFIRMED);

  const result = await request.query(`
    SELECT
      dt.ma_dat_tour,
      dt.ma_booking,
      dt.ma_nguoi_dung,
      nd.ho_ten AS ten_khach_hang,
      nd.email AS email_tai_khoan,
      nd.so_dien_thoai AS sdt_tai_khoan,

      dt.ten_lien_he,
      dt.sdt_lien_he,
      dt.email_lien_he,

      dt.ma_lich,
      lt.ngay_khoi_hanh,
      lt.ngay_ket_thuc,

      t.ma_tour,
      t.ten_tour,

      dt.so_nguoi_lon,
      dt.so_tre_em,
      dt.so_nguoi_lon + dt.so_tre_em AS tong_so_khach,

      dt.phu_thu,
      dt.tong_tien,

      ISNULL(tt.da_thanh_toan, 0) AS da_thanh_toan,
      dt.tong_tien - ISNULL(tt.da_thanh_toan, 0) AS con_lai,

      dt.trang_thai_booking,
      dt.ngay_dat,
      dt.ngay_huy,
      dt.ly_do_huy,

      COUNT(*) OVER() AS total_rows
    FROM DATTOUR dt
    INNER JOIN NGUOIDUNG nd ON nd.ma_nguoi_dung = dt.ma_nguoi_dung
    INNER JOIN LICHTOUR lt ON lt.ma_lich = dt.ma_lich
    INNER JOIN TOUR t ON t.ma_tour = lt.ma_tour
    OUTER APPLY (
      SELECT SUM(so_tien) AS da_thanh_toan
      FROM THANHTOAN
      WHERE ma_dat_tour = dt.ma_dat_tour
        AND trang_thai_thanh_toan = @paymentConfirmed
    ) tt
    WHERE
      (@status IS NULL OR dt.trang_thai_booking = @status)
      AND (@fromDate IS NULL OR dt.ngay_dat >= @fromDate)
      AND (@toDate IS NULL OR dt.ngay_dat < DATEADD(DAY, 1, @toDate))
      AND (
        @keyword IS NULL
        OR dt.ma_booking LIKE @keyword
        OR nd.ho_ten LIKE @keyword
        OR nd.email LIKE @keyword
        OR nd.so_dien_thoai LIKE @keyword
        OR dt.ten_lien_he LIKE @keyword
        OR dt.sdt_lien_he LIKE @keyword
        OR t.ten_tour LIKE @keyword
      )
    ORDER BY dt.ngay_dat DESC, dt.ma_dat_tour DESC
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
      totalPages: Math.ceil(total / limit),
    },
  };
}

async function getBookingDetail(maDatTour) {
  const pool = await getPool();

  const bookingResult = await pool
    .request()
    .input("ma_dat_tour", sql.Int, maDatTour)
    .input("paymentConfirmed", sql.NVarChar(100), PAYMENT_STATUS.CONFIRMED)
    .query(`
      SELECT
        dt.ma_dat_tour,
        dt.ma_booking,
        dt.ma_nguoi_dung,
        nd.ho_ten AS ten_khach_hang,
        nd.email AS email_tai_khoan,
        nd.so_dien_thoai AS sdt_tai_khoan,

        dt.ten_lien_he,
        dt.sdt_lien_he,
        dt.email_lien_he,
        dt.ghi_chu,

        dt.ma_lich,
        lt.ngay_khoi_hanh,
        lt.ngay_ket_thuc,
        lt.so_cho_toi_da,
        lt.so_cho_con_lai,

        t.ma_tour,
        t.ten_tour,

        dt.so_nguoi_lon,
        dt.so_tre_em,
        dt.so_nguoi_lon + dt.so_tre_em AS tong_so_khach,

        dt.gia_nguoi_lon_ap_dung,
        dt.gia_tre_em_ap_dung,
        dt.phu_thu_phong_don_ap_dung,
        dt.phu_thu,
        dt.tong_tien,

        ISNULL(tt.da_thanh_toan, 0) AS da_thanh_toan,
        dt.tong_tien - ISNULL(tt.da_thanh_toan, 0) AS con_lai,

        dt.trang_thai_booking,
        dt.ngay_dat,
        dt.ngay_huy,
        dt.ly_do_huy
      FROM DATTOUR dt
      INNER JOIN NGUOIDUNG nd ON nd.ma_nguoi_dung = dt.ma_nguoi_dung
      INNER JOIN LICHTOUR lt ON lt.ma_lich = dt.ma_lich
      INNER JOIN TOUR t ON t.ma_tour = lt.ma_tour
      OUTER APPLY (
        SELECT SUM(so_tien) AS da_thanh_toan
        FROM THANHTOAN
        WHERE ma_dat_tour = dt.ma_dat_tour
          AND trang_thai_thanh_toan = @paymentConfirmed
      ) tt
      WHERE dt.ma_dat_tour = @ma_dat_tour;
    `);

  const booking = bookingResult.recordset[0];

  if (!booking) {
    const error = new Error("Không tìm thấy booking");
    error.statusCode = 404;
    throw error;
  }

  const passengersResult = await pool
    .request()
    .input("ma_dat_tour", sql.Int, maDatTour)
    .query(`
      SELECT
        ma_hanh_khach,
        ho_ten,
        ngay_sinh,
        gioi_tinh,
        loai_khach,
        so_giay_to,
        ghi_chu
      FROM HANHKHACH
      WHERE ma_dat_tour = @ma_dat_tour
      ORDER BY ma_hanh_khach ASC;
    `);

  const paymentsResult = await pool
    .request()
    .input("ma_dat_tour", sql.Int, maDatTour)
    .query(`
      SELECT
        ma_thanh_toan,
        phuong_thuc,
        loai_thanh_toan,
        so_tien,
        noi_dung_chuyen_khoan,
        trang_thai_thanh_toan,
        ma_giao_dich,
        ngay_thanh_toan,
        ngay_xac_nhan,
        nguoi_xac_nhan,
        ghi_chu
      FROM THANHTOAN
      WHERE ma_dat_tour = @ma_dat_tour
      ORDER BY ngay_thanh_toan DESC, ma_thanh_toan DESC;
    `);

  const historyResult = await pool
    .request()
    .input("ma_dat_tour", sql.Int, maDatTour)
    .query(`
      SELECT
        ls.ma_lich_su,
        ls.trang_thai_cu,
        ls.trang_thai_moi,
        ls.thoi_gian,
        ls.ghi_chu,
        ls.nguoi_thuc_hien,
        nd.ho_ten AS ten_nguoi_thuc_hien
      FROM LICHSUTRANGTHAIBOOKING ls
      LEFT JOIN NGUOIDUNG nd ON nd.ma_nguoi_dung = ls.nguoi_thuc_hien
      WHERE ls.ma_dat_tour = @ma_dat_tour
      ORDER BY ls.thoi_gian DESC, ls.ma_lich_su DESC;
    `);

  return {
    ...booking,
    hanh_khach: passengersResult.recordset,
    thanh_toan: paymentsResult.recordset,
    lich_su_trang_thai: historyResult.recordset,
  };
}

async function updateBookingStatus(maDatTour, status, ghiChu, adminUser) {
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);

  const allowedStatuses = Object.values(BOOKING_STATUS);

  if (!allowedStatuses.includes(status)) {
    const error = new Error("Trạng thái booking không hợp lệ");
    error.statusCode = 400;
    throw error;
  }

  const adminId = getAdminId(adminUser);

  if (!adminId) {
    const error = new Error("Không xác định được tài khoản admin");
    error.statusCode = 401;
    throw error;
  }

  await transaction.begin();

  try {
    const bookingResult = await new sql.Request(transaction)
      .input("ma_dat_tour", sql.Int, maDatTour)
      .input("paymentConfirmed", sql.NVarChar(100), PAYMENT_STATUS.CONFIRMED)
      .query(`
        SELECT
          dt.ma_dat_tour,
          dt.ma_lich,
          dt.trang_thai_booking,
          dt.tong_tien,
          dt.so_nguoi_lon,
          dt.so_tre_em,
          lt.ngay_ket_thuc,
          ISNULL(tt.da_thanh_toan, 0) AS da_thanh_toan
        FROM DATTOUR dt WITH (UPDLOCK, ROWLOCK)
        INNER JOIN LICHTOUR lt ON lt.ma_lich = dt.ma_lich
        OUTER APPLY (
          SELECT SUM(so_tien) AS da_thanh_toan
          FROM THANHTOAN
          WHERE ma_dat_tour = dt.ma_dat_tour
            AND trang_thai_thanh_toan = @paymentConfirmed
        ) tt
        WHERE dt.ma_dat_tour = @ma_dat_tour;
      `);

    const booking = bookingResult.recordset[0];

    if (!booking) {
      const error = new Error("Không tìm thấy booking");
      error.statusCode = 404;
      throw error;
    }

    const oldStatus = booking.trang_thai_booking;

    if (
      oldStatus === BOOKING_STATUS.CANCELLED ||
      oldStatus === BOOKING_STATUS.COMPLETED
    ) {
      const error = new Error("Booking đã kết thúc, không thể cập nhật trạng thái");
      error.statusCode = 400;
      throw error;
    }

    if (status === oldStatus) {
      const error = new Error("Trạng thái mới trùng với trạng thái hiện tại");
      error.statusCode = 400;
      throw error;
    }

    const daThanhToan = Number(booking.da_thanh_toan || 0);
    const tongTien = Number(booking.tong_tien || 0);
    const tienCocToiThieu = tongTien * 0.25;

    if (status === BOOKING_STATUS.DEPOSITED && daThanhToan < tienCocToiThieu) {
      const error = new Error("Booking chưa thanh toán đủ tiền cọc tối thiểu 25%");
      error.statusCode = 400;
      throw error;
    }

    if (status === BOOKING_STATUS.CONFIRMED && daThanhToan < tongTien) {
      const error = new Error("Booking chưa thanh toán đủ toàn bộ số tiền");
      error.statusCode = 400;
      throw error;
    }

    await new sql.Request(transaction)
      .input("ma_dat_tour", sql.Int, maDatTour)
      .input("trang_thai_booking", sql.NVarChar(100), status)
      .query(`
        UPDATE DATTOUR
        SET trang_thai_booking = @trang_thai_booking
        WHERE ma_dat_tour = @ma_dat_tour;
      `);

    await createBookingHistory(transaction, {
      maDatTour,
      adminId,
      oldStatus,
      newStatus: status,
      ghiChu,
    });

    await transaction.commit();

    return await getBookingDetail(maDatTour);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

async function cancelBookingByAdmin(maDatTour, lyDoHuy, adminUser) {
  const pool = await getPool();
  const transaction = new sql.Transaction(pool);

  if (!lyDoHuy || !lyDoHuy.trim()) {
    const error = new Error("Vui lòng nhập lý do hủy booking");
    error.statusCode = 400;
    throw error;
  }

  const adminId = getAdminId(adminUser);

  if (!adminId) {
    const error = new Error("Không xác định được tài khoản admin");
    error.statusCode = 401;
    throw error;
  }

  await transaction.begin();

  try {
    const bookingResult = await new sql.Request(transaction)
      .input("ma_dat_tour", sql.Int, maDatTour)
      .query(`
        SELECT
          ma_dat_tour,
          ma_lich,
          so_nguoi_lon,
          so_tre_em,
          trang_thai_booking
        FROM DATTOUR WITH (UPDLOCK, ROWLOCK)
        WHERE ma_dat_tour = @ma_dat_tour;
      `);

    const booking = bookingResult.recordset[0];

    if (!booking) {
      const error = new Error("Không tìm thấy booking");
      error.statusCode = 404;
      throw error;
    }

    if (
      booking.trang_thai_booking === BOOKING_STATUS.CANCELLED ||
      booking.trang_thai_booking === BOOKING_STATUS.COMPLETED
    ) {
      const error = new Error("Booking đã kết thúc, không thể hủy");
      error.statusCode = 400;
      throw error;
    }

    await new sql.Request(transaction)
      .input("ma_dat_tour", sql.Int, maDatTour)
      .input("ly_do_huy", sql.NVarChar(500), lyDoHuy)
      .input("bookingCancelled", sql.NVarChar(100), BOOKING_STATUS.CANCELLED)
      .query(`
        UPDATE DATTOUR
        SET
          trang_thai_booking = @bookingCancelled,
          ngay_huy = GETDATE(),
          ly_do_huy = @ly_do_huy
        WHERE ma_dat_tour = @ma_dat_tour;
      `);

    await createBookingHistory(transaction, {
      maDatTour,
      adminId,
      oldStatus: booking.trang_thai_booking,
      newStatus: BOOKING_STATUS.CANCELLED,
      ghiChu: lyDoHuy,
    });

    await transaction.commit();

    return await getBookingDetail(maDatTour);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

async function getBookingsBySchedule(maLich) {
  const pool = await getPool();

  const summaryResult = await pool
    .request()
    .input("ma_lich", sql.Int, maLich)
    .input("bookingCancelled", sql.NVarChar(100), BOOKING_STATUS.CANCELLED)
    .input("paymentConfirmed", sql.NVarChar(100), PAYMENT_STATUS.CONFIRMED)
    .query(`
      SELECT
        lt.ma_lich,
        lt.ngay_khoi_hanh,
        lt.ngay_ket_thuc,
        lt.so_cho_toi_da,
        lt.so_cho_con_lai,
        ISNULL(SUM(dt.so_nguoi_lon + dt.so_tre_em), 0) AS so_cho_da_dat,
        lt.trang_thai AS trang_thai_lich,

        t.ma_tour,
        t.ten_tour,

        COUNT(dt.ma_dat_tour) AS tong_booking,
        ISNULL(SUM(dt.so_nguoi_lon + dt.so_tre_em), 0) AS tong_hanh_khach,
        ISNULL(SUM(dt.tong_tien), 0) AS tong_tien_booking,
        ISNULL(SUM(tt.da_thanh_toan), 0) AS tong_da_thanh_toan,
        ISNULL(SUM(dt.tong_tien - ISNULL(tt.da_thanh_toan, 0)), 0) AS tong_con_lai
      FROM LICHTOUR lt
      INNER JOIN TOUR t ON t.ma_tour = lt.ma_tour
      LEFT JOIN DATTOUR dt
        ON dt.ma_lich = lt.ma_lich
        AND dt.trang_thai_booking <> @bookingCancelled
      OUTER APPLY (
        SELECT SUM(so_tien) AS da_thanh_toan
        FROM THANHTOAN
        WHERE ma_dat_tour = dt.ma_dat_tour
          AND trang_thai_thanh_toan = @paymentConfirmed
      ) tt
      WHERE lt.ma_lich = @ma_lich
      GROUP BY
        lt.ma_lich,
        lt.ngay_khoi_hanh,
        lt.ngay_ket_thuc,
        lt.so_cho_toi_da,
        lt.so_cho_con_lai,
        lt.trang_thai,
        t.ma_tour,
        t.ten_tour;
    `);

  const summary = summaryResult.recordset[0];

  if (!summary) {
    const error = new Error("Không tìm thấy lịch tour");
    error.statusCode = 404;
    throw error;
  }

  const bookingsResult = await pool
    .request()
    .input("ma_lich", sql.Int, maLich)
    .input("paymentConfirmed", sql.NVarChar(100), PAYMENT_STATUS.CONFIRMED)
    .query(`
      SELECT
        dt.ma_dat_tour,
        dt.ma_booking,
        dt.ma_nguoi_dung,
        nd.ho_ten AS ten_khach_hang,
        nd.email AS email_tai_khoan,
        nd.so_dien_thoai AS sdt_tai_khoan,
        dt.ten_lien_he,
        dt.sdt_lien_he,
        dt.email_lien_he,
        dt.ghi_chu,
        dt.so_nguoi_lon,
        dt.so_tre_em,
        dt.so_nguoi_lon + dt.so_tre_em AS tong_so_khach,
        dt.tong_tien,
        ISNULL(tt.da_thanh_toan, 0) AS da_thanh_toan,
        dt.tong_tien - ISNULL(tt.da_thanh_toan, 0) AS con_lai,
        dt.trang_thai_booking,
        dt.ngay_dat
      FROM DATTOUR dt
      INNER JOIN NGUOIDUNG nd ON nd.ma_nguoi_dung = dt.ma_nguoi_dung
      OUTER APPLY (
        SELECT SUM(so_tien) AS da_thanh_toan
        FROM THANHTOAN
        WHERE ma_dat_tour = dt.ma_dat_tour
          AND trang_thai_thanh_toan = @paymentConfirmed
      ) tt
      WHERE dt.ma_lich = @ma_lich
      ORDER BY dt.ngay_dat DESC, dt.ma_dat_tour DESC;
    `);

  const bookingIds = bookingsResult.recordset.map((booking) => booking.ma_dat_tour);
  let passengers = [];

  if (bookingIds.length > 0) {
    const passengersRequest = pool.request();
    const idParams = bookingIds.map((id, index) => {
      const paramName = `ma_dat_tour_${index}`;
      passengersRequest.input(paramName, sql.Int, id);
      return `@${paramName}`;
    });

    const passengersResult = await passengersRequest.query(`
      SELECT
        ma_hanh_khach,
        ma_dat_tour,
        ho_ten,
        ngay_sinh,
        gioi_tinh,
        loai_khach,
        so_giay_to,
        ghi_chu
      FROM HANHKHACH
      WHERE ma_dat_tour IN (${idParams.join(", ")})
      ORDER BY ma_dat_tour ASC, ma_hanh_khach ASC;
    `);

    passengers = passengersResult.recordset;
  }

  const passengersByBooking = passengers.reduce((map, passenger) => {
    const key = passenger.ma_dat_tour;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(passenger);
    return map;
  }, new Map());

  return {
    summary,
    bookings: bookingsResult.recordset.map((booking) => ({
      ...booking,
      hanh_khach: passengersByBooking.get(booking.ma_dat_tour) || [],
    })),
  };
}

module.exports = {
  getAllBookings,
  getBookingDetail,
  updateBookingStatus,
  cancelBookingByAdmin,
  getBookingsBySchedule,
};

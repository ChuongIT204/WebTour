const { sql, connectDB } = require("../../config/db");
const generateBookingCode = require("../../utils/generateBookingCode");
const { getCurrentUserId } = require("../../utils/authUser");
const {
  BOOKING_STATUS,
  PAYMENT_STATUS,
  SCHEDULE_STATUS,
  TOUR_STATUS,
} = require("../../utils/domainConstants");

const PASSENGER_TYPE = {
  ADULT: "Người lớn",
  CHILD: "Trẻ em",
};

const VALID_GENDERS = ["Nam", "Nữ", "Khác"];

function calculateAgeAtDate(birthDateValue, referenceDateValue) {
  const birthDate = new Date(birthDateValue);
  const referenceDate = new Date(referenceDateValue);

  if (Number.isNaN(birthDate.getTime()) || Number.isNaN(referenceDate.getTime())) {
    return null;
  }

  let age = referenceDate.getFullYear() - birthDate.getFullYear();
  const hasBirthdayPassed =
    referenceDate.getMonth() > birthDate.getMonth() ||
    (referenceDate.getMonth() === birthDate.getMonth() && referenceDate.getDate() >= birthDate.getDate());

  if (!hasBirthdayPassed) age -= 1;

  return age;
}

function passengerAgeError(passenger, departureDate) {
  const passengerName = passenger?.ho_ten || "không tên";

  if (!passenger?.ngay_sinh) {
    return `Vui lòng nhập ngày sinh cho hành khách ${passengerName}.`;
  }

  const age = calculateAgeAtDate(passenger.ngay_sinh, departureDate);

  if (age === null || age < 0) {
    return `Ngày sinh của hành khách ${passengerName} không hợp lệ.`;
  }

  if (passenger.loai_khach === PASSENGER_TYPE.CHILD && age >= 12) {
    return `Hành khách [${passengerName}] loại Trẻ em phải dưới 12 tuổi tính đến ngày khởi hành.`;
  }

  if (passenger.loai_khach === PASSENGER_TYPE.ADULT && age < 12) {
    return `Hành khách [${passengerName}] loại Người lớn phải từ 12 tuổi trở lên tính đến ngày khởi hành.`;
  }

  return null;
}

function isAdmin(user) {
  const role = user?.quyen || user?.role || user?.ten_quyen;
  return role === "Admin" || role === "Quản trị viên";
}

async function createBooking(currentUserId, data) {
  const {
    ma_lich,
    so_nguoi_lon,
    so_tre_em,
    phu_thu = 0,
    yeu_cau_phong_don = false,
    ten_lien_he,
    sdt_lien_he,
    email_lien_he,
    ghi_chu,
    hanh_khach
  } = data;

  if (!ma_lich || !ten_lien_he || !sdt_lien_he || !email_lien_he) {
    throw new Error("MISSING_FIELDS");
  }

  if (!Array.isArray(hanh_khach) || hanh_khach.length === 0) {
    throw new Error("PASSENGERS_REQUIRED");
  }

  const soNguoiLon = Number(so_nguoi_lon) || 0;
  const soTreEm = Number(so_tre_em) || 0;
  const tongSoNguoi = soNguoiLon + soTreEm;

  if (tongSoNguoi <= 0) {
    throw new Error("INVALID_GUEST_COUNT");
  }

  if (hanh_khach.length !== tongSoNguoi) {
    throw new Error("PASSENGER_COUNT_NOT_MATCH");
  }

  const invalidPassenger = hanh_khach.find((item) => (
    !item?.ho_ten ||
    ![PASSENGER_TYPE.ADULT, PASSENGER_TYPE.CHILD].includes(item.loai_khach) ||
    (item.gioi_tinh && !VALID_GENDERS.includes(item.gioi_tinh))
  ));

  if (invalidPassenger) {
    throw new Error("INVALID_PASSENGER_INFO");
  }

  const countNguoiLon = hanh_khach.filter(
    (item) => item.loai_khach === PASSENGER_TYPE.ADULT
  ).length;

  const countTreEm = hanh_khach.filter(
    (item) => item.loai_khach === PASSENGER_TYPE.CHILD
  ).length;

  if (countNguoiLon !== soNguoiLon || countTreEm !== soTreEm) {
    throw new Error("PASSENGER_TYPE_NOT_MATCH");
  }

  const pool = await connectDB();
  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);

    const lichResult = await new sql.Request(transaction)
      .input("ma_lich", sql.Int, ma_lich)
      .input("trang_thai_tour", sql.NVarChar, TOUR_STATUS.ACTIVE)
      .query(`
        SELECT 
          lt.ma_lich,
          lt.ma_tour,
          lt.ngay_khoi_hanh,
          lt.ngay_ket_thuc,
          lt.so_cho_toi_da,
          lt.so_cho_con_lai,
          lt.gia_nguoi_lon,
          lt.gia_tre_em,
          lt.phu_thu_phong_don,
          lt.trang_thai,
          t.ten_tour,
          t.trang_thai AS trang_thai_tour
        FROM LICHTOUR lt WITH (UPDLOCK, HOLDLOCK)
        JOIN TOUR t ON lt.ma_tour = t.ma_tour
        WHERE lt.ma_lich = @ma_lich
      `);

    if (lichResult.recordset.length === 0) {
      throw new Error("SCHEDULE_NOT_FOUND");
    }

    const lich = lichResult.recordset[0];

    if (lich.trang_thai_tour !== TOUR_STATUS.ACTIVE) {
      throw new Error("TOUR_NOT_ACTIVE");
    }

    const departureDate = new Date(lich.ngay_khoi_hanh);
    const today = new Date();
    departureDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    if (Number.isNaN(departureDate.getTime()) || departureDate < today) {
      throw new Error("SCHEDULE_UNAVAILABLE");
    }

    if (lich.trang_thai !== SCHEDULE_STATUS.AVAILABLE) {
      throw new Error("SCHEDULE_NOT_OPEN");
    }

    if (lich.so_cho_con_lai < tongSoNguoi) {
      throw new Error("NOT_ENOUGH_SEATS");
    }

    const invalidAgeMessage = hanh_khach
      .map((item) => passengerAgeError(item, lich.ngay_khoi_hanh))
      .find(Boolean);

    if (invalidAgeMessage) {
      const error = new Error(invalidAgeMessage);
      error.code = "INVALID_PASSENGER_AGE";
      throw error;
    }

    const giaNguoiLon = Number(lich.gia_nguoi_lon) || 0;
    const giaTreEm = Number(lich.gia_tre_em) || 0;
    const legacySurcharge = Number(phu_thu) || 0;
    const extraSurcharge = Number(data.phu_thu_khac) || 0;

    if (legacySurcharge < 0 || extraSurcharge < 0) {
      throw new Error("INVALID_SURCHARGE");
    }

    const hasSingleRoomRequest =
      yeu_cau_phong_don === true ||
      yeu_cau_phong_don === "true" ||
      legacySurcharge > 0;
    const phuThuPhongDonApDung = hasSingleRoomRequest ? Number(lich.phu_thu_phong_don) || 0 : 0;
    const phuThu = hasSingleRoomRequest
      ? Math.max(legacySurcharge, phuThuPhongDonApDung) + extraSurcharge
      : legacySurcharge + extraSurcharge;

    const tongTien = soNguoiLon * giaNguoiLon + soTreEm * giaTreEm + phuThu;
    const maBooking = generateBookingCode();

    const bookingResult = await new sql.Request(transaction)
      .input("ma_nguoi_dung", sql.Int, currentUserId)
      .input("ma_lich", sql.Int, ma_lich)
      .input("ma_booking", sql.NVarChar, maBooking)
      .input("so_nguoi_lon", sql.Int, soNguoiLon)
      .input("so_tre_em", sql.Int, soTreEm)
      .input("phu_thu", sql.Decimal(18, 2), phuThu)
      .input("tong_tien", sql.Decimal(18, 2), tongTien)
      .input("gia_nguoi_lon_ap_dung", sql.Decimal(18, 2), giaNguoiLon)
      .input("gia_tre_em_ap_dung", sql.Decimal(18, 2), giaTreEm)
      .input("phu_thu_phong_don_ap_dung", sql.Decimal(18, 2), phuThuPhongDonApDung)
      .input("ten_lien_he", sql.NVarChar, ten_lien_he)
      .input("sdt_lien_he", sql.NVarChar, sdt_lien_he)
      .input("email_lien_he", sql.NVarChar, email_lien_he)
      .input("ghi_chu", sql.NVarChar, ghi_chu || null)
      .input("bookingWaitingPayment", sql.NVarChar, BOOKING_STATUS.WAITING_PAYMENT)
      .query(`
        DECLARE @newId INT;

        INSERT INTO DATTOUR (
          ma_nguoi_dung,
          ma_lich,
          ma_booking,
          so_nguoi_lon,
          so_tre_em,
          phu_thu,
          tong_tien,
          gia_nguoi_lon_ap_dung,
          gia_tre_em_ap_dung,
          phu_thu_phong_don_ap_dung,
          ten_lien_he,
          sdt_lien_he,
          email_lien_he,
          ghi_chu,
          trang_thai_booking
        )
        VALUES (
          @ma_nguoi_dung,
          @ma_lich,
          @ma_booking,
          @so_nguoi_lon,
          @so_tre_em,
          @phu_thu,
          @tong_tien,
          @gia_nguoi_lon_ap_dung,
          @gia_tre_em_ap_dung,
          @phu_thu_phong_don_ap_dung,
          @ten_lien_he,
          @sdt_lien_he,
          @email_lien_he,
          @ghi_chu,
          @bookingWaitingPayment
        );

        SET @newId = SCOPE_IDENTITY();

        SELECT 
          ma_dat_tour,
          ma_booking,
          tong_tien,
          trang_thai_booking
        FROM DATTOUR
        WHERE ma_dat_tour = @newId;
      `);

    const booking = bookingResult.recordset[0];
    const maDatTour = booking.ma_dat_tour;

    const seatUpdateResult = await new sql.Request(transaction)
      .input("ma_lich", sql.Int, ma_lich)
      .input("tong_so_nguoi", sql.Int, tongSoNguoi)
      .query(`
        UPDATE LICHTOUR
        SET so_cho_con_lai = so_cho_con_lai - @tong_so_nguoi
        WHERE ma_lich = @ma_lich
          AND trang_thai = N'Còn chỗ'
          AND ngay_khoi_hanh >= CAST(GETDATE() AS DATE)
          AND so_cho_con_lai >= @tong_so_nguoi;
      `);

    if (seatUpdateResult.rowsAffected[0] === 0) {
      throw new Error("NOT_ENOUGH_SEATS");
    }

    for (const item of hanh_khach) {
      await new sql.Request(transaction)
        .input("ma_dat_tour", sql.Int, maDatTour)
        .input("ho_ten", sql.NVarChar, item.ho_ten)
        .input("ngay_sinh", sql.Date, item.ngay_sinh || null)
        .input("gioi_tinh", sql.NVarChar, item.gioi_tinh || null)
        .input("loai_khach", sql.NVarChar, item.loai_khach)
        .input("so_giay_to", sql.NVarChar, item.so_giay_to || null)
        .input("ghi_chu", sql.NVarChar, item.ghi_chu || null)
        .query(`
          INSERT INTO HANHKHACH (
            ma_dat_tour,
            ho_ten,
            ngay_sinh,
            gioi_tinh,
            loai_khach,
            so_giay_to,
            ghi_chu
          )
          VALUES (
            @ma_dat_tour,
            @ho_ten,
            @ngay_sinh,
            @gioi_tinh,
            @loai_khach,
            @so_giay_to,
            @ghi_chu
          )
        `);
    }

    await transaction.commit();

    return {
      ma_dat_tour: booking.ma_dat_tour,
      ma_booking: booking.ma_booking,
      tong_tien: Number(booking.tong_tien),
      tien_coc_toi_thieu: Number(booking.tong_tien) * 0.25,
      trang_thai_booking: booking.trang_thai_booking
    };
  } catch (error) {
    try {
      await transaction.rollback();
    } catch (rollbackError) {
      console.error("Rollback error:", rollbackError.message);
    }

    throw error;
  }
}

async function getMyBookings(currentUserId) {
  const pool = await connectDB();

  const result = await pool.request()
    .input("ma_nguoi_dung", sql.Int, currentUserId)
    .input("paymentConfirmed", sql.NVarChar(100), PAYMENT_STATUS.CONFIRMED)
    .query(`
      SELECT 
        dt.ma_dat_tour,
        dt.ma_booking,
        t.ten_tour,
        lt.ngay_khoi_hanh,
        lt.ngay_ket_thuc,
        dt.so_nguoi_lon,
        dt.so_tre_em,
        dt.so_nguoi_lon + dt.so_tre_em AS tong_so_nguoi,
        dt.tong_tien,
        ISNULL(tt.so_tien_da_thanh_toan, 0) AS so_tien_da_thanh_toan,
        dt.tong_tien - ISNULL(tt.so_tien_da_thanh_toan, 0) AS so_tien_con_lai,
        dt.trang_thai_booking,
        dt.ngay_dat
      FROM DATTOUR dt
      JOIN LICHTOUR lt ON dt.ma_lich = lt.ma_lich
      JOIN TOUR t ON lt.ma_tour = t.ma_tour
      LEFT JOIN (
        SELECT 
          ma_dat_tour,
          SUM(CASE 
            WHEN trang_thai_thanh_toan = @paymentConfirmed 
            THEN so_tien 
            ELSE 0 
          END) AS so_tien_da_thanh_toan
        FROM THANHTOAN
        GROUP BY ma_dat_tour
      ) tt ON dt.ma_dat_tour = tt.ma_dat_tour
      WHERE dt.ma_nguoi_dung = @ma_nguoi_dung
      ORDER BY dt.ngay_dat DESC
    `);

  return result.recordset;
}

async function getBookingById(id, currentUser) {
  const pool = await connectDB();
  const currentUserId = getCurrentUserId(currentUser);

  const bookingResult = await pool.request()
    .input("ma_dat_tour", sql.Int, id)
    .input("paymentConfirmed", sql.NVarChar(100), PAYMENT_STATUS.CONFIRMED)
    .query(`
      SELECT 
        dt.ma_dat_tour,
        dt.ma_nguoi_dung,
        dt.ma_lich,
        dt.ma_booking,
        dt.so_nguoi_lon,
        dt.so_tre_em,
        dt.so_nguoi_lon + dt.so_tre_em AS tong_so_nguoi,
        dt.phu_thu,
        dt.tong_tien,
        dt.gia_nguoi_lon_ap_dung,
        dt.gia_tre_em_ap_dung,
        dt.phu_thu_phong_don_ap_dung,
        dt.ten_lien_he,
        dt.sdt_lien_he,
        dt.email_lien_he,
        dt.ghi_chu,
        dt.trang_thai_booking,
        dt.ngay_dat,
        dt.ngay_huy,
        dt.ly_do_huy,
        lt.ngay_khoi_hanh,
        lt.ngay_ket_thuc,
        t.ma_tour,
        t.ten_tour,
        t.hinh_dai_dien,
        nd.ho_ten AS ten_khach_hang,
        ISNULL(tt.so_tien_da_thanh_toan, 0) AS so_tien_da_thanh_toan,
        dt.tong_tien - ISNULL(tt.so_tien_da_thanh_toan, 0) AS so_tien_con_lai
      FROM DATTOUR dt
      JOIN NGUOIDUNG nd ON dt.ma_nguoi_dung = nd.ma_nguoi_dung
      JOIN LICHTOUR lt ON dt.ma_lich = lt.ma_lich
      JOIN TOUR t ON lt.ma_tour = t.ma_tour
      LEFT JOIN (
        SELECT 
          ma_dat_tour,
          SUM(CASE 
            WHEN trang_thai_thanh_toan = @paymentConfirmed 
            THEN so_tien 
            ELSE 0 
          END) AS so_tien_da_thanh_toan
        FROM THANHTOAN
        GROUP BY ma_dat_tour
      ) tt ON dt.ma_dat_tour = tt.ma_dat_tour
      WHERE dt.ma_dat_tour = @ma_dat_tour
    `);

  if (bookingResult.recordset.length === 0) {
    throw new Error("BOOKING_NOT_FOUND");
  }

  const booking = bookingResult.recordset[0];

  if (!isAdmin(currentUser) && booking.ma_nguoi_dung !== currentUserId) {
    throw new Error("FORBIDDEN");
  }

  const passengersResult = await pool.request()
    .input("ma_dat_tour", sql.Int, id)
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
      ORDER BY ma_hanh_khach ASC
    `);

  const paymentsResult = await pool.request()
    .input("ma_dat_tour", sql.Int, id)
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
        ghi_chu
      FROM THANHTOAN
      WHERE ma_dat_tour = @ma_dat_tour
      ORDER BY ngay_thanh_toan DESC
    `);

  const historyResult = await pool.request()
    .input("ma_dat_tour", sql.Int, id)
    .query(`
      SELECT 
        ls.ma_lich_su,
        ls.trang_thai_cu,
        ls.trang_thai_moi,
        ls.thoi_gian,
        ls.ghi_chu,
        nd.ho_ten AS nguoi_thuc_hien
      FROM LICHSUTRANGTHAIBOOKING ls
      LEFT JOIN NGUOIDUNG nd ON ls.nguoi_thuc_hien = nd.ma_nguoi_dung
      WHERE ls.ma_dat_tour = @ma_dat_tour
      ORDER BY ls.thoi_gian DESC
    `);

  return {
    booking,
    hanh_khach: passengersResult.recordset,
    thanh_toan: paymentsResult.recordset,
    lich_su_trang_thai: historyResult.recordset
  };
}

async function cancelBooking(id, currentUserId, lyDoHuy) {
  const pool = await connectDB();

  await pool.request()
    .input("ma_dat_tour", sql.Int, id)
    .input("ma_nguoi_dung", sql.Int, currentUserId)
    .input("ly_do_huy", sql.NVarChar, lyDoHuy || "Khách hàng hủy booking")
    .query(`
      EXEC SP_KHACH_HUY_BOOKING
        @ma_dat_tour = @ma_dat_tour,
        @ma_nguoi_dung = @ma_nguoi_dung,
        @ly_do_huy = @ly_do_huy
    `);

  const result = await pool.request()
    .input("ma_dat_tour", sql.Int, id)
    .query(`
      SELECT 
        ma_dat_tour,
        ma_booking,
        trang_thai_booking,
        ngay_huy
      FROM DATTOUR
      WHERE ma_dat_tour = @ma_dat_tour
    `);

  return result.recordset[0];
}

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking
};

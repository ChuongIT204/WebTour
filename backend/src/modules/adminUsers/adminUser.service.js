const { sql, connectDB } = require("../../config/db");
const { BOOKING_STATUS, PAYMENT_STATUS } = require("../../utils/domainConstants");

const USER_STATUS = {
  ACTIVE: "Hoạt động",
  LOCKED: "Bị khóa",
};

function getCurrentUserId(user) {
  return user?.ma_nguoi_dung || user?.id || user?.userId || null;
}

function isAdmin(user) {
  const role = user?.quyen || user?.role || user?.ten_quyen;
  return role === "Admin" || role === "Quản trị viên";
}

function isAdminRoleName(roleName) {
  return roleName === "Admin" || roleName === "Quản trị viên";
}

async function getAllUsers(query = {}) {
  const pool = await connectDB();

  const page = Number(query.page) > 0 ? Number(query.page) : 1;
  const limit = Number(query.limit) > 0 ? Number(query.limit) : 10;
  const offset = (page - 1) * limit;

  const keyword = query.keyword || null;
  const maQuyen = query.ma_quyen ? Number(query.ma_quyen) : null;
  const trangThai = query.trang_thai || null;

  const request = pool.request();

  request.input("offset", sql.Int, offset);
  request.input("limit", sql.Int, limit);
  request.input("keyword", sql.NVarChar(255), keyword ? `%${keyword}%` : null);
  request.input("ma_quyen", sql.Int, maQuyen);
  request.input("trang_thai", sql.NVarChar(100), trangThai);

  const result = await request.query(`
    SELECT
      nd.ma_nguoi_dung,
      nd.ma_quyen,
      q.ten_quyen,
      nd.ho_ten,
      nd.email,
      nd.so_dien_thoai,
      nd.dia_chi,
      nd.trang_thai,
      nd.ngay_tao,

      COUNT(*) OVER() AS total_rows
    FROM NGUOIDUNG nd
    LEFT JOIN QUYEN q ON q.ma_quyen = nd.ma_quyen
    WHERE
      nd.email NOT LIKE N'guest-%@guest.webtour.local'
      AND (@ma_quyen IS NULL OR nd.ma_quyen = @ma_quyen)
      AND (@trang_thai IS NULL OR nd.trang_thai = @trang_thai)
      AND (
        @keyword IS NULL
        OR nd.ho_ten LIKE @keyword
        OR nd.email LIKE @keyword
        OR nd.so_dien_thoai LIKE @keyword
      )
    ORDER BY nd.ngay_tao DESC, nd.ma_nguoi_dung DESC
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

async function getUserDetail(maNguoiDung) {
  const pool = await connectDB();

  const userResult = await pool.request()
    .input("ma_nguoi_dung", sql.Int, maNguoiDung)
    .input("paymentConfirmed", sql.NVarChar(100), PAYMENT_STATUS.CONFIRMED)
    .input("bookingCancelled", sql.NVarChar(100), BOOKING_STATUS.CANCELLED)
    .query(`
      SELECT
        nd.ma_nguoi_dung,
        nd.ma_quyen,
        q.ten_quyen,
        nd.ho_ten,
        nd.email,
        nd.so_dien_thoai,
        nd.dia_chi,
        nd.trang_thai,
        nd.ngay_tao,

        ISNULL(bookingStats.tong_booking, 0) AS tong_booking,
        ISNULL(bookingStats.booking_hieu_luc, 0) AS booking_hieu_luc,
        ISNULL(bookingStats.booking_da_huy, 0) AS booking_da_huy,
        ISNULL(bookingStats.tong_tien_booking, 0) AS tong_tien_booking,
        ISNULL(paymentStats.tong_da_thanh_toan, 0) AS tong_da_thanh_toan
      FROM NGUOIDUNG nd
      LEFT JOIN QUYEN q ON q.ma_quyen = nd.ma_quyen

      OUTER APPLY (
        SELECT
          COUNT(*) AS tong_booking,
          SUM(CASE WHEN dt.trang_thai_booking <> @bookingCancelled THEN 1 ELSE 0 END) AS booking_hieu_luc,
          SUM(CASE WHEN dt.trang_thai_booking = @bookingCancelled THEN 1 ELSE 0 END) AS booking_da_huy,
          SUM(dt.tong_tien) AS tong_tien_booking
        FROM DATTOUR dt
        WHERE dt.ma_nguoi_dung = nd.ma_nguoi_dung
      ) bookingStats

      OUTER APPLY (
        SELECT
          SUM(tt.so_tien) AS tong_da_thanh_toan
        FROM THANHTOAN tt
        INNER JOIN DATTOUR dt ON dt.ma_dat_tour = tt.ma_dat_tour
        WHERE dt.ma_nguoi_dung = nd.ma_nguoi_dung
          AND tt.trang_thai_thanh_toan = @paymentConfirmed
      ) paymentStats

      WHERE nd.ma_nguoi_dung = @ma_nguoi_dung;
    `);

  const user = userResult.recordset[0];

  if (!user) {
    const error = new Error("Không tìm thấy người dùng");
    error.statusCode = 404;
    throw error;
  }

  const recentBookingsResult = await pool.request()
    .input("ma_nguoi_dung", sql.Int, maNguoiDung)
    .input("paymentConfirmed", sql.NVarChar(100), PAYMENT_STATUS.CONFIRMED)
    .query(`
      SELECT TOP 10
        dt.ma_dat_tour,
        dt.ma_booking,
        dt.ma_lich,
        t.ten_tour,
        lt.ngay_khoi_hanh,
        lt.ngay_ket_thuc,
        dt.so_nguoi_lon,
        dt.so_tre_em,
        dt.tong_tien,
        ISNULL(paid.da_thanh_toan, 0) AS da_thanh_toan,
        dt.tong_tien - ISNULL(paid.da_thanh_toan, 0) AS con_lai,
        dt.trang_thai_booking,
        dt.ngay_dat
      FROM DATTOUR dt
      INNER JOIN LICHTOUR lt ON lt.ma_lich = dt.ma_lich
      INNER JOIN TOUR t ON t.ma_tour = lt.ma_tour
      OUTER APPLY (
        SELECT SUM(tt.so_tien) AS da_thanh_toan
        FROM THANHTOAN tt
        WHERE tt.ma_dat_tour = dt.ma_dat_tour
          AND tt.trang_thai_thanh_toan = @paymentConfirmed
      ) paid
      WHERE dt.ma_nguoi_dung = @ma_nguoi_dung
      ORDER BY dt.ngay_dat DESC, dt.ma_dat_tour DESC;
    `);

  return {
    ...user,
    bookings_gan_day: recentBookingsResult.recordset,
  };
}

async function getAllRoles() {
  const pool = await connectDB();

  const result = await pool.request().query(`
    SELECT
      ma_quyen,
      ten_quyen,
      mo_ta
    FROM QUYEN
    ORDER BY ma_quyen ASC;
  `);

  return result.recordset;
}

async function updateUserStatus(maNguoiDung, payload, currentUser) {
  if (!isAdmin(currentUser)) {
    const error = new Error("Bạn không có quyền thực hiện chức năng này");
    error.statusCode = 403;
    throw error;
  }

  const currentUserId = getCurrentUserId(currentUser);

  if (!currentUserId) {
    const error = new Error("Không xác định được tài khoản admin");
    error.statusCode = 401;
    throw error;
  }

  if (Number(maNguoiDung) === Number(currentUserId)) {
    const error = new Error("Admin không được tự khóa hoặc thay đổi trạng thái tài khoản của chính mình");
    error.statusCode = 400;
    throw error;
  }

  const trangThai = payload.trang_thai;

  if (!trangThai) {
    const error = new Error("Vui lòng nhập trạng thái tài khoản");
    error.statusCode = 400;
    throw error;
  }

  const allowedStatuses = Object.values(USER_STATUS);

  if (!allowedStatuses.includes(trangThai)) {
    const error = new Error("Trạng thái tài khoản không hợp lệ");
    error.statusCode = 400;
    throw error;
  }

  const pool = await connectDB();

  const checkResult = await pool.request()
    .input("ma_nguoi_dung", sql.Int, maNguoiDung)
    .query(`
      SELECT nd.ma_nguoi_dung, nd.trang_thai, q.ten_quyen
      FROM NGUOIDUNG nd
      LEFT JOIN QUYEN q ON q.ma_quyen = nd.ma_quyen
      WHERE nd.ma_nguoi_dung = @ma_nguoi_dung;
    `);

  if (checkResult.recordset.length === 0) {
    const error = new Error("Không tìm thấy người dùng");
    error.statusCode = 404;
    throw error;
  }

  const targetUser = checkResult.recordset[0];

  if (trangThai === USER_STATUS.LOCKED && isAdminRoleName(targetUser.ten_quyen)) {
    const error = new Error("Admin không được khóa tài khoản quản trị viên khác");
    error.statusCode = 400;
    throw error;
  }

  await pool.request()
    .input("ma_nguoi_dung", sql.Int, maNguoiDung)
    .input("trang_thai", sql.NVarChar(100), trangThai)
    .query(`
      UPDATE NGUOIDUNG
      SET trang_thai = @trang_thai
      WHERE ma_nguoi_dung = @ma_nguoi_dung;
    `);

  return await getUserDetail(maNguoiDung);
}

async function updateUserRole(maNguoiDung, payload, currentUser) {
  if (!isAdmin(currentUser)) {
    const error = new Error("Bạn không có quyền thực hiện chức năng này");
    error.statusCode = 403;
    throw error;
  }

  const currentUserId = getCurrentUserId(currentUser);

  if (!currentUserId) {
    const error = new Error("Không xác định được tài khoản admin");
    error.statusCode = 401;
    throw error;
  }

  if (Number(maNguoiDung) === Number(currentUserId)) {
    const error = new Error("Admin không được tự thay đổi quyền của chính mình");
    error.statusCode = 400;
    throw error;
  }

  const maQuyen = Number(payload.ma_quyen);

  if (!maQuyen) {
    const error = new Error("Vui lòng nhập mã quyền");
    error.statusCode = 400;
    throw error;
  }

  const pool = await connectDB();

  const roleResult = await pool.request()
    .input("ma_quyen", sql.Int, maQuyen)
    .query(`
      SELECT ma_quyen, ten_quyen
      FROM QUYEN
      WHERE ma_quyen = @ma_quyen;
    `);

  if (roleResult.recordset.length === 0) {
    const error = new Error("Quyền không tồn tại");
    error.statusCode = 404;
    throw error;
  }

  const userResult = await pool.request()
    .input("ma_nguoi_dung", sql.Int, maNguoiDung)
    .query(`
      SELECT nd.ma_nguoi_dung, q.ten_quyen
      FROM NGUOIDUNG nd
      LEFT JOIN QUYEN q ON q.ma_quyen = nd.ma_quyen
      WHERE nd.ma_nguoi_dung = @ma_nguoi_dung;
    `);

  if (userResult.recordset.length === 0) {
    const error = new Error("Không tìm thấy người dùng");
    error.statusCode = 404;
    throw error;
  }

  if (isAdminRoleName(userResult.recordset[0].ten_quyen)) {
    const error = new Error("Admin không được thay đổi quyền của tài khoản quản trị viên khác");
    error.statusCode = 400;
    throw error;
  }

  await pool.request()
    .input("ma_nguoi_dung", sql.Int, maNguoiDung)
    .input("ma_quyen", sql.Int, maQuyen)
    .query(`
      UPDATE NGUOIDUNG
      SET ma_quyen = @ma_quyen
      WHERE ma_nguoi_dung = @ma_nguoi_dung;
    `);

  return await getUserDetail(maNguoiDung);
}

module.exports = {
  getAllUsers,
  getUserDetail,
  getAllRoles,
  updateUserStatus,
  updateUserRole,
};

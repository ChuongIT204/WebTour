const { sql, connectDB } = require("../../config/db");
const { TOUR_REQUEST_STATUS } = require("../../utils/domainConstants");

function getUserId(user) {
  return user?.ma_nguoi_dung || user?.id || user?.userId || null;
}

function validateCreatePayload(payload) {
  const {
    ten_khach_hang,
    so_dien_thoai,
    email,
    so_luong_khach,
    dia_diem_mong_muon,
    ngay_du_kien,
  } = payload;

  if (!ten_khach_hang || !so_dien_thoai || !email || !dia_diem_mong_muon || !ngay_du_kien) {
    const error = new Error("Vui lòng nhập đầy đủ thông tin bắt buộc");
    error.statusCode = 400;
    throw error;
  }

  if (!Number.isInteger(Number(so_luong_khach)) || Number(so_luong_khach) < 20) {
    const error = new Error("Yêu cầu tour đoàn chỉ áp dụng cho đoàn từ 20 khách trở lên");
    error.statusCode = 400;
    throw error;
  }

  const selectedDate = new Date(ngay_du_kien);
  const today = new Date();

  today.setHours(0, 0, 0, 0);

  if (Number.isNaN(selectedDate.getTime()) || selectedDate < today) {
    const error = new Error("Ngày dự kiến không hợp lệ");
    error.statusCode = 400;
    throw error;
  }

  if (payload.ngan_sach_du_kien !== undefined && payload.ngan_sach_du_kien !== null && Number(payload.ngan_sach_du_kien) < 0) {
    const error = new Error("Ngân sách dự kiến không được âm");
    error.statusCode = 400;
    throw error;
  }
}

async function createTourRequest(payload, currentUser) {
  validateCreatePayload(payload);

  const userId = getUserId(currentUser);

  if (!userId) {
    const error = new Error("Không xác định được người dùng");
    error.statusCode = 401;
    throw error;
  }

  const pool = await connectDB();

  const result = await pool.request()
    .input("ma_nguoi_dung", sql.Int, userId)
    .input("ten_khach_hang", sql.NVarChar(255), payload.ten_khach_hang)
    .input("so_dien_thoai", sql.NVarChar(20), payload.so_dien_thoai)
    .input("email", sql.NVarChar(255), payload.email)
    .input("so_luong_khach", sql.Int, Number(payload.so_luong_khach))
    .input("dia_diem_mong_muon", sql.NVarChar(500), payload.dia_diem_mong_muon)
    .input("ngay_du_kien", sql.Date, payload.ngay_du_kien)
    .input("ngan_sach_du_kien", sql.Decimal(18, 2), payload.ngan_sach_du_kien || null)
    .input("yeu_cau_khac", sql.NVarChar(sql.MAX), payload.yeu_cau_khac || null)
    .input("trang_thai", sql.NVarChar(100), TOUR_REQUEST_STATUS.WAITING)
    .query(`
      INSERT INTO YEUCAUTOURDOAN (
        ma_nguoi_dung,
        ten_khach_hang,
        so_dien_thoai,
        email,
        so_luong_khach,
        dia_diem_mong_muon,
        ngay_du_kien,
        ngan_sach_du_kien,
        yeu_cau_khac,
        trang_thai,
        ngay_gui
      )
      OUTPUT INSERTED.*
      VALUES (
        @ma_nguoi_dung,
        @ten_khach_hang,
        @so_dien_thoai,
        @email,
        @so_luong_khach,
        @dia_diem_mong_muon,
        @ngay_du_kien,
        @ngan_sach_du_kien,
        @yeu_cau_khac,
        @trang_thai,
        GETDATE()
      );
    `);

  return result.recordset[0];
}

async function getMyTourRequests(currentUser) {
  const userId = getUserId(currentUser);

  if (!userId) {
    const error = new Error("Không xác định được người dùng");
    error.statusCode = 401;
    throw error;
  }

  const pool = await connectDB();

  const result = await pool.request()
    .input("ma_nguoi_dung", sql.Int, userId)
    .query(`
      SELECT
        yc.ma_yeu_cau,
        yc.ten_khach_hang,
        yc.so_dien_thoai,
        yc.email,
        yc.so_luong_khach,
        yc.dia_diem_mong_muon,
        yc.ngay_du_kien,
        yc.ngan_sach_du_kien,
        yc.yeu_cau_khac,
        yc.trang_thai,
        yc.ngay_gui,
        t.ma_tour,
        t.ten_tour,
        t.trang_thai AS trang_thai_tour
      FROM YEUCAUTOURDOAN yc
      LEFT JOIN TOUR t ON t.ma_yeu_cau = yc.ma_yeu_cau
      WHERE yc.ma_nguoi_dung = @ma_nguoi_dung
      ORDER BY yc.ngay_gui DESC, yc.ma_yeu_cau DESC;
    `);

  return result.recordset;
}

async function getMyTourRequestDetail(maYeuCau, currentUser) {
  const userId = getUserId(currentUser);

  if (!userId) {
    const error = new Error("Không xác định được người dùng");
    error.statusCode = 401;
    throw error;
  }

  const pool = await connectDB();

  const result = await pool.request()
    .input("ma_yeu_cau", sql.Int, maYeuCau)
    .input("ma_nguoi_dung", sql.Int, userId)
    .query(`
      SELECT
        yc.ma_yeu_cau,
        yc.ma_nguoi_dung,
        yc.ten_khach_hang,
        yc.so_dien_thoai,
        yc.email,
        yc.so_luong_khach,
        yc.dia_diem_mong_muon,
        yc.ngay_du_kien,
        yc.ngan_sach_du_kien,
        yc.yeu_cau_khac,
        yc.trang_thai,
        yc.ngay_gui,
        t.ma_tour,
        t.ten_tour,
        t.trang_thai AS trang_thai_tour
      FROM YEUCAUTOURDOAN yc
      LEFT JOIN TOUR t ON t.ma_yeu_cau = yc.ma_yeu_cau
      WHERE yc.ma_yeu_cau = @ma_yeu_cau
        AND yc.ma_nguoi_dung = @ma_nguoi_dung;
    `);

  const data = result.recordset[0];

  if (!data) {
    const error = new Error("Không tìm thấy yêu cầu tour đoàn");
    error.statusCode = 404;
    throw error;
  }

  return data;
}

module.exports = {
  createTourRequest,
  getMyTourRequests,
  getMyTourRequestDetail,
};

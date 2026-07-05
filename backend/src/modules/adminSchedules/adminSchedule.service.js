const { sql, connectDB } = require("../../config/db");
const { BOOKING_STATUS, SCHEDULE_STATUS } = require("../../utils/domainConstants");

const VALID_SCHEDULE_STATUSES = Object.values(SCHEDULE_STATUS);

function makeError(message, statusCode = 400, code = "BAD_REQUEST") {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  return error;
}

function paging(query = {}) {
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 20, 1), 100);
  return { page, limit, offset: (page - 1) * limit };
}

function isValidDate(value) {
  return value && !Number.isNaN(new Date(value).getTime());
}

function validateStatus(status) {
  return VALID_SCHEDULE_STATUSES.includes(status);
}

async function getSchedules(query = {}) {
  const pool = await connectDB();
  const { page, limit, offset } = paging(query);
  const keyword = query.keyword ? `%${query.keyword}%` : null;
  const maTour = query.ma_tour ? Number(query.ma_tour) : null;
  const trangThai = query.trang_thai || null;

  const data = await pool.request()
    .input("keyword", sql.NVarChar, keyword)
    .input("ma_tour", sql.Int, maTour)
    .input("trang_thai", sql.NVarChar, trangThai)
    .input("bookingCancelled", sql.NVarChar(100), BOOKING_STATUS.CANCELLED)
    .input("offset", sql.Int, offset)
    .input("limit", sql.Int, limit)
    .query(`
      SELECT
        lt.ma_lich, lt.ma_tour, t.ten_tour,
        lt.ngay_khoi_hanh, lt.ngay_ket_thuc,
        lt.so_cho_toi_da, lt.so_cho_con_lai,
        ISNULL(booked.so_cho_da_dat, 0) AS so_cho_da_dat,
        lt.gia_nguoi_lon, lt.gia_tre_em, lt.phu_thu_phong_don,
        lt.trang_thai
      FROM LICHTOUR lt
      JOIN TOUR t ON t.ma_tour = lt.ma_tour
      OUTER APPLY (
        SELECT SUM(dt.so_nguoi_lon + dt.so_tre_em) AS so_cho_da_dat
        FROM DATTOUR dt
        WHERE dt.ma_lich = lt.ma_lich
          AND dt.trang_thai_booking <> @bookingCancelled
      ) booked
      WHERE (@keyword IS NULL OR t.ten_tour LIKE @keyword)
        AND (@ma_tour IS NULL OR lt.ma_tour = @ma_tour)
        AND (@trang_thai IS NULL OR lt.trang_thai = @trang_thai)
      ORDER BY lt.ngay_khoi_hanh DESC, lt.ma_lich DESC
      OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;
    `);

  const count = await pool.request()
    .input("keyword", sql.NVarChar, keyword)
    .input("ma_tour", sql.Int, maTour)
    .input("trang_thai", sql.NVarChar, trangThai)
    .query(`
      SELECT COUNT(*) AS total
      FROM LICHTOUR lt
      JOIN TOUR t ON t.ma_tour = lt.ma_tour
      WHERE (@keyword IS NULL OR t.ten_tour LIKE @keyword)
        AND (@ma_tour IS NULL OR lt.ma_tour = @ma_tour)
        AND (@trang_thai IS NULL OR lt.trang_thai = @trang_thai);
    `);

  return { items: data.recordset, pagination: { page, limit, total: count.recordset[0].total } };
}

async function getScheduleDetail(id) {
  const maLich = Number(id);
  if (!maLich) throw makeError("Mã lịch tour không hợp lệ", 400, "INVALID_SCHEDULE_ID");
  const pool = await connectDB();

  const result = await pool.request()
    .input("ma_lich", sql.Int, maLich)
    .input("bookingCancelled", sql.NVarChar(100), BOOKING_STATUS.CANCELLED)
    .query(`
      SELECT
        lt.ma_lich, lt.ma_tour, t.ten_tour,
        lt.ngay_khoi_hanh, lt.ngay_ket_thuc,
        lt.so_cho_toi_da, lt.so_cho_con_lai,
        ISNULL(booked.so_cho_da_dat, 0) AS so_cho_da_dat,
        lt.gia_nguoi_lon, lt.gia_tre_em, lt.phu_thu_phong_don,
        lt.trang_thai
      FROM LICHTOUR lt
      JOIN TOUR t ON t.ma_tour = lt.ma_tour
      OUTER APPLY (
        SELECT SUM(dt.so_nguoi_lon + dt.so_tre_em) AS so_cho_da_dat
        FROM DATTOUR dt
        WHERE dt.ma_lich = lt.ma_lich
          AND dt.trang_thai_booking <> @bookingCancelled
      ) booked
      WHERE lt.ma_lich = @ma_lich;
    `);

  if (!result.recordset[0]) throw makeError("Không tìm thấy lịch tour", 404, "SCHEDULE_NOT_FOUND");
  return result.recordset[0];
}

async function ensureTour(pool, maTour) {
  const result = await pool.request()
    .input("ma_tour", sql.Int, maTour)
    .query(`SELECT ma_tour FROM TOUR WHERE ma_tour=@ma_tour;`);
  if (!result.recordset[0]) throw makeError("Tour không tồn tại", 404, "TOUR_NOT_FOUND");
}

function normalizeSchedule(body, old = null) {
  const maTour = body.ma_tour !== undefined ? Number(body.ma_tour) : old?.ma_tour;
  const ngayKhoiHanh = body.ngay_khoi_hanh !== undefined ? body.ngay_khoi_hanh : old?.ngay_khoi_hanh;
  const ngayKetThuc = body.ngay_ket_thuc !== undefined ? body.ngay_ket_thuc : old?.ngay_ket_thuc;
  const soChoToiDa = body.so_cho_toi_da !== undefined ? Number(body.so_cho_toi_da) : Number(old?.so_cho_toi_da);
  const oldBooked = old ? Number(old.so_cho_toi_da) - Number(old.so_cho_con_lai) : 0;
  let soChoConLai;
  if (body.so_cho_con_lai !== undefined) soChoConLai = Number(body.so_cho_con_lai);
  else if (old && body.so_cho_toi_da !== undefined) soChoConLai = soChoToiDa - oldBooked;
  else soChoConLai = old ? Number(old.so_cho_con_lai) : soChoToiDa;

  const giaNguoiLon = body.gia_nguoi_lon !== undefined ? Number(body.gia_nguoi_lon) : Number(old?.gia_nguoi_lon);
  const giaTreEm = body.gia_tre_em !== undefined ? Number(body.gia_tre_em) : Number(old?.gia_tre_em);
  const phuThuPhongDon = body.phu_thu_phong_don !== undefined ? Number(body.phu_thu_phong_don) : Number(old?.phu_thu_phong_don || 0);
  const trangThai = body.trang_thai || (soChoConLai > 0 ? (old?.trang_thai || SCHEDULE_STATUS.AVAILABLE) : SCHEDULE_STATUS.FULL);

  if (!maTour) throw makeError("Vui lòng chọn tour", 400, "MISSING_TOUR_ID");
  if (!isValidDate(ngayKhoiHanh) || !isValidDate(ngayKetThuc)) throw makeError("Ngày lịch tour không hợp lệ", 400, "INVALID_DATE");
  if (new Date(ngayKetThuc) < new Date(ngayKhoiHanh)) throw makeError("Ngày kết thúc phải lớn hơn hoặc bằng ngày khởi hành", 400, "INVALID_DATE_RANGE");
  if (soChoToiDa <= 0) throw makeError("Số chỗ tối đa phải lớn hơn 0", 400, "INVALID_MAX_SEATS");
  if (old && soChoToiDa < oldBooked) throw makeError("Số chỗ tối đa không được nhỏ hơn số chỗ đã đặt", 400, "MAX_SEATS_LESS_THAN_BOOKED");
  if (soChoConLai < 0 || soChoConLai > soChoToiDa) throw makeError("Số chỗ còn lại không hợp lệ", 400, "INVALID_REMAINING_SEATS");
  if (giaNguoiLon < 0 || giaTreEm < 0 || phuThuPhongDon < 0) throw makeError("Giá tour và phụ thu không được âm", 400, "INVALID_PRICE");
  if (!validateStatus(trangThai)) throw makeError("Trạng thái lịch tour không hợp lệ", 400, "INVALID_SCHEDULE_STATUS");

  return { maTour, ngayKhoiHanh, ngayKetThuc, soChoToiDa, soChoConLai, giaNguoiLon, giaTreEm, phuThuPhongDon, trangThai };
}

async function createSchedule(body) {
  const pool = await connectDB();
  const data = normalizeSchedule(body);
  await ensureTour(pool, data.maTour);

  const result = await pool.request()
    .input("ma_tour", sql.Int, data.maTour)
    .input("ngay_khoi_hanh", sql.Date, data.ngayKhoiHanh)
    .input("ngay_ket_thuc", sql.Date, data.ngayKetThuc)
    .input("so_cho_toi_da", sql.Int, data.soChoToiDa)
    .input("so_cho_con_lai", sql.Int, data.soChoConLai)
    .input("gia_nguoi_lon", sql.Decimal(18, 2), data.giaNguoiLon)
    .input("gia_tre_em", sql.Decimal(18, 2), data.giaTreEm)
    .input("phu_thu_phong_don", sql.Decimal(18, 2), data.phuThuPhongDon)
    .input("trang_thai", sql.NVarChar, data.trangThai)
    .query(`
      INSERT INTO LICHTOUR (ma_tour, ngay_khoi_hanh, ngay_ket_thuc, so_cho_toi_da, so_cho_con_lai, gia_nguoi_lon, gia_tre_em, phu_thu_phong_don, trang_thai)
      OUTPUT inserted.*
      VALUES (@ma_tour, @ngay_khoi_hanh, @ngay_ket_thuc, @so_cho_toi_da, @so_cho_con_lai, @gia_nguoi_lon, @gia_tre_em, @phu_thu_phong_don, @trang_thai);
    `);

  return result.recordset[0];
}

async function updateSchedule(id, body) {
  const maLich = Number(id);
  if (!maLich) throw makeError("Mã lịch tour không hợp lệ", 400, "INVALID_SCHEDULE_ID");
  const pool = await connectDB();
  const oldResult = await pool.request().input("ma_lich", sql.Int, maLich).query(`SELECT * FROM LICHTOUR WHERE ma_lich=@ma_lich;`);
  const old = oldResult.recordset[0];
  if (!old) throw makeError("Không tìm thấy lịch tour", 404, "SCHEDULE_NOT_FOUND");

  const data = normalizeSchedule(body, old);
  await ensureTour(pool, data.maTour);

  await pool.request()
    .input("ma_lich", sql.Int, maLich)
    .input("ma_tour", sql.Int, data.maTour)
    .input("ngay_khoi_hanh", sql.Date, data.ngayKhoiHanh)
    .input("ngay_ket_thuc", sql.Date, data.ngayKetThuc)
    .input("so_cho_toi_da", sql.Int, data.soChoToiDa)
    .input("so_cho_con_lai", sql.Int, data.soChoConLai)
    .input("gia_nguoi_lon", sql.Decimal(18, 2), data.giaNguoiLon)
    .input("gia_tre_em", sql.Decimal(18, 2), data.giaTreEm)
    .input("phu_thu_phong_don", sql.Decimal(18, 2), data.phuThuPhongDon)
    .input("trang_thai", sql.NVarChar, data.trangThai)
    .query(`
      UPDATE LICHTOUR
      SET ma_tour=@ma_tour, ngay_khoi_hanh=@ngay_khoi_hanh, ngay_ket_thuc=@ngay_ket_thuc,
          so_cho_toi_da=@so_cho_toi_da, so_cho_con_lai=@so_cho_con_lai,
          gia_nguoi_lon=@gia_nguoi_lon, gia_tre_em=@gia_tre_em,
          phu_thu_phong_don=@phu_thu_phong_don, trang_thai=@trang_thai
      WHERE ma_lich=@ma_lich;
    `);

  return await getScheduleDetail(maLich);
}

async function updateScheduleStatus(id, body) {
  const maLich = Number(id);
  const trangThai = body.trang_thai;
  if (!maLich) throw makeError("Mã lịch tour không hợp lệ", 400, "INVALID_SCHEDULE_ID");
  if (!validateStatus(trangThai)) throw makeError("Trạng thái lịch tour không hợp lệ", 400, "INVALID_SCHEDULE_STATUS");
  const pool = await connectDB();
  const result = await pool.request()
    .input("ma_lich", sql.Int, maLich)
    .input("trang_thai", sql.NVarChar, trangThai)
    .query(`UPDATE LICHTOUR SET trang_thai=@trang_thai WHERE ma_lich=@ma_lich;`);
  if (result.rowsAffected[0] === 0) throw makeError("Không tìm thấy lịch tour", 404, "SCHEDULE_NOT_FOUND");
  return await getScheduleDetail(maLich);
}

module.exports = { getSchedules, getScheduleDetail, createSchedule, updateSchedule, updateScheduleStatus };

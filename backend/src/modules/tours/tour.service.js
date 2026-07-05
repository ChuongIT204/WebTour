const { sql, connectDB } = require("../../config/db");
const { SCHEDULE_STATUS, TOUR_STATUS } = require("../../utils/domainConstants");

function normalizePositiveInt(value, defaultValue, maxValue = null) {
  const parsed = Number.parseInt(value, 10);

  if (!Number.isInteger(parsed) || parsed <= 0) {
    return defaultValue;
  }

  if (maxValue && parsed > maxValue) {
    return maxValue;
  }

  return parsed;
}

function normalizeNullableInt(value) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

async function checkActiveTourExists(pool, tourId) {
  const result = await pool.request()
    .input("ma_tour", sql.Int, tourId)
    .input("trang_thai_tour", sql.NVarChar, TOUR_STATUS.ACTIVE)
    .query(`
      SELECT ma_tour
      FROM TOUR
      WHERE ma_tour = @ma_tour
        AND trang_thai = @trang_thai_tour
    `);

  return result.recordset.length > 0;
}

async function getTours(query) {
  const pool = await connectDB();

  const page = normalizePositiveInt(query.page, 1);
  const limit = normalizePositiveInt(query.limit, 10, 100);
  const offset = (page - 1) * limit;

  const keyword = typeof query.keyword === "string" ? query.keyword.trim() : "";
  const ma_khu_vuc = normalizeNullableInt(query.ma_khu_vuc);
  const ma_danh_muc = normalizeNullableInt(query.ma_danh_muc);

  const request = pool.request()
    .input("keyword", sql.NVarChar, `%${keyword}%`)
    .input("ma_khu_vuc", sql.Int, ma_khu_vuc)
    .input("ma_danh_muc", sql.Int, ma_danh_muc)
    .input("trang_thai_tour", sql.NVarChar, TOUR_STATUS.ACTIVE)
    .input("trang_thai_lich_mo_ban", sql.NVarChar, SCHEDULE_STATUS.AVAILABLE)
    .input("offset", sql.Int, offset)
    .input("limit", sql.Int, limit);

  const dataResult = await request.query(`
    SELECT 
      t.ma_tour,
      t.ten_tour,
      t.mo_ta,
      t.so_ngay,
      t.so_dem,
      t.co_may_bay,
      t.hinh_dai_dien,
      t.trang_thai,
      dm.ten_danh_muc,
      dia_diem_chinh.ten_dia_diem AS dia_diem_chinh,
      gia_tour.gia_tu,
      gia_tour.so_lich_con_cho
    FROM TOUR t
    JOIN DANHMUCTOUR dm ON t.ma_danh_muc = dm.ma_danh_muc
    OUTER APPLY (
      SELECT TOP 1 dd.ten_dia_diem
      FROM TOUR_DIADIEM td
      JOIN DIADIEM dd ON td.ma_dia_diem = dd.ma_dia_diem
      WHERE td.ma_tour = t.ma_tour
      ORDER BY td.la_dia_diem_chinh DESC, td.thu_tu_tham_quan ASC, dd.ma_dia_diem ASC
    ) dia_diem_chinh
    OUTER APPLY (
      SELECT
        MIN(lt.gia_nguoi_lon) AS gia_tu,
        COUNT(*) AS so_lich_con_cho
      FROM LICHTOUR lt
      WHERE lt.ma_tour = t.ma_tour
        AND lt.trang_thai = @trang_thai_lich_mo_ban
        AND lt.ngay_khoi_hanh >= CAST(GETDATE() AS DATE)
    ) gia_tour
    WHERE t.trang_thai = @trang_thai_tour
      AND (
        @keyword = N'%%'
        OR t.ten_tour LIKE @keyword
        OR t.mo_ta LIKE @keyword
        OR dm.ten_danh_muc LIKE @keyword
        OR EXISTS (
          SELECT 1
          FROM TOUR_DIADIEM td_keyword
          JOIN DIADIEM dd_keyword ON td_keyword.ma_dia_diem = dd_keyword.ma_dia_diem
          JOIN KHUVUC kv_keyword ON dd_keyword.ma_khu_vuc = kv_keyword.ma_khu_vuc
          WHERE td_keyword.ma_tour = t.ma_tour
            AND (
              dd_keyword.ten_dia_diem LIKE @keyword
              OR dd_keyword.tinh_thanh LIKE @keyword
              OR kv_keyword.ten_khu_vuc LIKE @keyword
            )
        )
      )
      AND (
        @ma_khu_vuc IS NULL
        OR EXISTS (
          SELECT 1
          FROM TOUR_DIADIEM td_kv
          JOIN DIADIEM dd_kv ON td_kv.ma_dia_diem = dd_kv.ma_dia_diem
          WHERE td_kv.ma_tour = t.ma_tour
            AND dd_kv.ma_khu_vuc = @ma_khu_vuc
        )
      )
      AND (@ma_danh_muc IS NULL OR t.ma_danh_muc = @ma_danh_muc)
    ORDER BY t.ma_tour DESC
    OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
  `);

  const countRequest = pool.request()
    .input("keyword", sql.NVarChar, `%${keyword}%`)
    .input("ma_khu_vuc", sql.Int, ma_khu_vuc)
    .input("ma_danh_muc", sql.Int, ma_danh_muc)
    .input("trang_thai_tour", sql.NVarChar, TOUR_STATUS.ACTIVE);

  const countResult = await countRequest.query(`
    SELECT COUNT(DISTINCT t.ma_tour) AS total
    FROM TOUR t
    WHERE t.trang_thai = @trang_thai_tour
      AND (
        @keyword = N'%%'
        OR t.ten_tour LIKE @keyword
        OR t.mo_ta LIKE @keyword
        OR EXISTS (
          SELECT 1
          FROM DANHMUCTOUR dm_keyword
          WHERE dm_keyword.ma_danh_muc = t.ma_danh_muc
            AND dm_keyword.ten_danh_muc LIKE @keyword
        )
        OR EXISTS (
          SELECT 1
          FROM TOUR_DIADIEM td_keyword
          JOIN DIADIEM dd_keyword ON td_keyword.ma_dia_diem = dd_keyword.ma_dia_diem
          JOIN KHUVUC kv_keyword ON dd_keyword.ma_khu_vuc = kv_keyword.ma_khu_vuc
          WHERE td_keyword.ma_tour = t.ma_tour
            AND (
              dd_keyword.ten_dia_diem LIKE @keyword
              OR dd_keyword.tinh_thanh LIKE @keyword
              OR kv_keyword.ten_khu_vuc LIKE @keyword
            )
        )
      )
      AND (
        @ma_khu_vuc IS NULL
        OR EXISTS (
          SELECT 1
          FROM TOUR_DIADIEM td_kv
          JOIN DIADIEM dd_kv ON td_kv.ma_dia_diem = dd_kv.ma_dia_diem
          WHERE td_kv.ma_tour = t.ma_tour
            AND dd_kv.ma_khu_vuc = @ma_khu_vuc
        )
      )
      AND (@ma_danh_muc IS NULL OR t.ma_danh_muc = @ma_danh_muc)
  `);

  const total = countResult.recordset[0].total;

  return {
    tours: dataResult.recordset,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

async function getTourFilters() {
  const pool = await connectDB();

  const categoriesResult = await pool.request().query(`
    SELECT ma_danh_muc, ten_danh_muc
    FROM DANHMUCTOUR
    ORDER BY ten_danh_muc ASC;
  `);

  const regionsResult = await pool.request().query(`
    SELECT ma_khu_vuc, ten_khu_vuc
    FROM KHUVUC
    ORDER BY ma_khu_vuc ASC;
  `);

  return {
    categories: categoriesResult.recordset,
    regions: regionsResult.recordset,
  };
}

async function getTourById(id) {
  const pool = await connectDB();

  const tourResult = await pool.request()
    .input("ma_tour", sql.Int, id)
    .input("trang_thai_tour", sql.NVarChar, TOUR_STATUS.ACTIVE)
    .input("trang_thai_lich_mo_ban", sql.NVarChar, SCHEDULE_STATUS.AVAILABLE)
    .query(`
      SELECT 
        t.ma_tour,
        t.ten_tour,
        t.mo_ta,
        t.lich_trinh_chi_tiet,
        t.so_ngay,
        t.so_dem,
        t.co_may_bay,
        t.khach_san_mo_ta,
        t.phuong_tien_mo_ta,
        t.dich_vu_bao_gom,
        t.dich_vu_khong_bao_gom,
        t.quy_dinh_tour,
        t.hinh_dai_dien,
        t.la_tour_rieng,
        t.trang_thai,
        t.ngay_tao,
        dm.ma_danh_muc,
        dm.ten_danh_muc,
        dia_diem_chinh.ten_dia_diem AS dia_diem_chinh,
        gia_tour.gia_tu
      FROM TOUR t
      JOIN DANHMUCTOUR dm ON t.ma_danh_muc = dm.ma_danh_muc
      OUTER APPLY (
        SELECT TOP 1 dd.ten_dia_diem
        FROM TOUR_DIADIEM td
        JOIN DIADIEM dd ON td.ma_dia_diem = dd.ma_dia_diem
        WHERE td.ma_tour = t.ma_tour
        ORDER BY td.la_dia_diem_chinh DESC, td.thu_tu_tham_quan ASC, dd.ma_dia_diem ASC
      ) dia_diem_chinh
      OUTER APPLY (
        SELECT MIN(lt.gia_nguoi_lon) AS gia_tu
        FROM LICHTOUR lt
        WHERE lt.ma_tour = t.ma_tour
          AND lt.trang_thai = @trang_thai_lich_mo_ban
          AND lt.ngay_khoi_hanh >= CAST(GETDATE() AS DATE)
      ) gia_tour
      WHERE t.ma_tour = @ma_tour
        AND t.trang_thai = @trang_thai_tour
    `);

  if (tourResult.recordset.length === 0) {
    throw new Error("TOUR_NOT_FOUND");
  }

  const diaDiemResult = await pool.request()
    .input("ma_tour", sql.Int, id)
    .query(`
      SELECT 
        dd.ma_dia_diem,
        dd.ten_dia_diem,
        dd.tinh_thanh,
        kv.ma_khu_vuc,
        kv.ten_khu_vuc,
        td.thu_tu_tham_quan,
        td.la_dia_diem_chinh
      FROM TOUR_DIADIEM td
      JOIN DIADIEM dd ON td.ma_dia_diem = dd.ma_dia_diem
      JOIN KHUVUC kv ON dd.ma_khu_vuc = kv.ma_khu_vuc
      WHERE td.ma_tour = @ma_tour
      ORDER BY td.thu_tu_tham_quan ASC
    `);

  const schedulesResult = await pool.request()
    .input("ma_tour", sql.Int, id)
    .input("trang_thai_con_cho", sql.NVarChar, SCHEDULE_STATUS.AVAILABLE)
    .query(`
      SELECT
        ma_lich,
        ma_tour,
        ngay_khoi_hanh,
        ngay_ket_thuc,
        so_cho_toi_da,
        so_cho_toi_da - so_cho_con_lai AS so_cho_da_dat,
        so_cho_con_lai,
        gia_nguoi_lon,
        gia_tre_em,
        phu_thu_phong_don,
        trang_thai
      FROM LICHTOUR
      WHERE ma_tour = @ma_tour
        AND ngay_khoi_hanh >= CAST(GETDATE() AS DATE)
        AND trang_thai = @trang_thai_con_cho
        AND so_cho_con_lai > 0
      ORDER BY ngay_khoi_hanh ASC;
    `);

  return {
    ...tourResult.recordset[0],
    dia_diem: diaDiemResult.recordset,
    lich_tours: schedulesResult.recordset
  };
}

async function getTourSchedules(tourId) {
  const pool = await connectDB();

  const isActiveTour = await checkActiveTourExists(pool, tourId);

  if (!isActiveTour) {
    throw new Error("TOUR_NOT_FOUND");
  }

  const result = await pool.request()
    .input("ma_tour", sql.Int, tourId)
    .input("trang_thai_con_cho", sql.NVarChar, SCHEDULE_STATUS.AVAILABLE)
    .query(`
      SELECT 
        ma_lich,
        ma_tour,
        ngay_khoi_hanh,
        ngay_ket_thuc,
        so_cho_toi_da,
        so_cho_toi_da - so_cho_con_lai AS so_cho_da_dat,
        so_cho_con_lai,
        gia_nguoi_lon,
        gia_tre_em,
        phu_thu_phong_don,
        trang_thai
      FROM LICHTOUR
      WHERE ma_tour = @ma_tour
        AND ngay_khoi_hanh >= CAST(GETDATE() AS DATE)
        AND trang_thai = @trang_thai_con_cho
        AND so_cho_con_lai > 0
      ORDER BY ngay_khoi_hanh ASC
    `);

  return result.recordset;
}

async function getScheduleById(maLich) {
  const pool = await connectDB();

  const result = await pool.request()
    .input("ma_lich", sql.Int, maLich)
    .input("trang_thai_tour", sql.NVarChar, TOUR_STATUS.ACTIVE)
    .input("trang_thai_con_cho", sql.NVarChar, SCHEDULE_STATUS.AVAILABLE)
    .query(`
      SELECT
        lt.ma_lich,
        lt.ma_tour,
        lt.ngay_khoi_hanh,
        lt.ngay_ket_thuc,
        lt.so_cho_toi_da,
        lt.so_cho_toi_da - lt.so_cho_con_lai AS so_cho_da_dat,
        lt.so_cho_con_lai,
        lt.gia_nguoi_lon,
        lt.gia_tre_em,
        lt.phu_thu_phong_don,
        lt.trang_thai,
        t.ten_tour,
        t.mo_ta,
        t.so_ngay,
        t.so_dem,
        t.hinh_dai_dien
      FROM LICHTOUR lt
      JOIN TOUR t ON t.ma_tour = lt.ma_tour
      WHERE lt.ma_lich = @ma_lich
        AND t.trang_thai = @trang_thai_tour
        AND lt.ngay_khoi_hanh >= CAST(GETDATE() AS DATE)
        AND lt.trang_thai = @trang_thai_con_cho
        AND lt.so_cho_con_lai > 0;
    `);

  if (result.recordset.length === 0) {
    throw new Error("SCHEDULE_UNAVAILABLE");
  }

  return result.recordset[0];
}

module.exports = {
  getTours,
  getTourFilters,
  getTourById,
  getTourSchedules,
  getScheduleById
};

const fs = require("fs");
const path = require("path");
const { sql, connectDB } = require("../../config/db");
const { getCurrentUserId: currentUserId } = require("../../utils/authUser");
const { TOUR_REQUEST_STATUS, TOUR_STATUS } = require("../../utils/domainConstants");

const VALID_TOUR_STATUSES = Object.values(TOUR_STATUS);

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

function bool(value, defaultValue = false) {
  if (value === undefined || value === null) return defaultValue;
  if ([true, 1, "1", "true"].includes(value)) return true;
  if ([false, 0, "0", "false"].includes(value)) return false;
  return defaultValue;
}

function validStatus(status) {
  return VALID_TOUR_STATUSES.includes(status);
}

async function getTours(query = {}) {
  const pool = await connectDB();
  const { page, limit, offset } = paging(query);
  const keyword = query.keyword ? `%${query.keyword}%` : null;
  const maDanhMuc = query.ma_danh_muc ? Number(query.ma_danh_muc) : null;
  const trangThai = query.trang_thai || null;
  const coMayBay = query.co_may_bay === undefined ? null : (bool(query.co_may_bay) ? 1 : 0);
  const laTourRieng = query.la_tour_rieng === undefined ? null : (bool(query.la_tour_rieng) ? 1 : 0);

  const data = await pool.request()
    .input("keyword", sql.NVarChar, keyword)
    .input("ma_danh_muc", sql.Int, maDanhMuc)
    .input("trang_thai", sql.NVarChar, trangThai)
    .input("co_may_bay", sql.Bit, coMayBay)
    .input("la_tour_rieng", sql.Bit, laTourRieng)
    .input("offset", sql.Int, offset)
    .input("limit", sql.Int, limit)
    .query(`
      SELECT
        t.ma_tour, t.ma_danh_muc, dm.ten_danh_muc, t.nguoi_tao,
        nd.ho_ten AS ten_nguoi_tao, t.ma_yeu_cau, t.ten_tour,
        t.mo_ta, t.so_ngay, t.so_dem, t.co_may_bay, t.hinh_dai_dien,
        t.la_tour_rieng, t.trang_thai, t.ngay_tao,
        COUNT(DISTINCT lt.ma_lich) AS so_lich_tour,
        COUNT(DISTINCT dt.ma_dat_tour) AS tong_booking,
        COUNT(DISTINCT tdd.ma_dia_diem) AS so_dia_diem
      FROM TOUR t
      JOIN DANHMUCTOUR dm ON dm.ma_danh_muc = t.ma_danh_muc
      LEFT JOIN NGUOIDUNG nd ON nd.ma_nguoi_dung = t.nguoi_tao
      LEFT JOIN LICHTOUR lt ON lt.ma_tour = t.ma_tour
      LEFT JOIN DATTOUR dt ON dt.ma_lich = lt.ma_lich
      LEFT JOIN TOUR_DIADIEM tdd ON tdd.ma_tour = t.ma_tour
      WHERE (@keyword IS NULL OR t.ten_tour LIKE @keyword OR t.mo_ta LIKE @keyword OR dm.ten_danh_muc LIKE @keyword)
        AND (@ma_danh_muc IS NULL OR t.ma_danh_muc = @ma_danh_muc)
        AND (@trang_thai IS NULL OR t.trang_thai = @trang_thai)
        AND (@co_may_bay IS NULL OR t.co_may_bay = @co_may_bay)
        AND (@la_tour_rieng IS NULL OR t.la_tour_rieng = @la_tour_rieng)
      GROUP BY t.ma_tour, t.ma_danh_muc, dm.ten_danh_muc, t.nguoi_tao, nd.ho_ten, t.ma_yeu_cau,
               t.ten_tour, t.mo_ta, t.so_ngay, t.so_dem, t.co_may_bay, t.hinh_dai_dien,
               t.la_tour_rieng, t.trang_thai, t.ngay_tao
      ORDER BY t.ma_tour DESC
      OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;
    `);

  const count = await pool.request()
    .input("keyword", sql.NVarChar, keyword)
    .input("ma_danh_muc", sql.Int, maDanhMuc)
    .input("trang_thai", sql.NVarChar, trangThai)
    .input("co_may_bay", sql.Bit, coMayBay)
    .input("la_tour_rieng", sql.Bit, laTourRieng)
    .query(`
      SELECT COUNT(*) AS total
      FROM TOUR t
      JOIN DANHMUCTOUR dm ON dm.ma_danh_muc = t.ma_danh_muc
      WHERE (@keyword IS NULL OR t.ten_tour LIKE @keyword OR t.mo_ta LIKE @keyword OR dm.ten_danh_muc LIKE @keyword)
        AND (@ma_danh_muc IS NULL OR t.ma_danh_muc = @ma_danh_muc)
        AND (@trang_thai IS NULL OR t.trang_thai = @trang_thai)
        AND (@co_may_bay IS NULL OR t.co_may_bay = @co_may_bay)
        AND (@la_tour_rieng IS NULL OR t.la_tour_rieng = @la_tour_rieng);
    `);

  return { items: data.recordset, pagination: { page, limit, total: count.recordset[0].total } };
}

async function getTourDetail(id) {
  const maTour = Number(id);
  if (!maTour) throw makeError("Mã tour không hợp lệ", 400, "INVALID_TOUR_ID");
  const pool = await connectDB();

  const tourResult = await pool.request()
    .input("ma_tour", sql.Int, maTour)
    .query(`
      SELECT t.*, dm.ten_danh_muc, nd.ho_ten AS ten_nguoi_tao
      FROM TOUR t
      JOIN DANHMUCTOUR dm ON dm.ma_danh_muc = t.ma_danh_muc
      LEFT JOIN NGUOIDUNG nd ON nd.ma_nguoi_dung = t.nguoi_tao
      WHERE t.ma_tour = @ma_tour;
    `);

  const tour = tourResult.recordset[0];
  if (!tour) throw makeError("Không tìm thấy tour", 404, "TOUR_NOT_FOUND");

  const destinations = await pool.request()
    .input("ma_tour", sql.Int, maTour)
    .query(`
      SELECT dd.ma_dia_diem, dd.ma_khu_vuc, kv.ten_khu_vuc, dd.ten_dia_diem, dd.tinh_thanh,
             dd.mo_ta, dd.hinh_anh, tdd.thu_tu_tham_quan, tdd.la_dia_diem_chinh
      FROM TOUR_DIADIEM tdd
      JOIN DIADIEM dd ON dd.ma_dia_diem = tdd.ma_dia_diem
      JOIN KHUVUC kv ON kv.ma_khu_vuc = dd.ma_khu_vuc
      WHERE tdd.ma_tour = @ma_tour
      ORDER BY tdd.thu_tu_tham_quan ASC, dd.ma_dia_diem ASC;
    `);

  const schedules = await pool.request()
    .input("ma_tour", sql.Int, maTour)
    .query(`
      SELECT ma_lich, ngay_khoi_hanh, ngay_ket_thuc, so_cho_toi_da, so_cho_con_lai,
             (so_cho_toi_da - so_cho_con_lai) AS so_cho_da_dat,
             gia_nguoi_lon, gia_tre_em, phu_thu_phong_don, trang_thai
      FROM LICHTOUR
      WHERE ma_tour = @ma_tour
      ORDER BY ngay_khoi_hanh ASC;
    `);

  return { ...tour, dia_diems: destinations.recordset, lich_tours: schedules.recordset };
}

async function ensureCategory(transaction, maDanhMuc) {
  const result = await new sql.Request(transaction)
    .input("ma_danh_muc", sql.Int, maDanhMuc)
    .query(`SELECT ma_danh_muc FROM DANHMUCTOUR WHERE ma_danh_muc=@ma_danh_muc;`);
  if (!result.recordset[0]) throw makeError("Danh mục tour không tồn tại", 404, "CATEGORY_NOT_FOUND");
}

async function ensureTourRequest(transaction, maYeuCau, currentTourId = null) {
  if (!maYeuCau) return;
  const result = await new sql.Request(transaction)
    .input("ma_yeu_cau", sql.Int, maYeuCau)
    .input("current_tour_id", sql.Int, currentTourId)
    .query(`
      SELECT
        yc.ma_yeu_cau,
        yc.trang_thai,
        linked.ma_tour AS ma_tour_da_tao
      FROM YEUCAUTOURDOAN yc
      OUTER APPLY (
        SELECT TOP 1 ma_tour
        FROM TOUR t
        WHERE t.ma_yeu_cau = yc.ma_yeu_cau
          AND (@current_tour_id IS NULL OR t.ma_tour <> @current_tour_id)
      ) linked
      WHERE yc.ma_yeu_cau=@ma_yeu_cau;
    `);
  if (!result.recordset[0]) throw makeError("Yêu cầu tour đoàn không tồn tại", 404, "TOUR_REQUEST_NOT_FOUND");

  const tourRequest = result.recordset[0];

  if (tourRequest.trang_thai === TOUR_REQUEST_STATUS.CANCELLED) {
    throw makeError("Yêu cầu tour đoàn đã hủy, không thể tạo tour", 400, "TOUR_REQUEST_CANCELLED");
  }

  if (tourRequest.ma_tour_da_tao || (!currentTourId && tourRequest.trang_thai === TOUR_REQUEST_STATUS.CREATED_TOUR)) {
    throw makeError("Yêu cầu tour đoàn này đã được tạo tour riêng", 400, "TOUR_REQUEST_ALREADY_HAS_TOUR");
  }
}

async function saveDestinations(transaction, maTour, diaDiems = [], requireAtLeastOne = false) {
  if (!Array.isArray(diaDiems)) throw makeError("Danh sách địa điểm phải là mảng", 400, "INVALID_DESTINATIONS");

  if (requireAtLeastOne && diaDiems.length === 0) {
    throw makeError("Vui long chon it nhat mot dia diem cho tour", 400, "DESTINATIONS_REQUIRED");
  }

  const seen = new Set();
  const primaryCount = diaDiems.filter((item) => bool(item.la_dia_diem_chinh, false)).length;
  if (primaryCount > 1) {
    throw makeError("Moi tour chi duoc co mot dia diem chinh", 400, "MULTIPLE_PRIMARY_DESTINATIONS");
  }
  for (let i = 0; i < diaDiems.length; i += 1) {
    const item = diaDiems[i];
    const maDiaDiem = Number(item.ma_dia_diem);
    const isPrimary = primaryCount === 0 ? i === 0 : bool(item.la_dia_diem_chinh, false);
    if (!maDiaDiem) throw makeError("Mã địa điểm không hợp lệ", 400, "INVALID_DESTINATION_ID");
    if (seen.has(maDiaDiem)) throw makeError("Danh sách địa điểm không được trùng", 400, "DUPLICATED_DESTINATION");
    seen.add(maDiaDiem);

    const check = await new sql.Request(transaction)
      .input("ma_dia_diem", sql.Int, maDiaDiem)
      .query(`SELECT ma_dia_diem FROM DIADIEM WHERE ma_dia_diem=@ma_dia_diem;`);
    if (!check.recordset[0]) throw makeError(`Địa điểm ${maDiaDiem} không tồn tại`, 404, "DESTINATION_NOT_FOUND");

    await new sql.Request(transaction)
      .input("ma_tour", sql.Int, maTour)
      .input("ma_dia_diem", sql.Int, maDiaDiem)
      .input("thu_tu_tham_quan", sql.Int, item.thu_tu_tham_quan || i + 1)
      .input("la_dia_diem_chinh", sql.Bit, isPrimary)
      .query(`
        INSERT INTO TOUR_DIADIEM (ma_tour, ma_dia_diem, thu_tu_tham_quan, la_dia_diem_chinh)
        VALUES (@ma_tour, @ma_dia_diem, @thu_tu_tham_quan, @la_dia_diem_chinh);
      `);
  }
}

function normalizeTour(body, old = null, userId = null) {
  const maDanhMuc = body.ma_danh_muc !== undefined ? Number(body.ma_danh_muc) : old?.ma_danh_muc;
  const maYeuCau = body.ma_yeu_cau !== undefined ? (body.ma_yeu_cau ? Number(body.ma_yeu_cau) : null) : old?.ma_yeu_cau || null;
  const tenTour = body.ten_tour ?? old?.ten_tour;
  const soNgay = body.so_ngay !== undefined ? Number(body.so_ngay) : Number(old?.so_ngay);
  const soDem = body.so_dem !== undefined ? Number(body.so_dem) : Number(old?.so_dem);
  const trangThai = body.trang_thai || old?.trang_thai || TOUR_STATUS.ACTIVE;

  if (!maDanhMuc) throw makeError("Vui lòng chọn danh mục tour", 400, "MISSING_CATEGORY_ID");
  if (!tenTour) throw makeError("Vui lòng nhập tên tour", 400, "MISSING_TOUR_NAME");
  if (soNgay <= 0) throw makeError("Số ngày phải lớn hơn 0", 400, "INVALID_SO_NGAY");
  if (soDem < 0) throw makeError("Số đêm không được âm", 400, "INVALID_SO_DEM");
  if (!validStatus(trangThai)) throw makeError("Trạng thái tour không hợp lệ", 400, "INVALID_TOUR_STATUS");

  return {
    maDanhMuc, maYeuCau, tenTour, soNgay, soDem, trangThai,
    nguoiTao: old?.nguoi_tao || userId,
    moTa: body.mo_ta !== undefined ? body.mo_ta : old?.mo_ta,
    lichTrinhChiTiet: body.lich_trinh_chi_tiet !== undefined ? body.lich_trinh_chi_tiet : old?.lich_trinh_chi_tiet,
    coMayBay: body.co_may_bay !== undefined ? bool(body.co_may_bay) : bool(old?.co_may_bay, false),
    khachSanMoTa: body.khach_san_mo_ta !== undefined ? body.khach_san_mo_ta : old?.khach_san_mo_ta,
    phuongTienMoTa: body.phuong_tien_mo_ta !== undefined ? body.phuong_tien_mo_ta : old?.phuong_tien_mo_ta,
    dichVuBaoGom: body.dich_vu_bao_gom !== undefined ? body.dich_vu_bao_gom : old?.dich_vu_bao_gom,
    dichVuKhongBaoGom: body.dich_vu_khong_bao_gom !== undefined ? body.dich_vu_khong_bao_gom : old?.dich_vu_khong_bao_gom,
    quyDinhTour: body.quy_dinh_tour !== undefined ? body.quy_dinh_tour : old?.quy_dinh_tour,
    hinhDaiDien: body.hinh_dai_dien !== undefined ? body.hinh_dai_dien : old?.hinh_dai_dien,
    laTourRieng: body.la_tour_rieng !== undefined ? bool(body.la_tour_rieng) : bool(old?.la_tour_rieng, !!maYeuCau),
  };
}

async function createTour(body, user) {
  const userId = currentUserId(user);
  if (!userId) throw makeError("Không xác định được tài khoản admin", 401, "NO_CURRENT_USER");

  const pool = await connectDB();
  const transaction = new sql.Transaction(pool);
  const data = normalizeTour(body, null, userId);

  try {
    await transaction.begin();
    await ensureCategory(transaction, data.maDanhMuc);
    await ensureTourRequest(transaction, data.maYeuCau);

    const inserted = await new sql.Request(transaction)
      .input("ma_danh_muc", sql.Int, data.maDanhMuc)
      .input("nguoi_tao", sql.Int, data.nguoiTao)
      .input("ma_yeu_cau", sql.Int, data.maYeuCau)
      .input("ten_tour", sql.NVarChar, data.tenTour)
      .input("mo_ta", sql.NVarChar, data.moTa || null)
      .input("lich_trinh_chi_tiet", sql.NVarChar, data.lichTrinhChiTiet || null)
      .input("so_ngay", sql.Int, data.soNgay)
      .input("so_dem", sql.Int, data.soDem)
      .input("co_may_bay", sql.Bit, data.coMayBay)
      .input("khach_san_mo_ta", sql.NVarChar, data.khachSanMoTa || null)
      .input("phuong_tien_mo_ta", sql.NVarChar, data.phuongTienMoTa || null)
      .input("dich_vu_bao_gom", sql.NVarChar, data.dichVuBaoGom || null)
      .input("dich_vu_khong_bao_gom", sql.NVarChar, data.dichVuKhongBaoGom || null)
      .input("quy_dinh_tour", sql.NVarChar, data.quyDinhTour || null)
      .input("hinh_dai_dien", sql.NVarChar, data.hinhDaiDien || null)
      .input("la_tour_rieng", sql.Bit, data.laTourRieng)
      .input("trang_thai", sql.NVarChar, data.trangThai)
      .query(`
        INSERT INTO TOUR (ma_danh_muc, nguoi_tao, ma_yeu_cau, ten_tour, mo_ta, lich_trinh_chi_tiet, so_ngay, so_dem,
          co_may_bay, khach_san_mo_ta, phuong_tien_mo_ta, dich_vu_bao_gom, dich_vu_khong_bao_gom,
          quy_dinh_tour, hinh_dai_dien, la_tour_rieng, trang_thai)
        OUTPUT inserted.ma_tour
        VALUES (@ma_danh_muc, @nguoi_tao, @ma_yeu_cau, @ten_tour, @mo_ta, @lich_trinh_chi_tiet, @so_ngay, @so_dem,
          @co_may_bay, @khach_san_mo_ta, @phuong_tien_mo_ta, @dich_vu_bao_gom, @dich_vu_khong_bao_gom,
          @quy_dinh_tour, @hinh_dai_dien, @la_tour_rieng, @trang_thai);
      `);

    const maTour = inserted.recordset[0].ma_tour;
    await saveDestinations(transaction, maTour, body.dia_diems || [], true);

    if (data.maYeuCau) {
      await new sql.Request(transaction)
        .input("ma_yeu_cau", sql.Int, data.maYeuCau)
        .input("trang_thai", sql.NVarChar, TOUR_REQUEST_STATUS.CREATED_TOUR)
        .query(`UPDATE YEUCAUTOURDOAN SET trang_thai=@trang_thai WHERE ma_yeu_cau=@ma_yeu_cau;`);
    }

    await transaction.commit();
    return await getTourDetail(maTour);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

async function updateTour(id, body) {
  const maTour = Number(id);
  if (!maTour) throw makeError("Mã tour không hợp lệ", 400, "INVALID_TOUR_ID");

  const pool = await connectDB();
  const oldResult = await pool.request().input("ma_tour", sql.Int, maTour).query(`SELECT * FROM TOUR WHERE ma_tour=@ma_tour;`);
  const old = oldResult.recordset[0];
  if (!old) throw makeError("Không tìm thấy tour", 404, "TOUR_NOT_FOUND");

  const data = normalizeTour(body, old);
  const transaction = new sql.Transaction(pool);

  try {
    await transaction.begin();
    await ensureCategory(transaction, data.maDanhMuc);
    await ensureTourRequest(transaction, data.maYeuCau, maTour);

    await new sql.Request(transaction)
      .input("ma_tour", sql.Int, maTour)
      .input("ma_danh_muc", sql.Int, data.maDanhMuc)
      .input("ma_yeu_cau", sql.Int, data.maYeuCau)
      .input("ten_tour", sql.NVarChar, data.tenTour)
      .input("mo_ta", sql.NVarChar, data.moTa || null)
      .input("lich_trinh_chi_tiet", sql.NVarChar, data.lichTrinhChiTiet || null)
      .input("so_ngay", sql.Int, data.soNgay)
      .input("so_dem", sql.Int, data.soDem)
      .input("co_may_bay", sql.Bit, data.coMayBay)
      .input("khach_san_mo_ta", sql.NVarChar, data.khachSanMoTa || null)
      .input("phuong_tien_mo_ta", sql.NVarChar, data.phuongTienMoTa || null)
      .input("dich_vu_bao_gom", sql.NVarChar, data.dichVuBaoGom || null)
      .input("dich_vu_khong_bao_gom", sql.NVarChar, data.dichVuKhongBaoGom || null)
      .input("quy_dinh_tour", sql.NVarChar, data.quyDinhTour || null)
      .input("hinh_dai_dien", sql.NVarChar, data.hinhDaiDien || null)
      .input("la_tour_rieng", sql.Bit, data.laTourRieng)
      .input("trang_thai", sql.NVarChar, data.trangThai)
      .query(`
        UPDATE TOUR
        SET ma_danh_muc=@ma_danh_muc, ma_yeu_cau=@ma_yeu_cau, ten_tour=@ten_tour, mo_ta=@mo_ta,
            lich_trinh_chi_tiet=@lich_trinh_chi_tiet, so_ngay=@so_ngay, so_dem=@so_dem, co_may_bay=@co_may_bay,
            khach_san_mo_ta=@khach_san_mo_ta, phuong_tien_mo_ta=@phuong_tien_mo_ta,
            dich_vu_bao_gom=@dich_vu_bao_gom, dich_vu_khong_bao_gom=@dich_vu_khong_bao_gom,
            quy_dinh_tour=@quy_dinh_tour, hinh_dai_dien=@hinh_dai_dien, la_tour_rieng=@la_tour_rieng,
            trang_thai=@trang_thai
        WHERE ma_tour=@ma_tour;
      `);

    if (Array.isArray(body.dia_diems)) {
      await new sql.Request(transaction).input("ma_tour", sql.Int, maTour).query(`DELETE FROM TOUR_DIADIEM WHERE ma_tour=@ma_tour;`);
      await saveDestinations(transaction, maTour, body.dia_diems, true);
    }

    await transaction.commit();
    return await getTourDetail(maTour);
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

async function updateTourStatus(id, body) {
  const maTour = Number(id);
  const trangThai = body.trang_thai;
  if (!maTour) throw makeError("Mã tour không hợp lệ", 400, "INVALID_TOUR_ID");
  if (!validStatus(trangThai)) throw makeError("Trạng thái tour không hợp lệ", 400, "INVALID_TOUR_STATUS");
  const pool = await connectDB();
  const result = await pool.request()
    .input("ma_tour", sql.Int, maTour)
    .input("trang_thai", sql.NVarChar, trangThai)
    .query(`UPDATE TOUR SET trang_thai=@trang_thai WHERE ma_tour=@ma_tour;`);
  if (result.rowsAffected[0] === 0) throw makeError("Không tìm thấy tour", 404, "TOUR_NOT_FOUND");
  return await getTourDetail(maTour);
}

async function removeUploadedTourImage(imagePath) {
  const normalizedPath = String(imagePath || "").replace(/\\/g, "/");
  if (!normalizedPath.startsWith("/uploads/tours/")) return;

  const filename = path.basename(normalizedPath);
  const uploadDir = path.resolve(__dirname, "../../../uploads/tours");
  const filePath = path.resolve(uploadDir, filename);

  if (path.dirname(filePath) !== uploadDir) return;

  try {
    await fs.promises.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.warn(`Không thể xóa ảnh tour ${filename}:`, error.message);
    }
  }
}

async function deleteTour(id) {
  const maTour = Number(id);
  if (!maTour) throw makeError("Mã tour không hợp lệ", 400, "INVALID_TOUR_ID");

  const pool = await connectDB();
  const transaction = new sql.Transaction(pool);
  let deletedTour;

  try {
    await transaction.begin();

    const tourResult = await new sql.Request(transaction)
      .input("ma_tour", sql.Int, maTour)
      .query(`
        SELECT
          t.ma_tour,
          t.ten_tour,
          t.hinh_dai_dien,
          t.ma_yeu_cau,
          (
            SELECT COUNT(*)
            FROM LICHTOUR lt
            WHERE lt.ma_tour = t.ma_tour
          ) AS tong_lich,
          (
            SELECT COUNT(*)
            FROM DATTOUR dt
            INNER JOIN LICHTOUR lt ON lt.ma_lich = dt.ma_lich
            WHERE lt.ma_tour = t.ma_tour
          ) AS tong_booking
        FROM TOUR t WITH (UPDLOCK, HOLDLOCK)
        WHERE t.ma_tour = @ma_tour;
      `);

    deletedTour = tourResult.recordset[0];

    if (!deletedTour) {
      throw makeError("Không tìm thấy tour", 404, "TOUR_NOT_FOUND");
    }

    if (Number(deletedTour.tong_lich) > 0 || Number(deletedTour.tong_booking) > 0) {
      throw makeError(
        "Tour đã có lịch hoặc booking nên không thể xóa. Vui lòng chuyển tour sang trạng thái Tạm ngưng hoặc Ngừng bán.",
        409,
        "TOUR_HAS_RELATED_DATA"
      );
    }

    await new sql.Request(transaction)
      .input("ma_tour", sql.Int, maTour)
      .query(`DELETE FROM LICHTOUR WHERE ma_tour = @ma_tour;`);

    await new sql.Request(transaction)
      .input("ma_tour", sql.Int, maTour)
      .query(`DELETE FROM TOUR_DIADIEM WHERE ma_tour = @ma_tour;`);

    await new sql.Request(transaction)
      .input("ma_tour", sql.Int, maTour)
      .query(`DELETE FROM TOUR WHERE ma_tour = @ma_tour;`);

    if (deletedTour.ma_yeu_cau) {
      await new sql.Request(transaction)
        .input("ma_yeu_cau", sql.Int, deletedTour.ma_yeu_cau)
        .input("trang_thai_dang_xu_ly", sql.NVarChar, TOUR_REQUEST_STATUS.PROCESSING)
        .input("trang_thai_da_tao_tour", sql.NVarChar, TOUR_REQUEST_STATUS.CREATED_TOUR)
        .query(`
          UPDATE YEUCAUTOURDOAN
          SET trang_thai = @trang_thai_dang_xu_ly
          WHERE ma_yeu_cau = @ma_yeu_cau
            AND trang_thai = @trang_thai_da_tao_tour;
        `);
    }

    await transaction.commit();
  } catch (error) {
    try {
      await transaction.rollback();
    } catch (rollbackError) {
      console.error("Rollback delete tour error:", rollbackError.message);
    }
    throw error;
  }

  await removeUploadedTourImage(deletedTour.hinh_dai_dien);

  return {
    ma_tour: deletedTour.ma_tour,
    ten_tour: deletedTour.ten_tour,
  };
}

module.exports = { getTours, getTourDetail, createTour, updateTour, updateTourStatus, deleteTour };

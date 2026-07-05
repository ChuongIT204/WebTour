const { sql, connectDB } = require("../../config/db");
const { TOUR_REQUEST_STATUS, TOUR_STATUS } = require("../../utils/domainConstants");

const REQUEST_STATUSES = Object.values(TOUR_REQUEST_STATUS);
const TOUR_STATUSES = Object.values(TOUR_STATUS);

function isAdmin(user) {
  const role = user?.quyen || user?.role || user?.ten_quyen;
  return role === "Admin" || role === "Quản trị viên";
}

function getAdminId(user) {
  return user?.ma_nguoi_dung || user?.id || user?.userId || null;
}

function bool(value, defaultValue = false) {
  if (value === undefined || value === null) return defaultValue;
  if ([true, 1, "1", "true"].includes(value)) return true;
  if ([false, 0, "0", "false"].includes(value)) return false;
  return defaultValue;
}

async function getAllTourRequests(query) {
  const pool = await connectDB();

  const page = Number(query.page) > 0 ? Number(query.page) : 1;
  const limit = Number(query.limit) > 0 ? Number(query.limit) : 10;
  const offset = (page - 1) * limit;

  const keyword = query.keyword || null;
  const status = query.status || null;

  const request = pool.request();

  request.input("offset", sql.Int, offset);
  request.input("limit", sql.Int, limit);
  request.input("keyword", sql.NVarChar(255), keyword ? `%${keyword}%` : null);
  request.input("status", sql.NVarChar(100), status);

  const result = await request.query(`
    SELECT
      yc.ma_yeu_cau,
      yc.ma_nguoi_dung,
      nd.ho_ten AS ten_tai_khoan,
      nd.email AS email_tai_khoan,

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
      t.trang_thai AS trang_thai_tour,

      COUNT(*) OVER() AS total_rows
    FROM YEUCAUTOURDOAN yc
    LEFT JOIN NGUOIDUNG nd ON nd.ma_nguoi_dung = yc.ma_nguoi_dung
    LEFT JOIN TOUR t ON t.ma_yeu_cau = yc.ma_yeu_cau
    WHERE
      (@status IS NULL OR yc.trang_thai = @status)
      AND (
        @keyword IS NULL
        OR yc.ten_khach_hang LIKE @keyword
        OR yc.so_dien_thoai LIKE @keyword
        OR yc.email LIKE @keyword
        OR yc.dia_diem_mong_muon LIKE @keyword
        OR nd.ho_ten LIKE @keyword
        OR nd.email LIKE @keyword
        OR t.ten_tour LIKE @keyword
      )
    ORDER BY yc.ngay_gui DESC, yc.ma_yeu_cau DESC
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

async function getTourRequestDetail(maYeuCau) {
  const pool = await connectDB();

  const result = await pool.request()
    .input("ma_yeu_cau", sql.Int, maYeuCau)
    .query(`
      SELECT
        yc.ma_yeu_cau,
        yc.ma_nguoi_dung,
        nd.ho_ten AS ten_tai_khoan,
        nd.email AS email_tai_khoan,
        nd.so_dien_thoai AS sdt_tai_khoan,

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
        t.la_tour_rieng,
        t.trang_thai AS trang_thai_tour,
        t.ngay_tao AS ngay_tao_tour
      FROM YEUCAUTOURDOAN yc
      LEFT JOIN NGUOIDUNG nd ON nd.ma_nguoi_dung = yc.ma_nguoi_dung
      LEFT JOIN TOUR t ON t.ma_yeu_cau = yc.ma_yeu_cau
      WHERE yc.ma_yeu_cau = @ma_yeu_cau;
    `);

  const data = result.recordset[0];

  if (!data) {
    const error = new Error("Không tìm thấy yêu cầu tour đoàn");
    error.statusCode = 404;
    throw error;
  }

  return data;
}

async function updateTourRequestStatus(maYeuCau, status) {
  if (!REQUEST_STATUSES.includes(status)) {
    const error = new Error("Trạng thái yêu cầu không hợp lệ");
    error.statusCode = 400;
    throw error;
  }

  const pool = await connectDB();

  const oldRequest = await getTourRequestDetail(maYeuCau);

  if (oldRequest.trang_thai === TOUR_REQUEST_STATUS.CREATED_TOUR && status !== TOUR_REQUEST_STATUS.CREATED_TOUR) {
    const error = new Error("Yêu cầu đã tạo tour, không nên chuyển ngược trạng thái");
    error.statusCode = 400;
    throw error;
  }

  if (status === TOUR_REQUEST_STATUS.CREATED_TOUR && !oldRequest.ma_tour) {
    const error = new Error("Chưa có tour riêng liên kết, không thể chuyển sang trạng thái Đã tạo tour");
    error.statusCode = 400;
    throw error;
  }

  await pool.request()
    .input("ma_yeu_cau", sql.Int, maYeuCau)
    .input("trang_thai", sql.NVarChar(100), status)
    .query(`
      UPDATE YEUCAUTOURDOAN
      SET trang_thai = @trang_thai
      WHERE ma_yeu_cau = @ma_yeu_cau;
    `);

  return await getTourRequestDetail(maYeuCau);
}

function validateCreatePrivateTourPayload(payload) {
  const requiredFields = [
    "ma_danh_muc",
    "ten_tour",
    "mo_ta",
    "lich_trinh_chi_tiet",
    "so_ngay",
    "so_dem",
  ];

  for (const field of requiredFields) {
    if (
      payload[field] === undefined ||
      payload[field] === null ||
      payload[field] === ""
    ) {
      const error = new Error(`Thiếu thông tin bắt buộc: ${field}`);
      error.statusCode = 400;
      throw error;
    }
  }

  if (payload.trang_thai && !TOUR_STATUSES.includes(payload.trang_thai)) {
    const error = new Error("Tráº¡ng thÃ¡i tour khÃ´ng há»£p lá»‡");
    error.statusCode = 400;
    throw error;
  }
}

function validatePrivateTourDestinations(diaDiems) {
  if (!Array.isArray(diaDiems) || diaDiems.length === 0) {
    const error = new Error("Vui lòng chọn ít nhất một địa điểm tham quan");
    error.statusCode = 400;
    throw error;
  }

  const primaryCount = diaDiems.filter((item) => bool(item.la_dia_diem_chinh)).length;
  if (primaryCount !== 1) {
    const error = new Error("Vui lòng chọn đúng một địa điểm chính");
    error.statusCode = 400;
    throw error;
  }
}

async function savePrivateTourDestinations(transaction, maTour, diaDiems = []) {
  const seen = new Set();

  for (let index = 0; index < diaDiems.length; index += 1) {
    const item = diaDiems[index];
    const maDiaDiem = Number(item.ma_dia_diem);

    if (!maDiaDiem) {
      const error = new Error("Mã địa điểm không hợp lệ");
      error.statusCode = 400;
      throw error;
    }

    if (seen.has(maDiaDiem)) {
      const error = new Error("Danh sách địa điểm không được trùng");
      error.statusCode = 400;
      throw error;
    }

    seen.add(maDiaDiem);

    const check = await new sql.Request(transaction)
      .input("ma_dia_diem", sql.Int, maDiaDiem)
      .query(`SELECT ma_dia_diem FROM DIADIEM WHERE ma_dia_diem = @ma_dia_diem;`);

    if (!check.recordset[0]) {
      const error = new Error(`Địa điểm ${maDiaDiem} không tồn tại`);
      error.statusCode = 404;
      throw error;
    }

    await new sql.Request(transaction)
      .input("ma_tour", sql.Int, maTour)
      .input("ma_dia_diem", sql.Int, maDiaDiem)
      .input("thu_tu_tham_quan", sql.Int, Number(item.thu_tu_tham_quan) || index + 1)
      .input("la_dia_diem_chinh", sql.Bit, bool(item.la_dia_diem_chinh))
      .query(`
        INSERT INTO TOUR_DIADIEM (ma_tour, ma_dia_diem, thu_tu_tham_quan, la_dia_diem_chinh)
        VALUES (@ma_tour, @ma_dia_diem, @thu_tu_tham_quan, @la_dia_diem_chinh);
      `);
  }
}

async function createPrivateTourFromRequest(maYeuCau, payload, currentUser) {
  if (!isAdmin(currentUser)) {
    const error = new Error("Bạn không có quyền thực hiện chức năng này");
    error.statusCode = 403;
    throw error;
  }

  validateCreatePrivateTourPayload(payload);
  validatePrivateTourDestinations(payload.dia_diems);

  const adminId = getAdminId(currentUser);

  if (!adminId) {
    const error = new Error("Không xác định được tài khoản admin");
    error.statusCode = 401;
    throw error;
  }

  const pool = await connectDB();
  const transaction = new sql.Transaction(pool);

  await transaction.begin();

  try {
    const requestResult = await new sql.Request(transaction)
      .input("ma_yeu_cau", sql.Int, maYeuCau)
      .query(`
        SELECT *
        FROM YEUCAUTOURDOAN WITH (UPDLOCK, ROWLOCK)
        WHERE ma_yeu_cau = @ma_yeu_cau;
      `);

    const tourRequest = requestResult.recordset[0];

    if (!tourRequest) {
      const error = new Error("Không tìm thấy yêu cầu tour đoàn");
      error.statusCode = 404;
      throw error;
    }

    if (Number(tourRequest.so_luong_khach) < 20) {
      const error = new Error("Yêu cầu tour đoàn phải có từ 20 khách trở lên");
      error.statusCode = 400;
      throw error;
    }

    if (tourRequest.trang_thai === TOUR_REQUEST_STATUS.CANCELLED) {
      const error = new Error("Yêu cầu đã hủy, không thể tạo tour riêng");
      error.statusCode = 400;
      throw error;
    }

    const existedTourResult = await new sql.Request(transaction)
      .input("ma_yeu_cau", sql.Int, maYeuCau)
      .query(`
        SELECT ma_tour, ten_tour
        FROM TOUR
        WHERE ma_yeu_cau = @ma_yeu_cau;
      `);

    if (existedTourResult.recordset.length > 0) {
      const error = new Error("Yêu cầu này đã được tạo tour riêng");
      error.statusCode = 400;
      throw error;
    }

    const insertTourResult = await new sql.Request(transaction)
      .input("ma_danh_muc", sql.Int, Number(payload.ma_danh_muc))
      .input("nguoi_tao", sql.Int, adminId)
      .input("ma_yeu_cau", sql.Int, maYeuCau)
      .input("ten_tour", sql.NVarChar(255), payload.ten_tour)
      .input("mo_ta", sql.NVarChar(sql.MAX), payload.mo_ta)
      .input("lich_trinh_chi_tiet", sql.NVarChar(sql.MAX), payload.lich_trinh_chi_tiet)
      .input("so_ngay", sql.Int, Number(payload.so_ngay))
      .input("so_dem", sql.Int, Number(payload.so_dem))
      .input("co_may_bay", sql.Bit, payload.co_may_bay ? 1 : 0)
      .input("khach_san_mo_ta", sql.NVarChar(sql.MAX), payload.khach_san_mo_ta || null)
      .input("phuong_tien_mo_ta", sql.NVarChar(sql.MAX), payload.phuong_tien_mo_ta || null)
      .input("dich_vu_bao_gom", sql.NVarChar(sql.MAX), payload.dich_vu_bao_gom || null)
      .input("dich_vu_khong_bao_gom", sql.NVarChar(sql.MAX), payload.dich_vu_khong_bao_gom || null)
      .input("quy_dinh_tour", sql.NVarChar(sql.MAX), payload.quy_dinh_tour || null)
      .input("hinh_dai_dien", sql.NVarChar(500), payload.hinh_dai_dien || null)
      .input("trang_thai", sql.NVarChar(100), payload.trang_thai || TOUR_STATUS.ACTIVE)
      .query(`
        INSERT INTO TOUR (
          ma_danh_muc,
          nguoi_tao,
          ma_yeu_cau,
          ten_tour,
          mo_ta,
          lich_trinh_chi_tiet,
          so_ngay,
          so_dem,
          co_may_bay,
          khach_san_mo_ta,
          phuong_tien_mo_ta,
          dich_vu_bao_gom,
          dich_vu_khong_bao_gom,
          quy_dinh_tour,
          hinh_dai_dien,
          la_tour_rieng,
          trang_thai,
          ngay_tao
        )
        OUTPUT INSERTED.*
        VALUES (
          @ma_danh_muc,
          @nguoi_tao,
          @ma_yeu_cau,
          @ten_tour,
          @mo_ta,
          @lich_trinh_chi_tiet,
          @so_ngay,
          @so_dem,
          @co_may_bay,
          @khach_san_mo_ta,
          @phuong_tien_mo_ta,
          @dich_vu_bao_gom,
          @dich_vu_khong_bao_gom,
          @quy_dinh_tour,
          @hinh_dai_dien,
          1,
          @trang_thai,
          GETDATE()
        );
      `);

    const createdTour = insertTourResult.recordset[0];

    await savePrivateTourDestinations(transaction, createdTour.ma_tour, payload.dia_diems);

    await new sql.Request(transaction)
      .input("ma_yeu_cau", sql.Int, maYeuCau)
      .input("trang_thai", sql.NVarChar(100), TOUR_REQUEST_STATUS.CREATED_TOUR)
      .query(`
        UPDATE YEUCAUTOURDOAN
        SET trang_thai = @trang_thai
        WHERE ma_yeu_cau = @ma_yeu_cau;
      `);

    await transaction.commit();

    return {
      tourRequest: await getTourRequestDetail(maYeuCau),
      createdTour,
    };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

module.exports = {
  getAllTourRequests,
  getTourRequestDetail,
  updateTourRequestStatus,
  createPrivateTourFromRequest,
};

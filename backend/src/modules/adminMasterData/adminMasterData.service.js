const { sql, connectDB } = require("../../config/db");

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

async function getCategories(query = {}) {
  const pool = await connectDB();
  const { page, limit, offset } = paging(query);
  const keyword = query.keyword ? `%${query.keyword}%` : null;

  const data = await pool.request()
    .input("keyword", sql.NVarChar, keyword)
    .input("offset", sql.Int, offset)
    .input("limit", sql.Int, limit)
    .query(`
      SELECT ma_danh_muc, ten_danh_muc, mo_ta
      FROM DANHMUCTOUR
      WHERE @keyword IS NULL OR ten_danh_muc LIKE @keyword OR mo_ta LIKE @keyword
      ORDER BY ma_danh_muc DESC
      OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;
    `);

  const count = await pool.request()
    .input("keyword", sql.NVarChar, keyword)
    .query(`
      SELECT COUNT(*) AS total
      FROM DANHMUCTOUR
      WHERE @keyword IS NULL OR ten_danh_muc LIKE @keyword OR mo_ta LIKE @keyword;
    `);

  return { items: data.recordset, pagination: { page, limit, total: count.recordset[0].total } };
}

async function createCategory(body) {
  if (!body.ten_danh_muc) throw makeError("Vui lòng nhập tên danh mục tour", 400, "MISSING_CATEGORY_NAME");
  const pool = await connectDB();
  const result = await pool.request()
    .input("ten_danh_muc", sql.NVarChar, body.ten_danh_muc)
    .input("mo_ta", sql.NVarChar, body.mo_ta || null)
    .query(`
      INSERT INTO DANHMUCTOUR (ten_danh_muc, mo_ta)
      OUTPUT inserted.ma_danh_muc, inserted.ten_danh_muc, inserted.mo_ta
      VALUES (@ten_danh_muc, @mo_ta);
    `);
  return result.recordset[0];
}

async function updateCategory(id, body) {
  const maDanhMuc = Number(id);
  if (!maDanhMuc) throw makeError("Mã danh mục tour không hợp lệ", 400, "INVALID_CATEGORY_ID");
  const pool = await connectDB();
  const old = await pool.request().input("ma_danh_muc", sql.Int, maDanhMuc).query(`SELECT * FROM DANHMUCTOUR WHERE ma_danh_muc=@ma_danh_muc;`);
  if (!old.recordset[0]) throw makeError("Không tìm thấy danh mục tour", 404, "CATEGORY_NOT_FOUND");
  const result = await pool.request()
    .input("ma_danh_muc", sql.Int, maDanhMuc)
    .input("ten_danh_muc", sql.NVarChar, body.ten_danh_muc ?? old.recordset[0].ten_danh_muc)
    .input("mo_ta", sql.NVarChar, body.mo_ta !== undefined ? body.mo_ta : old.recordset[0].mo_ta)
    .query(`
      UPDATE DANHMUCTOUR
      SET ten_danh_muc=@ten_danh_muc, mo_ta=@mo_ta
      OUTPUT inserted.ma_danh_muc, inserted.ten_danh_muc, inserted.mo_ta
      WHERE ma_danh_muc=@ma_danh_muc;
    `);
  return result.recordset[0];
}

async function deleteCategory(id) {
  const maDanhMuc = Number(id);
  if (!maDanhMuc) throw makeError("Mã danh mục tour không hợp lệ", 400, "INVALID_CATEGORY_ID");

  const pool = await connectDB();
  const used = await pool.request()
    .input("ma_danh_muc", sql.Int, maDanhMuc)
    .query(`SELECT COUNT(*) AS total FROM TOUR WHERE ma_danh_muc = @ma_danh_muc;`);

  if (Number(used.recordset[0].total) > 0) {
    throw makeError("Danh mục đã có tour nên không thể xóa", 409, "CATEGORY_IN_USE");
  }

  const result = await pool.request()
    .input("ma_danh_muc", sql.Int, maDanhMuc)
    .query(`
      DELETE FROM DANHMUCTOUR
      OUTPUT deleted.ma_danh_muc, deleted.ten_danh_muc
      WHERE ma_danh_muc = @ma_danh_muc;
    `);

  if (!result.recordset[0]) throw makeError("Không tìm thấy danh mục tour", 404, "CATEGORY_NOT_FOUND");
  return result.recordset[0];
}

async function getRegions(query = {}) {
  const pool = await connectDB();
  const { page, limit, offset } = paging(query);
  const keyword = query.keyword ? `%${query.keyword}%` : null;

  const data = await pool.request()
    .input("keyword", sql.NVarChar, keyword)
    .input("offset", sql.Int, offset)
    .input("limit", sql.Int, limit)
    .query(`
      SELECT ma_khu_vuc, ten_khu_vuc, mo_ta
      FROM KHUVUC
      WHERE @keyword IS NULL OR ten_khu_vuc LIKE @keyword OR mo_ta LIKE @keyword
      ORDER BY ma_khu_vuc DESC
      OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;
    `);

  const count = await pool.request()
    .input("keyword", sql.NVarChar, keyword)
    .query(`
      SELECT COUNT(*) AS total
      FROM KHUVUC
      WHERE @keyword IS NULL OR ten_khu_vuc LIKE @keyword OR mo_ta LIKE @keyword;
    `);

  return { items: data.recordset, pagination: { page, limit, total: count.recordset[0].total } };
}

async function createRegion(body) {
  if (!body.ten_khu_vuc) throw makeError("Vui lòng nhập tên khu vực", 400, "MISSING_REGION_NAME");
  const pool = await connectDB();
  const result = await pool.request()
    .input("ten_khu_vuc", sql.NVarChar, body.ten_khu_vuc)
    .input("mo_ta", sql.NVarChar, body.mo_ta || null)
    .query(`
      INSERT INTO KHUVUC (ten_khu_vuc, mo_ta)
      OUTPUT inserted.ma_khu_vuc, inserted.ten_khu_vuc, inserted.mo_ta
      VALUES (@ten_khu_vuc, @mo_ta);
    `);
  return result.recordset[0];
}

async function updateRegion(id, body) {
  const maKhuVuc = Number(id);
  if (!maKhuVuc) throw makeError("Mã khu vực không hợp lệ", 400, "INVALID_REGION_ID");
  const pool = await connectDB();
  const old = await pool.request().input("ma_khu_vuc", sql.Int, maKhuVuc).query(`SELECT * FROM KHUVUC WHERE ma_khu_vuc=@ma_khu_vuc;`);
  if (!old.recordset[0]) throw makeError("Không tìm thấy khu vực", 404, "REGION_NOT_FOUND");
  const result = await pool.request()
    .input("ma_khu_vuc", sql.Int, maKhuVuc)
    .input("ten_khu_vuc", sql.NVarChar, body.ten_khu_vuc ?? old.recordset[0].ten_khu_vuc)
    .input("mo_ta", sql.NVarChar, body.mo_ta !== undefined ? body.mo_ta : old.recordset[0].mo_ta)
    .query(`
      UPDATE KHUVUC
      SET ten_khu_vuc=@ten_khu_vuc, mo_ta=@mo_ta
      OUTPUT inserted.ma_khu_vuc, inserted.ten_khu_vuc, inserted.mo_ta
      WHERE ma_khu_vuc=@ma_khu_vuc;
    `);
  return result.recordset[0];
}

async function deleteRegion(id) {
  const maKhuVuc = Number(id);
  if (!maKhuVuc) throw makeError("Mã khu vực không hợp lệ", 400, "INVALID_REGION_ID");

  const pool = await connectDB();
  const used = await pool.request()
    .input("ma_khu_vuc", sql.Int, maKhuVuc)
    .query(`SELECT COUNT(*) AS total FROM DIADIEM WHERE ma_khu_vuc = @ma_khu_vuc;`);

  if (Number(used.recordset[0].total) > 0) {
    throw makeError("Khu vực đã có địa điểm nên không thể xóa", 409, "REGION_IN_USE");
  }

  const result = await pool.request()
    .input("ma_khu_vuc", sql.Int, maKhuVuc)
    .query(`
      DELETE FROM KHUVUC
      OUTPUT deleted.ma_khu_vuc, deleted.ten_khu_vuc
      WHERE ma_khu_vuc = @ma_khu_vuc;
    `);

  if (!result.recordset[0]) throw makeError("Không tìm thấy khu vực", 404, "REGION_NOT_FOUND");
  return result.recordset[0];
}

async function getDestinations(query = {}) {
  const pool = await connectDB();
  const { page, limit, offset } = paging(query);
  const keyword = query.keyword ? `%${query.keyword}%` : null;
  const maKhuVuc = query.ma_khu_vuc ? Number(query.ma_khu_vuc) : null;

  const data = await pool.request()
    .input("keyword", sql.NVarChar, keyword)
    .input("ma_khu_vuc", sql.Int, maKhuVuc)
    .input("offset", sql.Int, offset)
    .input("limit", sql.Int, limit)
    .query(`
      SELECT dd.ma_dia_diem, dd.ma_khu_vuc, kv.ten_khu_vuc, dd.ten_dia_diem, dd.tinh_thanh, dd.mo_ta, dd.hinh_anh
      FROM DIADIEM dd
      JOIN KHUVUC kv ON kv.ma_khu_vuc=dd.ma_khu_vuc
      WHERE (@keyword IS NULL OR dd.ten_dia_diem LIKE @keyword OR dd.tinh_thanh LIKE @keyword OR kv.ten_khu_vuc LIKE @keyword)
        AND (@ma_khu_vuc IS NULL OR dd.ma_khu_vuc=@ma_khu_vuc)
      ORDER BY dd.ma_dia_diem DESC
      OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY;
    `);

  const count = await pool.request()
    .input("keyword", sql.NVarChar, keyword)
    .input("ma_khu_vuc", sql.Int, maKhuVuc)
    .query(`
      SELECT COUNT(*) AS total
      FROM DIADIEM dd
      JOIN KHUVUC kv ON kv.ma_khu_vuc=dd.ma_khu_vuc
      WHERE (@keyword IS NULL OR dd.ten_dia_diem LIKE @keyword OR dd.tinh_thanh LIKE @keyword OR kv.ten_khu_vuc LIKE @keyword)
        AND (@ma_khu_vuc IS NULL OR dd.ma_khu_vuc=@ma_khu_vuc);
    `);

  return { items: data.recordset, pagination: { page, limit, total: count.recordset[0].total } };
}

async function createDestination(body) {
  if (!body.ma_khu_vuc) throw makeError("Vui lòng chọn khu vực", 400, "MISSING_REGION_ID");
  if (!body.ten_dia_diem) throw makeError("Vui lòng nhập tên địa điểm", 400, "MISSING_DESTINATION_NAME");
  const pool = await connectDB();
  const result = await pool.request()
    .input("ma_khu_vuc", sql.Int, Number(body.ma_khu_vuc))
    .input("ten_dia_diem", sql.NVarChar, body.ten_dia_diem)
    .input("tinh_thanh", sql.NVarChar, body.tinh_thanh || null)
    .input("mo_ta", sql.NVarChar, body.mo_ta || null)
    .input("hinh_anh", sql.NVarChar, body.hinh_anh || null)
    .query(`
      INSERT INTO DIADIEM (ma_khu_vuc, ten_dia_diem, tinh_thanh, mo_ta, hinh_anh)
      OUTPUT inserted.ma_dia_diem, inserted.ma_khu_vuc, inserted.ten_dia_diem, inserted.tinh_thanh, inserted.mo_ta, inserted.hinh_anh
      VALUES (@ma_khu_vuc, @ten_dia_diem, @tinh_thanh, @mo_ta, @hinh_anh);
    `);
  return result.recordset[0];
}

async function updateDestination(id, body) {
  const maDiaDiem = Number(id);
  if (!maDiaDiem) throw makeError("Mã địa điểm không hợp lệ", 400, "INVALID_DESTINATION_ID");
  const pool = await connectDB();
  const old = await pool.request().input("ma_dia_diem", sql.Int, maDiaDiem).query(`SELECT * FROM DIADIEM WHERE ma_dia_diem=@ma_dia_diem;`);
  if (!old.recordset[0]) throw makeError("Không tìm thấy địa điểm", 404, "DESTINATION_NOT_FOUND");
  const o = old.recordset[0];
  const result = await pool.request()
    .input("ma_dia_diem", sql.Int, maDiaDiem)
    .input("ma_khu_vuc", sql.Int, body.ma_khu_vuc !== undefined ? Number(body.ma_khu_vuc) : o.ma_khu_vuc)
    .input("ten_dia_diem", sql.NVarChar, body.ten_dia_diem ?? o.ten_dia_diem)
    .input("tinh_thanh", sql.NVarChar, body.tinh_thanh !== undefined ? body.tinh_thanh : o.tinh_thanh)
    .input("mo_ta", sql.NVarChar, body.mo_ta !== undefined ? body.mo_ta : o.mo_ta)
    .input("hinh_anh", sql.NVarChar, body.hinh_anh !== undefined ? body.hinh_anh : o.hinh_anh)
    .query(`
      UPDATE DIADIEM
      SET ma_khu_vuc=@ma_khu_vuc, ten_dia_diem=@ten_dia_diem, tinh_thanh=@tinh_thanh, mo_ta=@mo_ta, hinh_anh=@hinh_anh
      OUTPUT inserted.ma_dia_diem, inserted.ma_khu_vuc, inserted.ten_dia_diem, inserted.tinh_thanh, inserted.mo_ta, inserted.hinh_anh
      WHERE ma_dia_diem=@ma_dia_diem;
    `);
  return result.recordset[0];
}

async function deleteDestination(id) {
  const maDiaDiem = Number(id);
  if (!maDiaDiem) throw makeError("Mã địa điểm không hợp lệ", 400, "INVALID_DESTINATION_ID");

  const pool = await connectDB();
  const used = await pool.request()
    .input("ma_dia_diem", sql.Int, maDiaDiem)
    .query(`SELECT COUNT(*) AS total FROM TOUR_DIADIEM WHERE ma_dia_diem = @ma_dia_diem;`);

  if (Number(used.recordset[0].total) > 0) {
    throw makeError("Địa điểm đã nằm trong tour nên không thể xóa", 409, "DESTINATION_IN_USE");
  }

  const result = await pool.request()
    .input("ma_dia_diem", sql.Int, maDiaDiem)
    .query(`
      DELETE FROM DIADIEM
      OUTPUT deleted.ma_dia_diem, deleted.ten_dia_diem
      WHERE ma_dia_diem = @ma_dia_diem;
    `);

  if (!result.recordset[0]) throw makeError("Không tìm thấy địa điểm", 404, "DESTINATION_NOT_FOUND");
  return result.recordset[0];
}

module.exports = {
  getCategories, createCategory, updateCategory, deleteCategory,
  getRegions, createRegion, updateRegion, deleteRegion,
  getDestinations, createDestination, updateDestination, deleteDestination,
};

const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { sql, connectDB } = require("../../config/db");

function signToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });
}

async function register(data) {
  const pool = await connectDB();

  const {
    ho_ten,
    email,
    mat_khau,
    so_dien_thoai,
    dia_chi
  } = data;

  const checkEmail = await pool.request()
    .input("email", sql.NVarChar, email)
    .query(`
      SELECT ma_nguoi_dung
      FROM NGUOIDUNG
      WHERE email = @email
    `);

  if (checkEmail.recordset.length > 0) {
    throw new Error("EMAIL_EXISTS");
  }

  const hashedPassword = await bcrypt.hash(mat_khau, 10);

  const result = await pool.request()
    .input("ho_ten", sql.NVarChar, ho_ten)
    .input("email", sql.NVarChar, email)
    .input("mat_khau", sql.NVarChar, hashedPassword)
    .input("so_dien_thoai", sql.NVarChar, so_dien_thoai || null)
    .input("dia_chi", sql.NVarChar, dia_chi || null)
    .input("trang_thai", sql.NVarChar, "Hoạt động")
    .query(`
      INSERT INTO NGUOIDUNG (
        ma_quyen,
        ho_ten,
        email,
        mat_khau,
        so_dien_thoai,
        dia_chi,
        trang_thai
      )
      OUTPUT 
        inserted.ma_nguoi_dung,
        inserted.ho_ten,
        inserted.email
      VALUES (
        2,
        @ho_ten,
        @email,
        @mat_khau,
        @so_dien_thoai,
        @dia_chi,
        @trang_thai
      )
    `);

  return result.recordset[0];
}

async function login(data) {
  const pool = await connectDB();

  const { email, mat_khau } = data;

  const result = await pool.request()
    .input("email", sql.NVarChar, email)
    .query(`
      SELECT 
        nd.ma_nguoi_dung,
        nd.ho_ten,
        nd.email,
        nd.mat_khau,
        nd.trang_thai,
        q.ten_quyen AS quyen
      FROM NGUOIDUNG nd
      JOIN QUYEN q ON nd.ma_quyen = q.ma_quyen
      WHERE nd.email = @email
    `);

  if (result.recordset.length === 0) {
    throw new Error("INVALID_LOGIN");
  }

  const user = result.recordset[0];

  if (user.trang_thai !== "Hoạt động") {
    throw new Error("ACCOUNT_LOCKED");
  }

  const isMatch = await bcrypt.compare(mat_khau, user.mat_khau);

  if (!isMatch) {
    throw new Error("INVALID_LOGIN");
  }

  const token = signToken({
    ma_nguoi_dung: user.ma_nguoi_dung,
    email: user.email,
    quyen: user.quyen,
  });

  return {
    token,
    user: {
      ma_nguoi_dung: user.ma_nguoi_dung,
      ho_ten: user.ho_ten,
      email: user.email,
      quyen: user.quyen
    }
  };
}

async function createGuestSession() {
  const pool = await connectDB();
  const guestKey = crypto.randomUUID().replace(/-/g, "");
  const guestEmail = `guest-${guestKey}@guest.webtour.local`;
  const randomPassword = crypto.randomBytes(32).toString("hex");
  const hashedPassword = await bcrypt.hash(randomPassword, 10);

  const roleResult = await pool.request()
    .input("ten_quyen", sql.NVarChar(50), "Khách hàng")
    .query(`
      SELECT TOP 1 ma_quyen, ten_quyen
      FROM QUYEN
      WHERE ten_quyen = @ten_quyen;
    `);

  const customerRole = roleResult.recordset[0];

  if (!customerRole) {
    throw new Error("CUSTOMER_ROLE_NOT_FOUND");
  }

  const result = await pool.request()
    .input("ma_quyen", sql.Int, customerRole.ma_quyen)
    .input("ho_ten", sql.NVarChar(100), "Khách vãng lai")
    .input("email", sql.NVarChar(100), guestEmail)
    .input("mat_khau", sql.NVarChar(255), hashedPassword)
    .input("dia_chi", sql.NVarChar(255), "Phiên khách vãng lai")
    .query(`
      INSERT INTO NGUOIDUNG (
        ma_quyen,
        ho_ten,
        email,
        mat_khau,
        dia_chi
      )
      OUTPUT inserted.ma_nguoi_dung
      VALUES (
        @ma_quyen,
        @ho_ten,
        @email,
        @mat_khau,
        @dia_chi
      );
    `);

  const maNguoiDung = result.recordset[0].ma_nguoi_dung;
  const token = signToken({
    ma_nguoi_dung: maNguoiDung,
    email: guestEmail,
    quyen: customerRole.ten_quyen,
    la_khach_vang_lai: true,
  });

  return {
    token,
    user: {
      ma_nguoi_dung: maNguoiDung,
      ho_ten: "",
      email: "",
      quyen: customerRole.ten_quyen,
      la_khach_vang_lai: true,
    },
  };
}

module.exports = {
  register,
  login,
  createGuestSession,
};

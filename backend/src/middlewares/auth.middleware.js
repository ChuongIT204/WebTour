const jwt = require("jsonwebtoken");
const { errorResponse } = require("../utils/response");
const { sql, connectDB } = require("../config/db");

async function verifyToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return errorResponse(res, "Bạn chưa đăng nhập", "NO_TOKEN", 401);
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const maNguoiDung =
      decoded.ma_nguoi_dung ||
      decoded.id ||
      decoded.userId;

    if (!maNguoiDung) {
      return errorResponse(res, "Token không hợp lệ", "INVALID_TOKEN", 401);
    }

    const pool = await connectDB();

    const result = await pool.request()
      .input("ma_nguoi_dung", sql.Int, maNguoiDung)
      .query(`
        SELECT
          nd.ma_nguoi_dung,
          nd.ho_ten,
          nd.email,
          nd.trang_thai,
          q.ten_quyen AS quyen
        FROM NGUOIDUNG nd
        JOIN QUYEN q ON q.ma_quyen = nd.ma_quyen
        WHERE nd.ma_nguoi_dung = @ma_nguoi_dung;
      `);

    const user = result.recordset[0];

    if (!user) {
      return errorResponse(
        res,
        "Tài khoản không tồn tại",
        "USER_NOT_FOUND",
        401
      );
    }

    if (user.trang_thai !== "Hoạt động") {
      return errorResponse(
        res,
        "Tài khoản đã bị khóa, vui lòng liên hệ quản trị viên",
        "ACCOUNT_LOCKED",
        403
      );
    }

    req.user = {
      ...decoded,
      ma_nguoi_dung: user.ma_nguoi_dung,
      ho_ten: user.ho_ten,
      email: user.email,
      quyen: user.quyen,
      trang_thai: user.trang_thai,
    };

    next();
  } catch (error) {
    return errorResponse(
      res,
      "Token không hợp lệ hoặc đã hết hạn",
      "INVALID_TOKEN",
      401
    );
  }
}

function requireRegisteredUser(req, res, next) {
  const isGuest =
    req.user?.la_khach_vang_lai === true ||
    String(req.user?.email || "").endsWith("@guest.webtour.local");

  if (isGuest) {
    return errorResponse(
      res,
      "Vui lòng đăng nhập tài khoản để sử dụng chức năng tour đoàn",
      "GUEST_LOGIN_REQUIRED",
      403
    );
  }

  return next();
}

module.exports = {
  verifyToken,
  requireRegisteredUser,
};

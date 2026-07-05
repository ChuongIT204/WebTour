const authService = require("./auth.service");
const { successResponse, errorResponse } = require("../../utils/response");

async function register(req, res) {
  try {
    const { ho_ten, email, mat_khau } = req.body;

    if (!ho_ten || !email || !mat_khau) {
      return errorResponse(
        res,
        "Vui lòng nhập đầy đủ họ tên, email và mật khẩu",
        "MISSING_FIELDS",
        400
      );
    }

    const data = await authService.register(req.body);

    return successResponse(res, "Đăng ký tài khoản thành công", data, 201);
  } catch (error) {
    if (error.message === "EMAIL_EXISTS") {
      return errorResponse(res, "Email đã tồn tại", "EMAIL_EXISTS", 400);
    }

    return errorResponse(res, "Đăng ký thất bại", error.message, 500);
  }
}

async function login(req, res) {
  try {
    const { email, mat_khau } = req.body;

    if (!email || !mat_khau) {
      return errorResponse(
        res,
        "Vui lòng nhập email và mật khẩu",
        "MISSING_FIELDS",
        400
      );
    }

    const data = await authService.login(req.body);

    return successResponse(res, "Đăng nhập thành công", data);
  } catch (error) {
    if (error.message === "INVALID_LOGIN") {
      return errorResponse(res, "Email hoặc mật khẩu không đúng", "INVALID_LOGIN", 401);
    }

    if (error.message === "ACCOUNT_LOCKED") {
      return errorResponse(res, "Tài khoản đã bị khóa", "ACCOUNT_LOCKED", 403);
    }

    return errorResponse(res, "Đăng nhập thất bại", error.message, 500);
  }
}

async function createGuestSession(req, res) {
  try {
    const data = await authService.createGuestSession();
    return successResponse(res, "Khởi tạo phiên khách vãng lai thành công", data, 201);
  } catch (error) {
    return errorResponse(res, "Không thể khởi tạo phiên khách vãng lai", error.message, 500);
  }
}

module.exports = {
  register,
  login,
  createGuestSession,
};

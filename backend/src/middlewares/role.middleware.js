const { errorResponse } = require("../utils/response");

function authorizeRole(...roles) {
  return function (req, res, next) {
    if (!req.user) {
      return errorResponse(res, "Bạn chưa đăng nhập", "NO_USER", 401);
    }

    if (!roles.includes(req.user.quyen)) {
      return errorResponse(res, "Bạn không có quyền truy cập", "FORBIDDEN", 403);
    }

    next();
  };
}

module.exports = {
  authorizeRole
};
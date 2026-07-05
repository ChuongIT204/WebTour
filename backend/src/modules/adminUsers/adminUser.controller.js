const adminUserService = require("./adminUser.service");

function handleError(res, error) {
  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || "Lỗi máy chủ",
  });
}

async function getAllUsers(req, res) {
  try {
    const result = await adminUserService.getAllUsers(req.query);

    return res.status(200).json({
      success: true,
      message: "Lấy danh sách người dùng thành công",
      data: result.items,
      pagination: result.pagination,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function getUserDetail(req, res) {
  try {
    const maNguoiDung = Number(req.params.id);

    if (!maNguoiDung) {
      return res.status(400).json({
        success: false,
        message: "Mã người dùng không hợp lệ",
      });
    }

    const data = await adminUserService.getUserDetail(maNguoiDung);

    return res.status(200).json({
      success: true,
      message: "Lấy chi tiết người dùng thành công",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function getAllRoles(req, res) {
  try {
    const data = await adminUserService.getAllRoles();

    return res.status(200).json({
      success: true,
      message: "Lấy danh sách quyền thành công",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function updateUserStatus(req, res) {
  try {
    const maNguoiDung = Number(req.params.id);

    if (!maNguoiDung) {
      return res.status(400).json({
        success: false,
        message: "Mã người dùng không hợp lệ",
      });
    }

    const data = await adminUserService.updateUserStatus(
      maNguoiDung,
      req.body || {},
      req.user
    );

    return res.status(200).json({
      success: true,
      message: "Cập nhật trạng thái tài khoản thành công",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function updateUserRole(req, res) {
  try {
    const maNguoiDung = Number(req.params.id);

    if (!maNguoiDung) {
      return res.status(400).json({
        success: false,
        message: "Mã người dùng không hợp lệ",
      });
    }

    const data = await adminUserService.updateUserRole(
      maNguoiDung,
      req.body || {},
      req.user
    );

    return res.status(200).json({
      success: true,
      message: "Cập nhật quyền người dùng thành công",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

module.exports = {
  getAllUsers,
  getUserDetail,
  getAllRoles,
  updateUserStatus,
  updateUserRole,
};
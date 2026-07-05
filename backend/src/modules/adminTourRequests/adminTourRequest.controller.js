const adminTourRequestService = require("./adminTourRequest.service");

function handleError(res, error) {
  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || "Lỗi máy chủ",
  });
}

async function getAllTourRequests(req, res) {
  try {
    const result = await adminTourRequestService.getAllTourRequests(req.query);

    return res.status(200).json({
      success: true,
      message: "Lấy danh sách yêu cầu tour đoàn thành công",
      data: result.items,
      pagination: result.pagination,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function getTourRequestDetail(req, res) {
  try {
    const maYeuCau = Number(req.params.id);

    if (!maYeuCau) {
      return res.status(400).json({
        success: false,
        message: "Mã yêu cầu không hợp lệ",
      });
    }

    const data = await adminTourRequestService.getTourRequestDetail(maYeuCau);

    return res.status(200).json({
      success: true,
      message: "Lấy chi tiết yêu cầu tour đoàn thành công",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function updateTourRequestStatus(req, res) {
  try {
    const maYeuCau = Number(req.params.id);
    const { trang_thai } = req.body || {};

    if (!maYeuCau) {
      return res.status(400).json({
        success: false,
        message: "Mã yêu cầu không hợp lệ",
      });
    }

    if (!trang_thai) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập trạng thái yêu cầu",
      });
    }

    const data = await adminTourRequestService.updateTourRequestStatus(
      maYeuCau,
      trang_thai
    );

    return res.status(200).json({
      success: true,
      message: "Cập nhật trạng thái yêu cầu tour đoàn thành công",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function createPrivateTourFromRequest(req, res) {
  try {
    const maYeuCau = Number(req.params.id);

    if (!maYeuCau) {
      return res.status(400).json({
        success: false,
        message: "Mã yêu cầu không hợp lệ",
      });
    }

    const data = await adminTourRequestService.createPrivateTourFromRequest(
      maYeuCau,
      req.body || {},
      req.user
    );

    return res.status(201).json({
      success: true,
      message: "Tạo tour riêng từ yêu cầu tour đoàn thành công",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

module.exports = {
  getAllTourRequests,
  getTourRequestDetail,
  updateTourRequestStatus,
  createPrivateTourFromRequest,
};
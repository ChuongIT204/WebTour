const tourRequestService = require("./tourRequest.service");

function handleError(res, error) {
  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || "Lỗi máy chủ",
  });
}

async function createTourRequest(req, res) {
  try {
    const data = await tourRequestService.createTourRequest(req.body || {}, req.user);

    return res.status(201).json({
      success: true,
      message: "Gửi yêu cầu tour đoàn thành công",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function getMyTourRequests(req, res) {
  try {
    const data = await tourRequestService.getMyTourRequests(req.user);

    return res.status(200).json({
      success: true,
      message: "Lấy danh sách yêu cầu tour đoàn của tôi thành công",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function getMyTourRequestDetail(req, res) {
  try {
    const maYeuCau = Number(req.params.id);

    if (!maYeuCau) {
      return res.status(400).json({
        success: false,
        message: "Mã yêu cầu không hợp lệ",
      });
    }

    const data = await tourRequestService.getMyTourRequestDetail(maYeuCau, req.user);

    return res.status(200).json({
      success: true,
      message: "Lấy chi tiết yêu cầu tour đoàn thành công",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

module.exports = {
  createTourRequest,
  getMyTourRequests,
  getMyTourRequestDetail,
};
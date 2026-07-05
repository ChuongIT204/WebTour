const adminPaymentService = require("./adminPayment.service");
const { successResponse, errorResponse } = require("../../utils/response");

async function getAllPayments(req, res) {
  try {
    const result = await adminPaymentService.getAllPayments(req.query);

    return res.status(200).json({
      success: true,
      message: "Lấy danh sách thanh toán thành công",
      data: result.items,
      pagination: result.pagination,
    });
  } catch (error) {
    return errorResponse(res, "Lấy danh sách thanh toán thất bại", error.message, 500);
  }
}

async function getPaymentDetail(req, res) {
  try {
    const maThanhToan = Number(req.params.id);

    if (!maThanhToan) {
      return errorResponse(res, "Mã thanh toán không hợp lệ", "INVALID_PAYMENT_ID", 400);
    }

    const data = await adminPaymentService.getPaymentDetail(maThanhToan);

    return successResponse(res, "Lấy chi tiết thanh toán thành công", data);
  } catch (error) {
    if (error.message === "PAYMENT_NOT_FOUND") {
      return errorResponse(res, "Không tìm thấy thanh toán", "PAYMENT_NOT_FOUND", 404);
    }

    return errorResponse(res, "Lấy chi tiết thanh toán thất bại", error.message, 500);
  }
}

async function confirmPayment(req, res) {
  try {
    const maThanhToan = Number(req.params.id);
    const { ghi_chu } = req.body || {};

    if (!maThanhToan) {
      return errorResponse(res, "Mã thanh toán không hợp lệ", "INVALID_PAYMENT_ID", 400);
    }

    const data = await adminPaymentService.confirmPayment(
      maThanhToan,
      req.user,
      ghi_chu
    );

    return successResponse(res, "Xác nhận thanh toán thành công", data);
  } catch (error) {
    if (error.message === "FORBIDDEN") {
      return errorResponse(res, "Bạn không có quyền admin", "FORBIDDEN", 403);
    }

    if (error.message === "PAYMENT_NOT_FOUND") {
      return errorResponse(res, "Không tìm thấy thanh toán", "PAYMENT_NOT_FOUND", 404);
    }

    if (error.message === "PAYMENT_ALREADY_PROCESSED") {
      return errorResponse(res, "Thanh toán đã được xử lý", "PAYMENT_ALREADY_PROCESSED", 400);
    }

    return errorResponse(res, "Xác nhận thanh toán thất bại", error.message, 500);
  }
}

async function rejectPayment(req, res) {
  try {
    const maThanhToan = Number(req.params.id);
    const { ghi_chu } = req.body || {};

    if (!maThanhToan) {
      return errorResponse(res, "Mã thanh toán không hợp lệ", "INVALID_PAYMENT_ID", 400);
    }

    const data = await adminPaymentService.rejectPayment(
      maThanhToan,
      req.user,
      ghi_chu
    );

    return successResponse(res, "Từ chối thanh toán thành công", data);
  } catch (error) {
    if (error.message === "FORBIDDEN") {
      return errorResponse(res, "Bạn không có quyền admin", "FORBIDDEN", 403);
    }

    if (error.message === "PAYMENT_NOT_FOUND") {
      return errorResponse(res, "Không tìm thấy thanh toán", "PAYMENT_NOT_FOUND", 404);
    }

    if (error.message === "PAYMENT_ALREADY_PROCESSED") {
      return errorResponse(res, "Thanh toán đã được xử lý", "PAYMENT_ALREADY_PROCESSED", 400);
    }

    return errorResponse(res, "Từ chối thanh toán thất bại", error.message, 500);
  }
}

module.exports = {
  getAllPayments,
  getPaymentDetail,
  confirmPayment,
  rejectPayment
};

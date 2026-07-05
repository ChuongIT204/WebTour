const paymentService = require("./payment.service");
const { successResponse, errorResponse } = require("../../utils/response");

function getCurrentUserId(req) {
  return req.user?.ma_nguoi_dung || req.user?.id || req.user?.userId;
}

function handleCreatePaymentError(res, error) {
  const errors = {
    MISSING_FIELDS: ["Vui lòng nhập đầy đủ thông tin thanh toán", 400],
    INVALID_AMOUNT: ["Số tiền thanh toán không hợp lệ", 400],
    INVALID_PAYMENT_METHOD: ["Phương thức thanh toán không hợp lệ", 400],
    INVALID_PAYMENT_TYPE: ["Loại thanh toán không hợp lệ", 400],
    BOOKING_NOT_FOUND: ["Không tìm thấy booking", 404],
    BOOKING_CANCELLED: ["Booking đã hủy, không thể thanh toán", 400],
    BOOKING_COMPLETED: ["Booking đã hoàn thành", 400],
    BOOKING_ALREADY_PAID: ["Booking đã thanh toán đủ", 400],
    PAYMENT_EXCEED_TOTAL: ["Số tiền thanh toán vượt quá số tiền còn lại", 400],
    DEPOSIT_NOT_ENOUGH: ["Tiền cọc tối thiểu phải bằng 25% tổng tiền booking", 400],
    FULL_PAYMENT_REQUIRED: ["Booking dưới 20 ngày trước khởi hành phải thanh toán toàn bộ", 400],
  };
  const mapped = errors[error.message];

  if (mapped) {
    return errorResponse(res, mapped[0], error.message, mapped[1]);
  }

  return errorResponse(res, "Có lỗi xảy ra", error.message, error.statusCode || 500);
}

async function createPayment(req, res) {
  try {
    const currentUserId = getCurrentUserId(req);

    if (!currentUserId) {
      return errorResponse(res, "Vui lòng đăng nhập", "UNAUTHORIZED", 401);
    }

    const data = await paymentService.createPayment(currentUserId, req.body);
    return successResponse(res, "Gửi thanh toán thành công, vui lòng chờ xác nhận", data, 201);
  } catch (error) {
    return handleCreatePaymentError(res, error);
  }
}

async function getPaymentsByBooking(req, res) {
  try {
    const maDatTour = Number(req.params.id || req.params.maDatTour);

    if (!maDatTour) {
      return errorResponse(res, "Mã booking không hợp lệ", "INVALID_BOOKING_ID", 400);
    }

    const data = await paymentService.getPaymentsByBooking(maDatTour, req.user);
    return successResponse(res, "Lấy danh sách thanh toán thành công", data);
  } catch (error) {
    if (error.message === "BOOKING_NOT_FOUND") {
      return errorResponse(res, "Không tìm thấy booking", "BOOKING_NOT_FOUND", 404);
    }

    if (error.message === "FORBIDDEN") {
      return errorResponse(res, "Bạn không có quyền xem thanh toán của booking này", "FORBIDDEN", 403);
    }

    return errorResponse(res, "Có lỗi xảy ra", error.message, 500);
  }
}

async function getPaymentSummary(req, res) {
  try {
    const maDatTour = Number(req.params.id || req.params.maDatTour);

    if (!maDatTour) {
      return errorResponse(res, "Mã booking không hợp lệ", "INVALID_BOOKING_ID", 400);
    }

    const data = await paymentService.getPaymentSummary(maDatTour, req.user);
    return successResponse(res, "Lấy tóm tắt thanh toán thành công", data);
  } catch (error) {
    if (error.message === "BOOKING_NOT_FOUND") {
      return errorResponse(res, "Không tìm thấy booking", "BOOKING_NOT_FOUND", 404);
    }

    if (error.message === "FORBIDDEN") {
      return errorResponse(res, "Bạn không có quyền xem thanh toán của booking này", "FORBIDDEN", 403);
    }

    return errorResponse(res, "Có lỗi xảy ra", error.message, 500);
  }
}

module.exports = {
  createPayment,
  getPaymentsByBooking,
  getPaymentSummary,
};

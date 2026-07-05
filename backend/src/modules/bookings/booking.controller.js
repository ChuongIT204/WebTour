const bookingService = require("./booking.service");
const { successResponse, errorResponse } = require("../../utils/response");

function getCurrentUserId(req) {
  return req.user?.ma_nguoi_dung || req.user?.id || req.user?.userId;
}

async function createBooking(req, res) {
  try {
    const currentUserId = getCurrentUserId(req);

    if (!currentUserId) {
      return errorResponse(res, "Vui lòng đăng nhập", "UNAUTHORIZED", 401);
    }

    const data = await bookingService.createBooking(currentUserId, req.body);

    return successResponse(res, "Đặt tour thành công", data, 201);
  } catch (error) {
    if (error.message === "MISSING_FIELDS") {
      return errorResponse(res, "Vui lòng nhập đầy đủ thông tin đặt tour", "MISSING_FIELDS", 400);
    }

    if (error.message === "PASSENGERS_REQUIRED") {
      return errorResponse(res, "Vui lòng nhập danh sách hành khách", "PASSENGERS_REQUIRED", 400);
    }

    if (error.message === "INVALID_GUEST_COUNT") {
      return errorResponse(res, "Số lượng khách không hợp lệ", "INVALID_GUEST_COUNT", 400);
    }

    if (error.message === "PASSENGER_COUNT_NOT_MATCH") {
      return errorResponse(res, "Số hành khách không khớp với số người lớn và trẻ em", "PASSENGER_COUNT_NOT_MATCH", 400);
    }

    if (error.message === "PASSENGER_TYPE_NOT_MATCH") {
      return errorResponse(res, "Loại hành khách không khớp với số người lớn và trẻ em", "PASSENGER_TYPE_NOT_MATCH", 400);
    }

    if (error.message === "INVALID_PASSENGER_INFO") {
      return errorResponse(res, "Thông tin hành khách không hợp lệ", "INVALID_PASSENGER_INFO", 400);
    }

    if (error.code === "INVALID_PASSENGER_AGE") {
      return errorResponse(res, error.message, "INVALID_PASSENGER_AGE", 400);
    }

    if (error.message === "INVALID_SURCHARGE") {
      return errorResponse(res, "Phụ thu không hợp lệ", "INVALID_SURCHARGE", 400);
    }

    if (error.message === "SCHEDULE_NOT_FOUND") {
      return errorResponse(res, "Không tìm thấy lịch tour", "SCHEDULE_NOT_FOUND", 404);
    }

    if (error.message === "SCHEDULE_NOT_OPEN") {
      return errorResponse(res, "Lịch tour không còn mở bán", "SCHEDULE_NOT_OPEN", 400);
    }

    if (error.message === "SCHEDULE_UNAVAILABLE") {
      return errorResponse(res, "Lịch khởi hành không khả dụng", "SCHEDULE_UNAVAILABLE", 400);
    }

    if (error.message === "TOUR_NOT_ACTIVE") {
      return errorResponse(res, "Tour hiện không còn mở bán", "TOUR_NOT_ACTIVE", 400);
    }

    if (error.message === "NOT_ENOUGH_SEATS") {
      return errorResponse(res, "Lịch tour không đủ số chỗ", "NOT_ENOUGH_SEATS", 400);
    }

    return errorResponse(res, "Có lỗi xảy ra", error.message, 500);
  }
}

async function getMyBookings(req, res) {
  try {
    const currentUserId = getCurrentUserId(req);

    if (!currentUserId) {
      return errorResponse(res, "Vui lòng đăng nhập", "UNAUTHORIZED", 401);
    }

    const data = await bookingService.getMyBookings(currentUserId);

    return successResponse(res, "Lấy danh sách booking thành công", data);
  } catch (error) {
    return errorResponse(res, "Có lỗi xảy ra", error.message, 500);
  }
}

async function getBookingById(req, res) {
  try {
    const id = Number(req.params.id);

    if (!id) {
      return errorResponse(res, "Mã booking không hợp lệ", "INVALID_BOOKING_ID", 400);
    }

    const data = await bookingService.getBookingById(id, req.user);

    return successResponse(res, "Lấy chi tiết booking thành công", data);
  } catch (error) {
    if (error.message === "BOOKING_NOT_FOUND") {
      return errorResponse(res, "Không tìm thấy booking", "BOOKING_NOT_FOUND", 404);
    }

    if (error.message === "FORBIDDEN") {
      return errorResponse(res, "Bạn không có quyền xem booking này", "FORBIDDEN", 403);
    }

    return errorResponse(res, "Có lỗi xảy ra", error.message, 500);
  }
}

async function cancelBooking(req, res) {
  try {
    const id = Number(req.params.id);
    const currentUserId = getCurrentUserId(req);
    const { ly_do_huy } = req.body;

    if (!id) {
      return errorResponse(res, "Mã booking không hợp lệ", "INVALID_BOOKING_ID", 400);
    }

    if (!currentUserId) {
      return errorResponse(res, "Vui lòng đăng nhập", "UNAUTHORIZED", 401);
    }

    const data = await bookingService.cancelBooking(id, currentUserId, ly_do_huy);

    return successResponse(res, "Hủy booking thành công", data);
  } catch (error) {
    if (
      error.message.includes("20") ||
      error.message.includes("khởi hành") ||
      error.message.includes("tu huy") ||
      error.message.includes("tự hủy")
    ) {
      return errorResponse(
        res,
        "Khách hàng chỉ được tự hủy booking trước ngày khởi hành ít nhất 20 ngày",
        "CANCEL_TIME_EXPIRED",
        400
      );
    }

    return errorResponse(res, "Hủy booking thất bại", error.message, 500);
  }
}

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking
};

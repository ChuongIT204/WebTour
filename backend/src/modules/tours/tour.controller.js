const tourService = require("./tour.service");
const {
  successResponse,
  paginatedResponse,
  errorResponse
} = require("../../utils/response");

async function getTours(req, res) {
  try {
    const result = await tourService.getTours(req.query);

    return paginatedResponse(
      res,
      "Lấy danh sách tour thành công",
      result.tours,
      result.pagination
    );
  } catch (error) {
    return errorResponse(res, "Có lỗi xảy ra", error.message, 500);
  }
}

async function getTourFilters(req, res) {
  try {
    const data = await tourService.getTourFilters();

    return successResponse(res, "Lấy bộ lọc tour thành công", data);
  } catch (error) {
    return errorResponse(res, "Có lỗi xảy ra", error.message, 500);
  }
}

async function getTourById(req, res) {
  try {
    const id = Number(req.params.id);

    if (!id) {
      return errorResponse(res, "Mã tour không hợp lệ", "INVALID_TOUR_ID", 400);
    }

    const data = await tourService.getTourById(id);

    return successResponse(res, "Lấy chi tiết tour thành công", data);
  } catch (error) {
    if (error.message === "TOUR_NOT_FOUND") {
      return errorResponse(res, "Không tìm thấy tour", "TOUR_NOT_FOUND", 404);
    }

    return errorResponse(res, "Có lỗi xảy ra", error.message, 500);
  }
}

async function getTourSchedules(req, res) {
  try {
    const tourId = Number(req.params.id);

    if (!tourId) {
      return errorResponse(res, "Mã tour không hợp lệ", "INVALID_TOUR_ID", 400);
    }

    const data = await tourService.getTourSchedules(tourId);

    return successResponse(res, "Lấy lịch khởi hành thành công", data);
  } catch (error) {
    if (error.message === "TOUR_NOT_FOUND") {
      return errorResponse(res, "Không tìm thấy tour", "TOUR_NOT_FOUND", 404);
    }

    return errorResponse(res, "Có lỗi xảy ra", error.message, 500);
  }
}

async function getScheduleById(req, res) {
  try {
    const maLich = Number(req.params.maLich);

    if (!maLich) {
      return errorResponse(res, "Mã lịch không hợp lệ", "INVALID_SCHEDULE_ID", 400);
    }

    const data = await tourService.getScheduleById(maLich);

    return successResponse(res, "Lấy chi tiết lịch khởi hành thành công", data);
  } catch (error) {
    if (error.message === "SCHEDULE_NOT_FOUND") {
      return errorResponse(res, "Không tìm thấy lịch khởi hành", "SCHEDULE_NOT_FOUND", 404);
    }
    if (error.message === "SCHEDULE_UNAVAILABLE") {
      return errorResponse(res, "Lịch khởi hành không khả dụng", "SCHEDULE_UNAVAILABLE", 400);
    }

    return errorResponse(res, "Có lỗi xảy ra", error.message, 500);
  }
}

module.exports = {
  getTours,
  getTourFilters,
  getTourById,
  getTourSchedules,
  getScheduleById
};

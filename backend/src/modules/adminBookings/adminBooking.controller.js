const adminBookingService = require("./adminBooking.service");

async function getAllBookings(req, res, next) {
  try {
    const result = await adminBookingService.getAllBookings(req.query);

    return res.status(200).json({
      success: true,
      message: "Lấy danh sách booking thành công",
      data: result.items,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
}

async function getBookingDetail(req, res, next) {
  try {
    const maDatTour = Number(req.params.id);

    if (!maDatTour) {
      return res.status(400).json({
        success: false,
        message: "Mã booking không hợp lệ",
      });
    }

    const data = await adminBookingService.getBookingDetail(maDatTour);

    return res.status(200).json({
      success: true,
      message: "Lấy chi tiết booking thành công",
      data,
    });
  } catch (error) {
    next(error);
  }
}

async function updateBookingStatus(req, res, next) {
  try {
    const maDatTour = Number(req.params.id);
    const { trang_thai_booking, ghi_chu } = req.body || {};

    if (!maDatTour) {
      return res.status(400).json({
        success: false,
        message: "Mã booking không hợp lệ",
      });
    }

    if (!trang_thai_booking) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập trạng thái booking",
      });
    }

    const data = await adminBookingService.updateBookingStatus(
      maDatTour,
      trang_thai_booking,
      ghi_chu,
      req.user
    );

    return res.status(200).json({
      success: true,
      message: "Cập nhật trạng thái booking thành công",
      data,
    });
  } catch (error) {
    next(error);
  }
}

async function cancelBookingByAdmin(req, res, next) {
  try {
    const maDatTour = Number(req.params.id);
    const { ly_do_huy } = req.body;

    if (!maDatTour) {
      return res.status(400).json({
        success: false,
        message: "Mã booking không hợp lệ",
      });
    }

    const data = await adminBookingService.cancelBookingByAdmin(
      maDatTour,
      ly_do_huy,
      req.user
    );

    return res.status(200).json({
      success: true,
      message: "Hủy booking thành công",
      data,
    });
  } catch (error) {
    next(error);
  }
}

async function getBookingsBySchedule(req, res, next) {
  try {
    const maLich = Number(req.params.maLich);

    if (!maLich) {
      return res.status(400).json({
        success: false,
        message: "Mã lịch tour không hợp lệ",
      });
    }

    const data = await adminBookingService.getBookingsBySchedule(maLich);

    return res.status(200).json({
      success: true,
      message: "Lấy danh sách booking theo lịch tour thành công",
      data,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getAllBookings,
  getBookingDetail,
  updateBookingStatus,
  cancelBookingByAdmin,
  getBookingsBySchedule,
};
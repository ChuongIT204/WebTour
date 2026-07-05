const adminDashboardService = require("./adminDashboard.service");

function handleError(res, error) {
  return res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || "Lỗi máy chủ",
  });
}

async function getOverview(req, res) {
  try {
    const data = await adminDashboardService.getOverview(req.query);

    return res.status(200).json({
      success: true,
      message: "Lấy thống kê tổng quan thành công",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function getRevenueStats(req, res) {
  try {
    const data = await adminDashboardService.getRevenueStats(req.query);

    return res.status(200).json({
      success: true,
      message: "Lấy thống kê doanh thu thành công",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function getBookingStats(req, res) {
  try {
    const data = await adminDashboardService.getBookingStats(req.query);

    return res.status(200).json({
      success: true,
      message: "Lấy thống kê booking thành công",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function getUpcomingSchedules(req, res) {
  try {
    const data = await adminDashboardService.getUpcomingSchedules(req.query);

    return res.status(200).json({
      success: true,
      message: "Lấy danh sách lịch tour sắp khởi hành thành công",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function getTopTours(req, res) {
  try {
    const data = await adminDashboardService.getTopTours(req.query);

    return res.status(200).json({
      success: true,
      message: "Lấy danh sách tour nổi bật thành công",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

async function getPendingActions(req, res) {
  try {
    const data = await adminDashboardService.getPendingActions();

    return res.status(200).json({
      success: true,
      message: "Lấy danh sách việc cần xử lý thành công",
      data,
    });
  } catch (error) {
    return handleError(res, error);
  }
}

module.exports = {
  getOverview,
  getRevenueStats,
  getBookingStats,
  getUpcomingSchedules,
  getTopTours,
  getPendingActions,
};
const express = require("express");
const cors = require("cors");
const path = require("path");

const authRoutes = require("./modules/auth/auth.routes");
const tourRoutes = require("./modules/tours/tour.routes");
const bookingRoutes = require("./modules/bookings/booking.routes");
const paymentRoutes = require("./modules/payments/payment.routes");
const adminPaymentRoutes = require("./modules/adminPayments/adminPayment.routes");
const adminBookingRoutes = require("./modules/adminBookings/adminBooking.routes");
const tourRequestRoutes = require("./modules/tourRequests/tourRequest.routes");
const adminTourRequestRoutes = require("./modules/adminTourRequests/adminTourRequest.routes");
const adminDashboardRoutes = require("./modules/adminDashboard/adminDashboard.routes");
const adminUserRoutes = require("./modules/adminUsers/adminUser.routes");
const adminMasterDataRoutes = require("./modules/adminMasterData/adminMasterData.routes");
const adminTourRoutes = require("./modules/adminTours/adminTour.routes");
const adminScheduleRoutes = require("./modules/adminSchedules/adminSchedule.routes");
const uploadRoutes = require("./modules/uploads/upload.routes");

const { successResponse, errorResponse } = require("./utils/response");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

const API_PREFIX = process.env.API_PREFIX || "/api/v1";

// API kiểm tra server
app.get("/", (req, res) => {
  return successResponse(res, "Backend tour du lịch đang chạy");
});

// API kiểm tra trạng thái hệ thống
app.get("/health", (req, res) => {
  return successResponse(res, "Server hoạt động bình thường", {
    service: "tour-booking-backend",
    status: "OK",
    timestamp: new Date()
  });
});

// Routes
app.use(`${API_PREFIX}/auth`, authRoutes);
app.use(`${API_PREFIX}/tours`, tourRoutes);
app.use(`${API_PREFIX}/bookings`, bookingRoutes);
app.use(`${API_PREFIX}/payments`, paymentRoutes);
app.use(`${API_PREFIX}/admin/payments`, adminPaymentRoutes);
app.use(`${API_PREFIX}/admin/bookings`, adminBookingRoutes);
app.use(`${API_PREFIX}/tour-requests`, tourRequestRoutes);
app.use(`${API_PREFIX}/admin/tour-requests`, adminTourRequestRoutes);
app.use(`${API_PREFIX}/admin/dashboard`, adminDashboardRoutes);
app.use(`${API_PREFIX}/admin/users`, adminUserRoutes);
app.use(`${API_PREFIX}/admin/master-data`, adminMasterDataRoutes);
app.use(`${API_PREFIX}/admin/tours`, adminTourRoutes);
app.use(`${API_PREFIX}/admin/schedules`, adminScheduleRoutes);
app.use(`${API_PREFIX}/uploads`, uploadRoutes);

// Middleware xử lý route không tồn tại
app.use((req, res) => {
  return errorResponse(res, "API không tồn tại", "API_NOT_FOUND", 404);
});

// Middleware xử lý lỗi server
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const errorCode = err.code || (statusCode >= 500 ? "INTERNAL_SERVER_ERROR" : "BAD_REQUEST");
  const message = statusCode >= 500 ? "Lỗi máy chủ" : err.message;

  if (statusCode >= 500) {
    console.error("Server error:", err);
  }

  return errorResponse(res, message, errorCode, statusCode);
});

module.exports = app;

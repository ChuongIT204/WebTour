const express = require("express");
const router = express.Router();

const adminBookingController = require("./adminBooking.controller");

const { verifyToken } = require("../../middlewares/auth.middleware");
const { authorizeRole } = require("../../middlewares/role.middleware");

// Middleware xác thực token
router.use(verifyToken);

// Middleware phân quyền admin
// Giá trị "Admin" phải trùng với req.user.quyen trong token
router.use(authorizeRole("Admin", "Quản trị viên"));

router.get("/", adminBookingController.getAllBookings);

router.get("/schedule/:maLich", adminBookingController.getBookingsBySchedule);

router.get("/:id", adminBookingController.getBookingDetail);

router.patch("/:id/status", adminBookingController.updateBookingStatus);

router.patch("/:id/cancel", adminBookingController.cancelBookingByAdmin);

module.exports = router;

const express = require("express");
const router = express.Router();

const adminDashboardController = require("./adminDashboard.controller");

const { verifyToken } = require("../../middlewares/auth.middleware");
const { authorizeRole } = require("../../middlewares/role.middleware");

router.use(verifyToken);
router.use(authorizeRole("Admin", "Quản trị viên"));

router.get("/overview", adminDashboardController.getOverview);

router.get("/revenue", adminDashboardController.getRevenueStats);

router.get("/bookings", adminDashboardController.getBookingStats);

router.get("/upcoming-schedules", adminDashboardController.getUpcomingSchedules);

router.get("/top-tours", adminDashboardController.getTopTours);

router.get("/pending-actions", adminDashboardController.getPendingActions);

module.exports = router;
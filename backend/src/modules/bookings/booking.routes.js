const express = require("express");
const bookingController = require("./booking.controller");
const { verifyToken } = require("../../middlewares/auth.middleware");

const router = express.Router();

router.post("/", verifyToken, bookingController.createBooking);
router.get("/my", verifyToken, bookingController.getMyBookings);
router.get("/my/:id", verifyToken, bookingController.getBookingById);
router.get("/me", verifyToken, bookingController.getMyBookings);
router.get("/:id", verifyToken, bookingController.getBookingById);
router.patch("/:id/cancel", verifyToken, bookingController.cancelBooking);
router.put("/:id/cancel", verifyToken, bookingController.cancelBooking);

module.exports = router;

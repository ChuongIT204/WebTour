const express = require("express");
const paymentController = require("./payment.controller");
const { verifyToken } = require("../../middlewares/auth.middleware");

const router = express.Router();

router.post("/", verifyToken, paymentController.createPayment);
router.get("/booking/:maDatTour", verifyToken, paymentController.getPaymentsByBooking);
router.get("/booking/:maDatTour/summary", verifyToken, paymentController.getPaymentSummary);
router.get("/bookings/:id/payments", verifyToken, paymentController.getPaymentsByBooking);
router.get("/bookings/:id/payment-summary", verifyToken, paymentController.getPaymentSummary);

module.exports = router;

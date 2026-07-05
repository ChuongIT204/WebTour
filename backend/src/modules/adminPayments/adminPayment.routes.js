const express = require("express");
const adminPaymentController = require("./adminPayment.controller");
const { verifyToken } = require("../../middlewares/auth.middleware");
const { authorizeRole } = require("../../middlewares/role.middleware");

const router = express.Router();

router.use(verifyToken);
router.use(authorizeRole("Admin", "Quản trị viên"));

router.get("/", adminPaymentController.getAllPayments);
router.get("/:id", adminPaymentController.getPaymentDetail);
router.patch("/:id/confirm", adminPaymentController.confirmPayment);
router.patch("/:id/reject", adminPaymentController.rejectPayment);
router.put("/:id/confirm", adminPaymentController.confirmPayment);
router.put("/:id/reject", adminPaymentController.rejectPayment);

module.exports = router;

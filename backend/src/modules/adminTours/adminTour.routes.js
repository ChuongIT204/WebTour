const express = require("express");
const router = express.Router();

const controller = require("./adminTour.controller");
const { verifyToken } = require("../../middlewares/auth.middleware");
const { authorizeRole } = require("../../middlewares/role.middleware");

router.use(verifyToken);
router.use(authorizeRole("Admin", "Quản trị viên"));

router.get("/", controller.getTours);
router.post("/", controller.createTour);
router.get("/:id", controller.getTourDetail);
router.patch("/:id", controller.updateTour);
router.patch("/:id/status", controller.updateTourStatus);
router.delete("/:id", controller.deleteTour);

module.exports = router;

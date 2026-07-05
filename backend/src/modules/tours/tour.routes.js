const express = require("express");
const tourController = require("./tour.controller");

const router = express.Router();

router.get("/", tourController.getTours);
router.get("/filters/options", tourController.getTourFilters);
router.get("/schedules/:maLich", tourController.getScheduleById);
router.get("/:id/schedules", tourController.getTourSchedules);
router.get("/:id", tourController.getTourById);

module.exports = router;

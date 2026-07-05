const express = require("express");
const router = express.Router();

const controller = require("./adminSchedule.controller");
const { verifyToken } = require("../../middlewares/auth.middleware");
const { authorizeRole } = require("../../middlewares/role.middleware");

router.use(verifyToken);
router.use(authorizeRole("Admin", "Quản trị viên"));

router.get("/", controller.getSchedules);
router.post("/", controller.createSchedule);
router.get("/:id", controller.getScheduleDetail);
router.patch("/:id", controller.updateSchedule);
router.patch("/:id/status", controller.updateScheduleStatus);

module.exports = router;

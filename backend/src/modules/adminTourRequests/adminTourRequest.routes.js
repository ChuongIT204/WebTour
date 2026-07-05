const express = require("express");
const router = express.Router();

const adminTourRequestController = require("./adminTourRequest.controller");

const { verifyToken } = require("../../middlewares/auth.middleware");
const { authorizeRole } = require("../../middlewares/role.middleware");

router.use(verifyToken);
router.use(authorizeRole("Admin", "Quản trị viên"));

router.get("/", adminTourRequestController.getAllTourRequests);

router.get("/:id", adminTourRequestController.getTourRequestDetail);

router.patch("/:id/status", adminTourRequestController.updateTourRequestStatus);

router.post("/:id/create-private-tour", adminTourRequestController.createPrivateTourFromRequest);

module.exports = router;
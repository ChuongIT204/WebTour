const express = require("express");
const router = express.Router();

const tourRequestController = require("./tourRequest.controller");
const { verifyToken, requireRegisteredUser } = require("../../middlewares/auth.middleware");

router.use(verifyToken);
router.use(requireRegisteredUser);

router.post("/", tourRequestController.createTourRequest);

router.get("/my", tourRequestController.getMyTourRequests);

router.get("/my/:id", tourRequestController.getMyTourRequestDetail);

module.exports = router;

const express = require("express");
const authController = require("./auth.controller");

const router = express.Router();

router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/guest-session", authController.createGuestSession);

module.exports = router;

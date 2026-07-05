const express = require("express");
const router = express.Router();

const adminUserController = require("./adminUser.controller");

const { verifyToken } = require("../../middlewares/auth.middleware");
const { authorizeRole } = require("../../middlewares/role.middleware");

router.use(verifyToken);
router.use(authorizeRole("Admin", "Quản trị viên"));

router.get("/roles", adminUserController.getAllRoles);

router.get("/", adminUserController.getAllUsers);

router.get("/:id", adminUserController.getUserDetail);

router.patch("/:id/status", adminUserController.updateUserStatus);

router.patch("/:id/role", adminUserController.updateUserRole);

module.exports = router;
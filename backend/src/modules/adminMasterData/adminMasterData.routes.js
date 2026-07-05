const express = require("express");
const router = express.Router();

const controller = require("./adminMasterData.controller");
const { verifyToken } = require("../../middlewares/auth.middleware");
const { authorizeRole } = require("../../middlewares/role.middleware");

router.use(verifyToken);
router.use(authorizeRole("Admin", "Quản trị viên"));

router.get("/categories", controller.getCategories);
router.post("/categories", controller.createCategory);
router.patch("/categories/:id", controller.updateCategory);
router.delete("/categories/:id", controller.deleteCategory);

router.get("/regions", controller.getRegions);
router.post("/regions", controller.createRegion);
router.patch("/regions/:id", controller.updateRegion);
router.delete("/regions/:id", controller.deleteRegion);

router.get("/destinations", controller.getDestinations);
router.post("/destinations", controller.createDestination);
router.patch("/destinations/:id", controller.updateDestination);
router.delete("/destinations/:id", controller.deleteDestination);

module.exports = router;

const express = require("express");

const { getAdminOverview, getAllUsers, getUserDetails, getDatabaseStats } = require("../controllers/adminController");
const { protect, requireAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/overview", protect, requireAdmin, getAdminOverview);
router.get("/users", protect, requireAdmin, getAllUsers);
router.get("/users/:userId", protect, requireAdmin, getUserDetails);
router.get("/database-stats", protect, requireAdmin, getDatabaseStats);

module.exports = router;

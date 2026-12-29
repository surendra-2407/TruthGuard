const express = require("express");
const { protect, requireAdmin: admin } = require("../middleware/authMiddleware");
const {
  submitUtr,
  getPendingPayments,
  approvePayment,
  rejectPayment
} = require("../controllers/paymentController");

const router = express.Router();

// User routes
router.post("/verify-upi", protect, submitUtr);

// Admin routes
router.get("/admin/pending", protect, admin, getPendingPayments);
router.post("/admin/:id/approve", protect, admin, approvePayment);
router.post("/admin/:id/reject", protect, admin, rejectPayment);

module.exports = router;

const Payment = require("../models/Payment");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const { sendUtrSubmittedAdminAlert, sendProActivatedEmail, sendUtrRejectedEmail } = require("../services/emailService");

// @desc    Submit UTR for Pro Upgrade
// @route   POST /api/payments/verify-upi
// @access  Private
const submitUtr = asyncHandler(async (req, res) => {
  const { utrNumber } = req.body;

  if (!utrNumber || utrNumber.length !== 12) {
    res.status(400);
    throw new Error("Please provide a valid 12-digit UTR number");
  }

  // Check if they already have a pending payment
  const existingPending = await Payment.findOne({
    user: req.user._id,
    status: "pending"
  });

  if (existingPending) {
    res.status(400);
    throw new Error("You already have a pending payment being verified");
  }

  const payment = await Payment.create({
    user: req.user._id,
    utrNumber,
    amount: 99,
    status: "pending"
  });

  // Notify admin
  if (typeof sendUtrSubmittedAdminAlert === 'function') {
    sendUtrSubmittedAdminAlert(req.user, utrNumber).catch(console.error);
  }

  res.status(201).json({
    message: "Payment submitted successfully. It will be verified shortly.",
    payment
  });
});

// @desc    Get all pending payments
// @route   GET /api/payments/admin/pending
// @access  Private/Admin
const getPendingPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ status: "pending" })
    .populate("user", "name email role")
    .sort("-createdAt");

  res.json(payments);
});

// @desc    Approve a payment
// @route   POST /api/payments/admin/:id/approve
// @access  Private/Admin
const approvePayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id).populate("user");

  if (!payment) {
    res.status(404);
    throw new Error("Payment not found");
  }

  if (payment.status !== "pending") {
    res.status(400);
    throw new Error("Payment is already processed");
  }

  payment.status = "approved";
  payment.reviewedBy = req.user._id;
  payment.reviewedAt = Date.now();
  await payment.save();

  // Upgrade user role to pro
  const user = await User.findById(payment.user._id);
  user.role = "pro";
  await user.save();

  // Send success email
  if (typeof sendProActivatedEmail === 'function') {
    sendProActivatedEmail(user.email, user.name).catch(console.error);
  }

  res.json({ message: "Payment approved and user upgraded to Pro" });
});

// @desc    Reject a payment
// @route   POST /api/payments/admin/:id/reject
// @access  Private/Admin
const rejectPayment = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const payment = await Payment.findById(req.params.id).populate("user");

  if (!payment) {
    res.status(404);
    throw new Error("Payment not found");
  }

  if (payment.status !== "pending") {
    res.status(400);
    throw new Error("Payment is already processed");
  }

  payment.status = "rejected";
  payment.reviewedBy = req.user._id;
  payment.reviewedAt = Date.now();
  payment.notes = reason || "Invalid UTR or payment not received.";
  await payment.save();

  // Send rejection email
  const user = await User.findById(payment.user._id);
  if (typeof sendUtrRejectedEmail === 'function') {
    sendUtrRejectedEmail(user.email, user.name, payment.notes).catch(console.error);
  }

  res.json({ message: "Payment rejected" });
});

module.exports = {
  submitUtr,
  getPendingPayments,
  approvePayment,
  rejectPayment
};

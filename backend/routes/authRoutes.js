const express = require("express");

const { sendVerificationCode, register, login, adminLogin, googleLogin } = require("../controllers/authController");

const router = express.Router();

router.post("/send-code", sendVerificationCode);
router.post("/register", register);
router.post("/login", login);
router.post("/google", googleLogin);
router.post("/admin/login", adminLogin);

module.exports = router;

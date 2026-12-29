const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const { OAuth2Client } = require("google-auth-library");

const EmailVerificationCode = require("../models/EmailVerificationCode");
const User = require("../models/User");
const { 
  sendSignupCode, 
  sendWelcomeEmail, 
  sendAdminNewUserAlert, 
  sendLoginAlertEmail 
} = require("../services/emailService");
const { syncUserProfile, isSupabaseEnabled } = require("../services/supabaseService");
const asyncHandler = require("../utils/asyncHandler");
const { signToken } = require("../utils/jwt");

const googleClient = process.env.GOOGLE_CLIENT_ID
  ? new OAuth2Client(process.env.GOOGLE_CLIENT_ID)
  : null;

function normalizeEmail(email = "") {
  return String(email).trim().toLowerCase();
}

function generateCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function buildNameFromEmail(email = "") {
  const localPart = email.split("@")[0] || "truthguard-user";
  return localPart.replace(/[._-]+/g, " ").trim() || "truthguard-user";
}

function randomPassword() {
  return crypto.randomBytes(24).toString("hex");
}

function sessionPayload(user) {
  return {
    token: signToken(user),
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role || "user",
      provider: user.provider || "credentials",
      avatarUrl: user.avatarUrl || "",
      googleId: user.googleId || ""
    }
  };
}

async function ensureAdminUser(adminEmail) {
  const email = normalizeEmail(adminEmail);
  const adminPassword = String(process.env.ADMIN_PASSWORD || "");

  if (!email || !adminPassword) {
    return null;
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);
  let adminUser = await User.findOne({ email });

  if (!adminUser) {
    adminUser = await User.create({
      name: "TruthGuard Admin",
      email,
      password: passwordHash,
      provider: "credentials",
      avatarUrl: "",
      googleId: "",
      role: "admin"
    });
  } else {
    let changed = false;

    if (adminUser.role !== "admin") {
      adminUser.role = "admin";
      changed = true;
    }

    const passwordMatches = await bcrypt.compare(adminPassword, adminUser.password);

    if (!passwordMatches) {
      adminUser.password = passwordHash;
      changed = true;
    }

    if (changed) {
      await adminUser.save();
    }
  }

  // Sync to Supabase if enabled
  if (isSupabaseEnabled()) {
    try {
      await syncUserProfile(adminUser);
    } catch (syncError) {
      console.warn('Supabase sync failed for admin:', syncError.message);
    }
  }
  return adminUser;
}

const sendVerificationCode = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);

  if (!email) {
    res.status(400);
    throw new Error("Email is required");
  }

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    res.status(409);
    throw new Error("An account with that email already exists");
  }

  const existingCode = await EmailVerificationCode.findOne({
    email,
    purpose: "signup"
  });

  if (existingCode && Date.now() - new Date(existingCode.sentAt).getTime() < 60 * 1000) {
    res.status(429);
    throw new Error("Please wait a minute before requesting another code");
  }

  const code = generateCode();
  const codeHash = await bcrypt.hash(code, 10);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await EmailVerificationCode.findOneAndUpdate(
    { email, purpose: "signup" },
    {
      email,
      purpose: "signup",
      codeHash,
      expiresAt,
      sentAt: new Date()
    },
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true
    }
  );

  await sendSignupCode(email, code);

  res.status(200).json({
    message: "Verification code sent",
    expiresInMinutes: 10
  });
});

const register = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password || "");
  const verificationCode = String(req.body.verificationCode || "").trim();
  const name = String(req.body.name || "").trim() || buildNameFromEmail(email);

  if (!name || !email || !password || !verificationCode) {
    res.status(400);
    throw new Error("Name, email, password, and verification code are required");
  }

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    res.status(409);
    throw new Error("An account with that email already exists");
  }

  const storedCode = await EmailVerificationCode.findOne({
    email,
    purpose: "signup"
  });

  if (!storedCode || storedCode.expiresAt.getTime() < Date.now()) {
    res.status(400);
    throw new Error("Verification code expired. Please request a new one.");
  }

  const isCodeValid = await bcrypt.compare(verificationCode, storedCode.codeHash);

  if (!isCodeValid) {
    res.status(400);
    throw new Error("Invalid verification code");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    email,
    password: passwordHash,
    provider: "credentials",
    avatarUrl: "",
    googleId: "",
    role: "user"
  });

  await EmailVerificationCode.deleteOne({
    email,
    purpose: "signup"
  });

  // Sync to Supabase if enabled
  if (isSupabaseEnabled()) {
    try {
      await syncUserProfile(user);
    } catch (syncError) {
      console.warn('Supabase sync failed, but registration succeeded:', syncError.message);
    }
  }

  // Send Emails (fire and forget)
  sendWelcomeEmail(user.email, user.name).catch(console.error);
  sendAdminNewUserAlert(user).catch(console.error);

  res.status(201).json(sessionPayload(user));
});

const login = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password || "");

  if (!email || !password) {
    res.status(400);
    throw new Error("Email and password are required");
  }

  const user = await User.findOne({ email });

  if (!user) {
    res.status(401);
    throw new Error("Invalid credentials");
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    res.status(401);
    throw new Error("Invalid credentials");
  }

  // Fire and forget login alert
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
  const userAgent = req.headers['user-agent'];
  sendLoginAlertEmail(user.email, user.name, {
    ip,
    userAgent,
    time: new Date().toLocaleString()
  }).catch(console.error);

  res.json(sessionPayload(user));
});

const googleLogin = asyncHandler(async (req, res) => {
  const credential = String(req.body.credential || "").trim();

  if (!credential) {
    res.status(400);
    throw new Error("Google credential is required");
  }

  if (!googleClient || !process.env.GOOGLE_CLIENT_ID) {
    res.status(503);
    throw new Error("Google sign-in is not configured on the backend");
  }

  let ticket;

  try {
    ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID
    });
  } catch (_error) {
    res.status(401);
    throw new Error("Invalid Google sign-in token");
  }

  const payload = ticket.getPayload();
  const googleId = String(payload?.sub || "");
  const email = normalizeEmail(payload?.email || "");
  const name = String(payload?.name || buildNameFromEmail(email)).trim();
  const avatarUrl = String(payload?.picture || "").trim();
  const emailVerified = Boolean(payload?.email_verified);

  if (!googleId || !email || !emailVerified) {
    res.status(401);
    throw new Error("Google account email could not be verified");
  }

  let user = await User.findOne({
    $or: [{ googleId }, { email }]
  });

  if (!user) {
    const passwordHash = await bcrypt.hash(randomPassword(), 12);
    user = await User.create({
      name,
      email,
      password: passwordHash,
      provider: "google",
      avatarUrl,
      googleId,
      role: "user"
    });

    // Fire and forget emails for new user
    sendWelcomeEmail(user.email, user.name).catch(console.error);
    sendAdminNewUserAlert(user).catch(console.error);
  } else {
    user.name = name || user.name;
    user.email = email;
    user.provider = "google";
    user.avatarUrl = avatarUrl;
    user.googleId = googleId;
    await user.save();
  }

  // Sync to Supabase if enabled
  if (isSupabaseEnabled()) {
    try {
      await syncUserProfile(user);
    } catch (syncError) {
      console.warn('Supabase sync failed, but login succeeded:', syncError.message);
    }
  }

  res.json(sessionPayload(user));
});

const adminLogin = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password || "");
  const adminEmail = normalizeEmail(process.env.ADMIN_EMAIL);
  const adminPassword = String(process.env.ADMIN_PASSWORD || "");

  if (!email || !password) {
    res.status(400);
    throw new Error("Email and password are required");
  }

  let adminUser = null;

  if (adminEmail && adminPassword && email === adminEmail) {
    if (password !== adminPassword) {
      res.status(401);
      throw new Error("Invalid admin credentials");
    }

    adminUser = await ensureAdminUser(adminEmail);
  } else {
    adminUser = await User.findOne({ email, role: "admin" });

    if (!adminUser) {
      res.status(403);
      throw new Error("Admin access is not enabled for this account");
    }

    const isPasswordValid = await bcrypt.compare(password, adminUser.password);

    if (!isPasswordValid) {
      res.status(401);
      throw new Error("Invalid admin credentials");
    }
  }

  if (!adminUser || adminUser.role !== "admin") {
    res.status(403);
    throw new Error("Admin access is not enabled");
  }

  res.json(sessionPayload(adminUser));
});

module.exports = {
  sendVerificationCode,
  register,
  login,
  adminLogin,
  googleLogin
};

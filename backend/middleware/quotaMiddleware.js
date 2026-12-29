const AnalysisResult = require("../models/AnalysisResult");
const { sendQuotaWarningEmail } = require("../services/emailService");

// The maximum number of free analyses a user can perform per day
const DAILY_FREE_LIMIT = 3;

/**
 * Middleware to check if the user has exceeded their daily analysis limit.
 * This protects expensive API quotas (Gemini, NewsAPI, Cloudinary).
 */
const checkDailyQuota = async (req, res, next) => {
  try {
    // Admins and Pro users bypass the quota limit
    if (req.user && (req.user.role === "admin" || req.user.role === "pro")) {
      return next();
    }

    // Determine the start of the current day (midnight)
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    // Count how many analyses this user has performed today
    const countToday = await AnalysisResult.countDocuments({
      user: req.user._id,
      createdAt: { $gte: startOfDay }
    });

    if (countToday >= DAILY_FREE_LIMIT) {
      // Fire and forget email warning
      const resetTime = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000).toLocaleTimeString();
      sendQuotaWarningEmail(req.user.email, req.user.name, {
        used: countToday,
        limit: DAILY_FREE_LIMIT,
        resetTime
      }).catch(console.error);

      return res.status(429).json({
        message: `You have reached your daily limit of ${DAILY_FREE_LIMIT} free analyses.`,
        limitReched: true,
        resetTime
      });
    }

    // Attach current count to the request so controllers know how many are left
    req.quotaUsed = countToday;
    next();
  } catch (error) {
    console.error("Quota check failed:", error);
    // If DB check fails, let them pass so we don't block legit users on DB glitch
    next();
  }
};

module.exports = {
  checkDailyQuota,
  DAILY_FREE_LIMIT
};

const express = require("express");

const { analyzeNews } = require("../controllers/analysisController");
const { analyzeVideo } = require("../controllers/videoAnalysisController");
const { analyzeAudio } = require("../controllers/audioAnalysisController");
const { getHistory, getArticleDetails } = require("../controllers/historyController");
const { getJob } = require("../controllers/queueController");
const { getCacheStats, clearCache } = require("../controllers/cacheController");
const { protect } = require("../middleware/authMiddleware");
const { analysisLimiter } = require("../middleware/rateLimiter");
const { checkDailyQuota } = require("../middleware/quotaMiddleware");

const router = express.Router();

router.post("/analyze", protect, checkDailyQuota, analysisLimiter, analyzeNews);
router.post("/analyze/video", protect, checkDailyQuota, analysisLimiter, analyzeVideo);
router.post("/analyze/audio", protect, checkDailyQuota, analysisLimiter, analyzeAudio);
router.get("/history", protect, getHistory);
router.get("/article/:id", protect, getArticleDetails);
router.get("/jobs/:jobId", protect, getJob);
router.get("/cache/stats", protect, getCacheStats);
router.delete("/cache/clear", protect, clearCache);

module.exports = router;



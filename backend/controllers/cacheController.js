const AnalysisResult = require("../models/AnalysisResult");
const Article = require("../models/Article");
const { CACHE_TTL_MS } = require("../services/cacheService");

/**
 * GET /api/cache/stats
 * Returns cache hit statistics and quota savings info.
 */
const getCacheStats = async (req, res) => {
  try {
    const cutoff = new Date(Date.now() - CACHE_TTL_MS);
    const now = new Date();

    // Total analyses in the last 24h
    const totalRecent = await AnalysisResult.countDocuments({ createdAt: { $gte: cutoff } });

    // Count by inputType
    const byType = await AnalysisResult.aggregate([
      { $match: { createdAt: { $gte: cutoff } } },
      { $group: { _id: "$inputType", count: { $sum: 1 } } }
    ]);

    // Count articles with contentHash (cacheable)
    const cacheableArticles = await Article.countDocuments({
      contentHash: { $exists: true, $ne: null },
      createdAt: { $gte: cutoff }
    });

    // Estimated API calls saved: for each duplicate URL, we save ~4 API calls
    // (Gemini + FactCheck + NewsAPI + SourceReputation)
    const totalArticles = await Article.countDocuments({ createdAt: { $gte: cutoff } });
    const duplicates = Math.max(0, totalArticles - cacheableArticles);
    const estimatedApiCallsSaved = duplicates * 4;

    res.json({
      status: "ok",
      window: "last 24 hours",
      totalAnalyses: totalRecent,
      cacheableArticles,
      estimatedApiCallsSaved,
      byInputType: byType.reduce((acc, t) => ({ ...acc, [t._id]: t.count }), {}),
      cacheTtlHours: CACHE_TTL_MS / 1000 / 3600,
      tips: [
        "Each cached result saves ~4 API calls (Gemini, FactCheck, NewsAPI, Source reputation)",
        "Video URL cache: same YouTube/TikTok link analyzed twice = 0 extra API calls",
        "Text similarity cache: 85%+ similar articles return instantly"
      ]
    });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch cache stats", error: err.message });
  }
};

/**
 * DELETE /api/cache/clear (Admin only)
 * Clears contentHash from all articles to force fresh analysis.
 */
const clearCache = async (req, res) => {
  try {
    const result = await Article.updateMany(
      { contentHash: { $exists: true } },
      { $unset: { contentHash: "" } }
    );
    res.json({
      message: "Cache cleared successfully",
      articlesUpdated: result.modifiedCount
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to clear cache", error: err.message });
  }
};

module.exports = { getCacheStats, clearCache };

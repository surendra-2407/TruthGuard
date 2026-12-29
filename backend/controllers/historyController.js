const mongoose = require("mongoose");

const AnalysisResult = require("../models/AnalysisResult");
const asyncHandler = require("../utils/asyncHandler");

function buildSummary(items) {
  const byVerdict = items.reduce(
    (acc, item) => {
      acc[item.verdict] += 1;
      return acc;
    },
    {
      Real: 0,
      Fake: 0,
      Misleading: 0
    }
  );

  const trendMap = items.reduce((acc, item) => {
    const day = new Date(item.analysisDate).toISOString().slice(0, 10);

    if (!acc[day]) {
      acc[day] = {
        date: day,
        count: 0,
        averageScore: 0
      };
    }

    acc[day].count += 1;
    acc[day].averageScore += item.credibilityScore;
    return acc;
  }, {});

  const trends = Object.values(trendMap)
    .map((item) => ({
      date: item.date,
      count: item.count,
      averageScore: Math.round(item.averageScore / item.count)
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const averageScore =
    items.length > 0
      ? Math.round(items.reduce((sum, item) => sum + item.credibilityScore, 0) / items.length)
      : 0;

  return {
    counts: byVerdict,
    averageScore,
    trends
  };
}

const getHistory = asyncHandler(async (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503);
    throw new Error("Database is not connected. Configure MongoDB Atlas before requesting history.");
  }

  const items = await AnalysisResult.find({ user: req.user._id })
    .populate("article")
    .sort({ analysisDate: -1 })
    .lean();

  res.json({
    items: items.map((item) => ({
      id: item._id,
      inputType: item.inputType,
      verdict: item.verdict,
      credibilityScore: item.credibilityScore,
      explanation: item.explanation,
      analysisDate: item.analysisDate,
      article: {
        id: item.article?._id,
        title: item.article?.title || "Untitled submission",
        sourceUrl: item.article?.sourceUrl || "",
        sourceDomain: item.article?.sourceDomain || ""
      },
      aiPrediction: item.aiPrediction,
      sourceReputation: item.sourceReputationSnapshot
    })),
    summary: buildSummary(items)
  });
});

const getArticleDetails = asyncHandler(async (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503);
    throw new Error("Database is not connected. Configure MongoDB Atlas before requesting details.");
  }

  const item = await AnalysisResult.findOne({
    _id: req.params.id,
    user: req.user._id
  })
    .populate("article")
    .lean();

  if (!item) {
    res.status(404);
    throw new Error("Analysis report not found");
  }

  res.json({
    id: item._id,
    inputType: item.inputType,
    verdict: item.verdict,
    credibilityScore: item.credibilityScore,
    explanation: item.explanation,
    analysisDate: item.analysisDate,
    article: item.article,
    aiPrediction: item.aiPrediction,
    factChecks: item.factChecks,
    newsMatches: item.newsMatches,
    scoreBreakdown: item.scoreBreakdown,
    sourceReputation: item.sourceReputationSnapshot,
    verificationQuery: item.verificationQuery
  });
});

module.exports = {
  getHistory,
  getArticleDetails
};

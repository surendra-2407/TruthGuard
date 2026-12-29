const crypto = require("crypto");
const AnalysisResult = require("../models/AnalysisResult");
const Article = require("../models/Article");

// ─── Config ───────────────────────────────────────────────────────────────────
// Max age of a cached result (24 hours). After this, a fresh API call is made.
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

// Minimum text similarity ratio to consider a hit (0.0 - 1.0)
const SIMILARITY_THRESHOLD = 0.85;

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Generate a deterministic fingerprint hash from a text or URL.
 * Used for fast exact-match lookups.
 * Supports text, sourceUrl, videoUrl, or audioFileName.
 */
function buildFingerprint(rawText = "", sourceUrl = "", extra = "") {
  const normalized = (rawText.trim() + sourceUrl.trim() + extra.trim())
    .toLowerCase()
    .replace(/\s+/g, " ")
    .slice(0, 3000); // cap to avoid huge hash inputs
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

/**
 * Fast character-level similarity (Dice coefficient on bigrams).
 * Much cheaper than full NLP for a cache hit check.
 */
function diceCoefficient(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;

  const getBigrams = (str) => {
    const bigrams = new Set();
    for (let i = 0; i < str.length - 1; i++) {
      bigrams.add(str.substring(i, i + 2));
    }
    return bigrams;
  };

  const aBigrams = getBigrams(a.toLowerCase().slice(0, 500));
  const bBigrams = getBigrams(b.toLowerCase().slice(0, 500));
  
  let intersection = 0;
  for (const bigram of aBigrams) {
    if (bBigrams.has(bigram)) intersection++;
  }

  return (2 * intersection) / (aBigrams.size + bBigrams.size);
}

// ─── Main cache lookup ────────────────────────────────────────────────────────

/**
 * Look for an existing analysis result that matches the current request.
 * Strategy:
 *   1. Exact fingerprint match (hash of normalized text+url) → instant hit
 *   2. URL-based match (same sourceUrl analyzed recently)
 *   3. Fuzzy text similarity match (dice coefficient > 85%)
 *
 * Returns the cached AnalysisResult document (populated) or null.
 */
async function findCachedResult(rawText = "", sourceUrl = "", inputType = "text") {
  try {
    const cutoff = new Date(Date.now() - CACHE_TTL_MS);
    const fingerprint = buildFingerprint(rawText, sourceUrl);

    // ── Strategy 1: Exact fingerprint match ──
    const exactArticle = await Article.findOne({
      contentHash: fingerprint,
      createdAt: { $gte: cutoff }
    }).lean();

    if (exactArticle) {
      const cached = await AnalysisResult.findOne({
        article: exactArticle._id,
        inputType,
        createdAt: { $gte: cutoff }
      }).lean();

      if (cached) {
        console.log(`[Cache] EXACT HIT for fingerprint ${fingerprint.slice(0, 8)}...`);
        return { result: cached, article: exactArticle, cacheHit: "exact" };
      }
    }

    // ── Strategy 2: URL match (same URL, fresh result) ──
    if (sourceUrl && sourceUrl.length > 10) {
      const urlArticle = await Article.findOne({
        sourceUrl,
        createdAt: { $gte: cutoff }
      }).sort({ createdAt: -1 }).lean();

      if (urlArticle) {
        const cached = await AnalysisResult.findOne({
          article: urlArticle._id,
          inputType,
          createdAt: { $gte: cutoff }
        }).lean();

        if (cached) {
          console.log(`[Cache] URL HIT for: ${sourceUrl}`);
          return { result: cached, article: urlArticle, cacheHit: "url" };
        }
      }
    }

    // ── Strategy 3: Fuzzy text similarity ──
    if (rawText && rawText.length > 100) {
      // Only search recent articles of the same type to keep it fast
      const recentArticles = await Article.find({
        createdAt: { $gte: cutoff }
      }).select("_id rawText sourceUrl").limit(200).lean();

      for (const article of recentArticles) {
        const similarity = diceCoefficient(rawText, article.rawText || "");
        if (similarity >= SIMILARITY_THRESHOLD) {
          const cached = await AnalysisResult.findOne({
            article: article._id,
            inputType,
            createdAt: { $gte: cutoff }
          }).lean();

          if (cached) {
            console.log(`[Cache] FUZZY HIT (similarity: ${(similarity * 100).toFixed(1)}%) for article ${article._id}`);
            return { result: cached, article, cacheHit: "fuzzy", similarity };
          }
        }
      }
    }

    return null;
  } catch (err) {
    // Cache failures should NEVER block the analysis pipeline
    console.warn("[Cache] Lookup error (proceeding without cache):", err.message);
    return null;
  }
}

/**
 * Format a cached result into the same response shape as a fresh analysis.
 */
function formatCachedResponse(cached, article, cacheInfo) {
  return {
    id: cached._id,
    inputType: cached.inputType,
    fromCache: true,
    cacheHit: cacheInfo.cacheHit,
    cachedAt: cached.createdAt,
    article: {
      id: article._id,
      title: article.title,
      sourceUrl: article.sourceUrl,
      sourceDomain: article.sourceDomain,
      contentSnippet: article.contentSnippet
    },
    verdict: cached.verdict,
    credibilityScore: cached.credibilityScore,
    explanation: cached.explanation,
    aiPrediction: cached.aiPrediction,
    factChecks: cached.factChecks,
    newsMatches: cached.newsMatches,
    scoreBreakdown: cached.scoreBreakdown,
    sourceReputation: cached.sourceReputationSnapshot,
    videoAnalysis: cached.videoAnalysis,
    audioAnalysis: cached.audioAnalysis,
    suspiciousSegments: cached.suspiciousSegments,
    analysisDate: cached.analysisDate,
    verificationQuery: cached.verificationQuery
  };
}

module.exports = {
  findCachedResult,
  formatCachedResponse,
  buildFingerprint,
  CACHE_TTL_MS
};

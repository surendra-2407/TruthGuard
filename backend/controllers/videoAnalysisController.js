const fs = require("fs/promises");
const { IncomingForm } = require("formidable");

const Article = require("../models/Article");
const AnalysisResult = require("../models/AnalysisResult");
const asyncHandler = require("../utils/asyncHandler");
const { enqueueJob } = require("../services/asyncQueue");
const { extractDomain, extractVerificationQuery, getSnippet } = require("../utils/contentHelpers");
const { analyzeVideoFile, analyzeVideoUrl, detectPlatform } = require("../services/videoAnalysisService");
const { analyzeWithGemini } = require("../services/geminiService");
const { searchFactChecks } = require("../services/factCheckService");
const { searchCoverage } = require("../services/newsService");
const { assessSourceReputation } = require("../services/sourceReputationService");
const { calculateCredibility } = require("../services/scoringService");
const { syncArticleRecord, syncAnalysisResultRecord, syncUserProfile, isSupabaseEnabled } = require("../services/supabaseService");
const { uploadVideoBuffer, deleteCloudinaryFile, isCloudinaryEnabled } = require("../services/cloudinaryService");
const { findCachedResult, formatCachedResponse, buildFingerprint } = require("../services/cacheService");
const { sendAnalysisCompleteEmail, sendHighRiskAlertEmail } = require("../services/emailService");

// ─── Helpers ──────────────────────────────────────────────────────────────────

function parseMultipart(req) {
  return new Promise((resolve, reject) => {
    const form = new IncomingForm({
      multiples: false,
      keepExtensions: true,
      maxFileSize: 50 * 1024 * 1024  // 50 MB
    });
    form.parse(req, (err, fields, files) => {
      if (err) return reject(err);
      resolve({ fields, files });
    });
  });
}

function getValue(input) {
  return Array.isArray(input) ? input[0] : input;
}

const VIDEO_EXTENSIONS = [
  ".mp4", ".mov", ".avi", ".mkv", ".webm", ".flv", ".wmv",
  ".m4v", ".3gp", ".ts", ".mpeg", ".mpg", ".ogv"
];

function isVideoFile(mimeType = "", fileName = "") {
  return (
    mimeType.startsWith("video/") ||
    VIDEO_EXTENSIONS.some(ext => fileName.toLowerCase().endsWith(ext))
  );
}

// ─── Controller ───────────────────────────────────────────────────────────────

const analyzeVideo = asyncHandler(async (req, res) => {
  const { fields, files } = await parseMultipart(req);

  const videoUrl = String(getValue(fields.videoUrl) || "").trim();
  const titleHint = String(getValue(fields.title) || "").trim();

  let inputType = "video";

  if (!videoUrl && !files.file) {
    res.status(400);
    throw new Error("Please upload a video file or provide a video URL");
  }

  // Preserve user context
  const user = req.user;

  // ─── Smart Cache Lookup ───────────────────────────────────────────────────
  // For video URLs: check if this exact URL was already analyzed recently.
  // This saves 100% of API quota for re-submitted viral/popular videos.
  if (videoUrl) {
    const cached = await findCachedResult("", videoUrl, "video");
    if (cached) {
      console.log(`[Cache] VIDEO URL HIT - returning cached result for: ${videoUrl}`);
      return res.status(200).json({
        ...formatCachedResponse(cached.result, cached.article, cached),
        message: "Results from cache (this video was recently analyzed)"
      });
    }
  }
  // ─────────────────────────────────────────────────────────────────────────

  // Enqueue the heavy processing job
  const jobId = enqueueJob(async () => {
    let videoAnalysis;
    let sourceUrl = "";
    let rawText = "";
    let title = titleHint || "Video Submission";

    if (videoUrl) {
      // ── URL mode ──
      const platform = detectPlatform(videoUrl);
      console.log(`Analyzing ${platform} video URL:`, videoUrl);
      sourceUrl = videoUrl;
      title = titleHint || `${platform} Video`;

      videoAnalysis = await analyzeVideoUrl(videoUrl, titleHint);

      rawText = [
        videoAnalysis.transcript,
        ...(videoAnalysis.extractedClaims || []),
        videoAnalysis.summary
      ].filter(Boolean).join("\n\n") ||
        `${platform} video submitted for analysis. URL: ${videoUrl}. Title: ${title}`;

    } else if (files.file) {
      // ── File upload mode ──
      const file = Array.isArray(files.file) ? files.file[0] : files.file;
      const mimeType = file.mimetype || "video/mp4";
      const fileName = file.originalFilename || "video";

      if (!isVideoFile(mimeType, fileName)) {
        throw new Error("Please upload a valid video file (mp4, mov, avi, mkv, webm, etc.)");
      }

      console.log("Analyzing uploaded video file:", fileName, mimeType);
      title = titleHint || fileName;

      const buffer = await fs.readFile(file.filepath);

      // ── Upload to Cloudinary if enabled, else analyze buffer directly ──
      if (isCloudinaryEnabled()) {
        console.log("Uploading video to Cloudinary...");
        let cloudinaryResult;
        try {
          cloudinaryResult = await uploadVideoBuffer(buffer, mimeType, title);
          sourceUrl = cloudinaryResult.url;
          console.log("Cloudinary upload success:", sourceUrl);

          // Analyze via URL (avoids massive inline base64 payload to Gemini)
          videoAnalysis = await analyzeVideoUrl(cloudinaryResult.url, title);

          // Cleanup Cloudinary after analysis to save storage quota
          deleteCloudinaryFile(cloudinaryResult.publicId, "video").catch(console.error);
        } catch (uploadErr) {
          console.warn("Cloudinary upload failed, falling back to buffer analysis:", uploadErr.message);
          videoAnalysis = await analyzeVideoFile(buffer, mimeType, title);
        }
      } else {
        // No Cloudinary configured — analyze buffer directly via Gemini inline data
        videoAnalysis = await analyzeVideoFile(buffer, mimeType, title);
      }

      rawText = [
        videoAnalysis.transcript,
        ...(videoAnalysis.extractedClaims || []),
        videoAnalysis.summary
      ].filter(Boolean).join("\n\n") ||
        `Uploaded video file: ${fileName}. Title: ${title}.`;

      // Clean up the local temp file after reading
      fs.unlink(file.filepath).catch(console.error);
    }

    if (!rawText.trim()) {
      rawText = `Video analysis: ${title}. Result: ${videoAnalysis.authenticityResult}. Risk: ${videoAnalysis.deepfakeRisk}.`;
    }

    const sourceDomain = extractDomain(sourceUrl);
    const verificationQuery = extractVerificationQuery(title, rawText) || title || "video misinformation";

    console.log("Running parallel fact-check + news coverage...");
    const fingerprint = buildFingerprint(rawText, sourceUrl);
    const [aiPrediction, factChecks, newsMatches, article] = await Promise.all([
      analyzeWithGemini(rawText, title, sourceUrl),
      searchFactChecks(verificationQuery),
      searchCoverage(verificationQuery),
      Article.create({
        user: user._id,
        title,
        sourceUrl,
        sourceDomain,
        rawText,
        contentSnippet: getSnippet(rawText),
        queryUsed: verificationQuery,
        contentHash: fingerprint
      })
    ]);

    const sourceReputation = await assessSourceReputation(sourceDomain, newsMatches);

    const scoring = calculateCredibility({
      aiPrediction,
      factChecks,
      newsMatches,
      sourceReputation,
      videoAnalysis
    });

    const analysisResult = await AnalysisResult.create({
      user: user._id,
      article: article._id,
      inputType,
      verdict: scoring.verdict,
      credibilityScore: scoring.credibilityScore,
      explanation: scoring.explanation,
      aiPrediction,
      factChecks,
      newsMatches,
      scoreBreakdown: scoring.scoreBreakdown,
      sourceReputationSnapshot: sourceReputation,
      verificationQuery,
      videoAnalysis,
      suspiciousSegments: videoAnalysis.suspiciousSegments || []
    });

    if (isSupabaseEnabled()) {
      Promise.all([
        syncUserProfile(user),
        syncArticleRecord(article, user._id),
        syncAnalysisResultRecord(analysisResult, article, user._id)
      ]).catch(e => console.warn("Supabase sync failed:", e.message));
    }

    // Fire and forget emails
    sendAnalysisCompleteEmail(user.email, user.name, {
      title,
      verdict: analysisResult.verdict,
      credibilityScore: analysisResult.credibilityScore,
      resultId: analysisResult._id,
      inputType: "video"
    }).catch(console.error);

    if (analysisResult.verdict === "Fake" && analysisResult.videoAnalysis?.deepfakeRisk === "High") {
      sendHighRiskAlertEmail(user.email, user.name, {
        title,
        deepfakeRisk: "High",
        resultId: analysisResult._id,
        inputType: "video"
      }).catch(console.error);
    }

    return {
      id: analysisResult._id,
      inputType: analysisResult.inputType,
      article: {
        id: article._id,
        title: article.title,
        sourceUrl: article.sourceUrl,
        sourceDomain: article.sourceDomain,
        contentSnippet: article.contentSnippet
      },
      verdict: analysisResult.verdict,
      credibilityScore: analysisResult.credibilityScore,
      explanation: analysisResult.explanation,
      aiPrediction: analysisResult.aiPrediction,
      factChecks: analysisResult.factChecks,
      newsMatches: analysisResult.newsMatches,
      scoreBreakdown: analysisResult.scoreBreakdown,
      sourceReputation: analysisResult.sourceReputationSnapshot,
      videoAnalysis: analysisResult.videoAnalysis,
      suspiciousSegments: analysisResult.suspiciousSegments,
      analysisDate: analysisResult.analysisDate,
      verificationQuery
    };
  });

  res.status(202).json({
    message: "Video analysis started",
    jobId,
    status: "processing"
  });
});

module.exports = { analyzeVideo };

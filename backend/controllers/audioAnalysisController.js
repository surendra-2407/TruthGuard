const fs = require("fs/promises");
const { IncomingForm } = require("formidable");

const Article = require("../models/Article");
const AnalysisResult = require("../models/AnalysisResult");
const asyncHandler = require("../utils/asyncHandler");
const { enqueueJob } = require("../services/asyncQueue");
const { extractDomain, extractVerificationQuery, getSnippet } = require("../utils/contentHelpers");
const { analyzeAudioFile, normalizeAudioMime } = require("../services/audioAnalysisService");
const { analyzeWithGemini } = require("../services/geminiService");
const { searchFactChecks } = require("../services/factCheckService");
const { searchCoverage } = require("../services/newsService");
const { assessSourceReputation } = require("../services/sourceReputationService");
const { calculateCredibility } = require("../services/scoringService");
const { syncArticleRecord, syncAnalysisResultRecord, syncUserProfile, isSupabaseEnabled } = require("../services/supabaseService");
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

const AUDIO_EXTENSIONS = [
  ".mp3", ".wav", ".ogg", ".m4a", ".aac", ".flac",
  ".webm", ".aiff", ".aif", ".wma", ".opus", ".amr", ".3gp"
];

function isAudioFile(mimeType = "", fileName = "") {
  return (
    mimeType.startsWith("audio/") ||
    // Some browsers report webm/mp4 for audio-only files
    (mimeType.startsWith("video/") && AUDIO_EXTENSIONS.some(ext => fileName.toLowerCase().endsWith(ext))) ||
    AUDIO_EXTENSIONS.some(ext => fileName.toLowerCase().endsWith(ext))
  );
}

// ─── Controller ───────────────────────────────────────────────────────────────

const analyzeAudio = asyncHandler(async (req, res) => {
  const { fields, files } = await parseMultipart(req);

  if (!files.file) {
    res.status(400);
    throw new Error("Please upload an audio file (mp3, wav, ogg, m4a, aac, flac, webm, aiff, etc.)");
  }

  const file = Array.isArray(files.file) ? files.file[0] : files.file;
  const mimeType = file.mimetype || "audio/mp3";
  const fileName = file.originalFilename || "audio";
  const titleHint = String(getValue(fields.title) || "").trim();

  if (!isAudioFile(mimeType, fileName)) {
    res.status(400);
    throw new Error("Unsupported file. Please upload an audio file (mp3, wav, ogg, m4a, aac, flac, etc.)");
  }

  // Pre-read file buffer BEFORE enqueuing (formidable temp file may be GC'd)
  const buffer = await fs.readFile(file.filepath);
  // Clean up temp file immediately
  fs.unlink(file.filepath).catch(console.error);

  // Preserve user context
  const user = req.user;

  // ─── Smart Cache Lookup ───────────────────────────────────────────────────
  // Audio files can't be URL-matched, but we fingerprint by title + fileSize
  // so re-uploads of the same audio file return cached results instantly.
  const audioFingerprint = buildFingerprint("", "", `${titleHint || fileName}_${buffer.length}`);
  const audioCached = await findCachedResult(audioFingerprint, "", "audio");
  if (audioCached) {
    console.log(`[Cache] AUDIO HIT - returning cached result for: ${fileName}`);
    return res.status(200).json({
      ...formatCachedResponse(audioCached.result, audioCached.article, audioCached),
      message: "Results from cache (this audio was recently analyzed)"
    });
  }
  // ─────────────────────────────────────────────────────────────────────────

  // Enqueue the heavy processing job
  const jobId = enqueueJob(async () => {
    console.log("Analyzing uploaded audio file:", fileName, mimeType);
    const title = titleHint || fileName;

    const safeMime = normalizeAudioMime(mimeType, fileName);
    const audioAnalysis = await analyzeAudioFile(buffer, safeMime, titleHint, fileName);

    // Build text for the existing misinformation pipeline
    const rawText = [
      audioAnalysis.transcript,
      ...(audioAnalysis.extractedClaims || []),
      audioAnalysis.summary
    ].filter(Boolean).join("\n\n") ||
      `Audio file submitted: ${fileName}. Result: ${audioAnalysis.authenticityResult}. Risk: ${audioAnalysis.deepfakeRisk}.`;

    const verificationQuery = extractVerificationQuery(title, rawText) || title || "audio misinformation";

    console.log("Running parallel fact-check + news coverage for audio...");
    const fingerprint = buildFingerprint(audioFingerprint, "");
    const [aiPrediction, factChecks, newsMatches, article] = await Promise.all([
      analyzeWithGemini(rawText, title, ""),
      searchFactChecks(verificationQuery),
      searchCoverage(verificationQuery),
      Article.create({
        user: user._id,
        title,
        sourceUrl: "",
        sourceDomain: "",
        rawText,
        contentSnippet: getSnippet(rawText),
        queryUsed: verificationQuery,
        contentHash: fingerprint
      })
    ]);

    const sourceReputation = await assessSourceReputation("", newsMatches);

    const scoring = calculateCredibility({
      aiPrediction,
      factChecks,
      newsMatches,
      sourceReputation,
      audioAnalysis
    });

    const analysisResult = await AnalysisResult.create({
      user: user._id,
      article: article._id,
      inputType: "audio",
      verdict: scoring.verdict,
      credibilityScore: scoring.credibilityScore,
      explanation: scoring.explanation,
      aiPrediction,
      factChecks,
      newsMatches,
      scoreBreakdown: scoring.scoreBreakdown,
      sourceReputationSnapshot: sourceReputation,
      verificationQuery,
      audioAnalysis,
      suspiciousSegments: audioAnalysis.suspiciousSegments || []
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
      inputType: "audio"
    }).catch(console.error);

    if (analysisResult.verdict === "Fake" && analysisResult.audioAnalysis?.deepfakeRisk === "High") {
      sendHighRiskAlertEmail(user.email, user.name, {
        title,
        deepfakeRisk: "High",
        resultId: analysisResult._id,
        inputType: "audio"
      }).catch(console.error);
    }

    return {
      id: analysisResult._id,
      inputType: analysisResult.inputType,
      article: {
        id: article._id,
        title: article.title,
        sourceUrl: "",
        sourceDomain: "",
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
      audioAnalysis: analysisResult.audioAnalysis,
      suspiciousSegments: analysisResult.suspiciousSegments,
      analysisDate: analysisResult.analysisDate,
      verificationQuery
    };
  });

  res.status(202).json({
    message: "Audio analysis started",
    jobId,
    status: "processing"
  });
});

module.exports = { analyzeAudio };

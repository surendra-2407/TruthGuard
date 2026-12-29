const fs = require("fs/promises");
const mongoose = require("mongoose");
const pdfParse = require("pdf-parse");
const { IncomingForm } = require("formidable");

const Article = require("../models/Article");
const AnalysisResult = require("../models/AnalysisResult");
const asyncHandler = require("../utils/asyncHandler");
const {
  extractDomain,
  extractVerificationQuery,
  getSnippet
} = require("../utils/contentHelpers");
const { extractArticleFromUrl } = require("../services/articleExtractorService");
const { analyzeWithGemini, extractTextFromVisual } = require("../services/geminiService");
const { searchFactChecks } = require("../services/factCheckService");
const { searchCoverage } = require("../services/newsService");
const { assessSourceReputation } = require("../services/sourceReputationService");
const { calculateCredibility } = require("../services/scoringService");
const { findCachedResult, formatCachedResponse, buildFingerprint } = require("../services/cacheService");
const {
  syncArticleRecord,
  syncAnalysisResultRecord,
  syncUserProfile,
  isSupabaseEnabled
} = require("../services/supabaseService");

function parseMultipart(req) {
  return new Promise((resolve, reject) => {
    const form = new IncomingForm({
      multiples: false,
      keepExtensions: true,
      maxFileSize: 10 * 1024 * 1024
    });

    form.parse(req, (error, fields, files) => {
      if (error) {
        reject(error);
        return;
      }

      resolve({ fields, files });
    });
  });
}

function getValue(input) {
  if (Array.isArray(input)) {
    return input[0];
  }

  return input;
}

async function readUploadedFile(fileInput, titleHint = "") {
  const file = Array.isArray(fileInput) ? fileInput[0] : fileInput;

  if (!file) {
    return null;
  }

  const buffer = await fs.readFile(file.filepath);
  const mimeType = file.mimetype || "";
  const normalizedName = (file.originalFilename || "").toLowerCase();
  const imageExtensions = [
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
    ".gif",
    ".bmp",
    ".tif",
    ".tiff",
    ".svg",
    ".heic",
    ".heif",
    ".avif"
  ];
  const isImageByExtension = imageExtensions.some((extension) => normalizedName.endsWith(extension));

  if (mimeType.startsWith("image/") || isImageByExtension) {
    const extracted = await extractTextFromVisual(
      buffer,
      mimeType || "image/jpeg",
      titleHint,
      file.originalFilename || "uploaded image"
    );

    return {
      text: extracted.text || "",
      fileName: file.originalFilename || "uploaded-image",
      title: extracted.title || file.originalFilename || "Uploaded image",
      inputType: "image"
    };
  }

  if (mimeType.includes("pdf") || normalizedName.endsWith(".pdf")) {
    const parsedPdf = await pdfParse(buffer);

    if ((parsedPdf.text || "").trim().length < 40) {
      const extracted = await extractTextFromVisual(
        buffer,
        "application/pdf",
        titleHint,
        file.originalFilename || "uploaded.pdf"
      );

      return {
        text: extracted.text || "",
        fileName: file.originalFilename || "uploaded.pdf",
        title: extracted.title || file.originalFilename || "Uploaded PDF",
        inputType: "file"
      };
    }

    return {
      text: parsedPdf.text || "",
      fileName: file.originalFilename || "uploaded.pdf",
      title: titleHint || file.originalFilename || "Uploaded PDF",
      inputType: "file"
    };
  }

  const textLikeFile =
    mimeType.startsWith("text/") ||
    normalizedName.endsWith(".txt") ||
    normalizedName.endsWith(".md") ||
    normalizedName.endsWith(".rtf") ||
    normalizedName.endsWith(".csv") ||
    normalizedName.endsWith(".json");

  if (textLikeFile) {
    return {
      text: buffer.toString("utf8"),
      fileName: file.originalFilename || "uploaded.txt",
      title: titleHint || file.originalFilename || "Uploaded text file",
      inputType: "file"
    };
  }

  throw new Error("Unsupported file format. Please upload text, PDF, or image files.");
}

async function resolveSubmission(req) {
  const contentType = req.headers["content-type"] || "";

  if (contentType.includes("multipart/form-data")) {
    const { fields, files } = await parseMultipart(req);
    const directText = String(getValue(fields.text) || "").trim();
    const sourceUrl = String(getValue(fields.url) || "").trim();
    const titleHint = String(getValue(fields.title) || "").trim();
    const uploaded = await readUploadedFile(files.file, titleHint);
    const urlArticle =
      sourceUrl && !directText && !uploaded?.text ? await extractArticleFromUrl(sourceUrl) : null;
    const title =
      titleHint ||
      uploaded?.title ||
      uploaded?.fileName ||
      urlArticle?.title ||
      "Untitled submission";
    const rawText = directText || uploaded?.text || urlArticle?.text || "";
    const providedSources = [directText && "text", sourceUrl && "url", uploaded?.text && uploaded?.inputType].filter(Boolean);
    const inputType =
      providedSources.length > 1 ? "mixed" : providedSources[0] || "text";

    return { rawText, sourceUrl, title, inputType };
  }

  const { text = "", url = "", title = "" } = req.body;
  const sourceUrl = String(url).trim();
  const directText = String(text).trim();
  const urlArticle = sourceUrl && !directText ? await extractArticleFromUrl(sourceUrl) : null;
  const providedSources = [directText && "text", sourceUrl && "url"].filter(Boolean);

  return {
    rawText: directText || urlArticle?.text || "",
    sourceUrl,
    title: String(title).trim() || urlArticle?.title || "Untitled submission",
    inputType: providedSources.length > 1 ? "mixed" : providedSources[0] || "url"
  };
}

const analyzeNews = asyncHandler(async (req, res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503);
    throw new Error("Database is not connected. Configure MongoDB Atlas before analyzing content.");
  }

  const pT0 = Date.now();
  
  let submission;
  try {
    submission = await resolveSubmission(req);
  } catch (submissionError) {
    res.status(400);
    throw submissionError;
  }
  
  console.log("Resolved Submission in:", Date.now() - pT0, "ms");
  let rawText = submission.rawText.trim();
  
  if (!rawText && submission.sourceUrl) {
    rawText = `URL provided but text could not be scraped: ${submission.sourceUrl}. Please analyze based on the domain URL and headline if available.`;
  }

  if (!rawText) {
    res.status(400);
    throw new Error("Please provide article text, a URL, or a supported file upload.");
  }

  const sourceDomain = extractDomain(submission.sourceUrl);
  const verificationQuery = extractVerificationQuery(submission.title, rawText) || submission.title || "latest news";

  // ─── Smart Cache Lookup ─────────────────────────────────────────────────────
  // Check if this exact (or very similar) content was already analyzed recently.
  // If yes, return the cached result immediately without spending API quota.
  const cacheHit = await findCachedResult(rawText, submission.sourceUrl, submission.inputType);
  if (cacheHit) {
    console.log(`[Cache] Serving cached result (${cacheHit.cacheHit} match) - saved API calls!`);
    return res.status(200).json(formatCachedResponse(cacheHit.result, cacheHit.article, cacheHit));
  }
  // ────────────────────────────────────────────────────────────────────────────

  console.log("Starting parallel analysis...");
  const pT1 = Date.now();
  
  const fingerprint = buildFingerprint(rawText, submission.sourceUrl);
  const [aiPrediction, factChecks, newsMatches, article] = await Promise.all([
    analyzeWithGemini(rawText, submission.title, submission.sourceUrl),
    searchFactChecks(verificationQuery),
    searchCoverage(verificationQuery),
    Article.create({
      user: req.user._id,
      title: submission.title,
      sourceUrl: submission.sourceUrl,
      sourceDomain,
      rawText,
      contentSnippet: getSnippet(rawText),
      queryUsed: verificationQuery,
      contentHash: fingerprint
    })
  ]);
  
  console.log("Parallel execution took:", Date.now() - pT1, "ms");

  const sourceReputation = await assessSourceReputation(sourceDomain, newsMatches);

  const scoring = calculateCredibility({
    aiPrediction,
    factChecks,
    newsMatches,
    sourceReputation
  });

  const analysisResult = await AnalysisResult.create({
    user: req.user._id,
    article: article._id,
    inputType: submission.inputType,
    verdict: scoring.verdict,
    credibilityScore: scoring.credibilityScore,
    explanation: scoring.explanation,
    aiPrediction,
    factChecks,
    newsMatches,
    scoreBreakdown: scoring.scoreBreakdown,
    sourceReputationSnapshot: sourceReputation,
    verificationQuery
  });

  // Sync to Supabase if enabled
  if (isSupabaseEnabled()) {
    Promise.all([
      syncUserProfile(req.user),
      syncArticleRecord(article, req.user._id),
      syncAnalysisResultRecord(analysisResult, article, req.user._id)
    ]).catch(syncError => {
      console.warn('Supabase sync failed, but analysis succeeded:', syncError.message);
    });
  }

  res.status(201).json({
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
    analysisDate: analysisResult.analysisDate,
    verificationQuery
  });
});

module.exports = {
  analyzeNews
};

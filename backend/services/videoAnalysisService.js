const { GoogleGenerativeAI } = require("@google/generative-ai");
const axios = require("axios");

// ─── Utilities ────────────────────────────────────────────────────────────────

function parseJsonSafe(text = "") {
  const trimmed = text.trim();
  try { return JSON.parse(trimmed); } catch (_) {}
  const match = trimmed.match(/\{[\s\S]*\}/);
  if (match) { try { return JSON.parse(match[0]); } catch (__) {} }
  return null;
}

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

// ─── Prompts ──────────────────────────────────────────────────────────────────

const VIDEO_DEEPFAKE_PROMPT = (title = "") => `
You are a multimodal misinformation detection expert analyzing a video for signs of manipulation, deepfake artifacts, or false claims.

Analyze this video thoroughly and return ONLY strict JSON (no markdown):
{
  "authenticityResult": "Authentic | Suspicious | Likely Manipulated",
  "deepfakeRisk": "Low | Medium | High",
  "riskScore": <integer 0-100, higher = more suspicious>,
  "reasoning": ["<signal 1>", "<signal 2>", "<signal 3>"],
  "suspiciousSegments": [
    { "timestamp": "<MM:SS>", "description": "<what was detected>" }
  ],
  "transcript": "<spoken words or captions if audible, else empty string>",
  "extractedClaims": ["<claim 1>", "<claim 2>"],
  "summary": "<1-2 sentence summary of findings>"
}

Check for:
- Facial inconsistencies, unnatural blinking, lip-sync mismatch
- Lighting/shadow inconsistencies, visual artifacts at face edges
- Synthetic or AI-generated voice patterns
- Manipulated or spliced regions
- Out-of-context footage or mislabeled clips
- Social media metadata that conflicts with content
- Any factual claims made that can be verified

${title ? `Video title/context: ${title}` : ""}
`.trim();

const VIDEO_URL_METADATA_PROMPT = (url, title, description, platform) => `
You are a multimodal misinformation analyst. A ${platform} video has been submitted for analysis.

URL: ${url}
Title: ${title || "Unknown"}
Description/Caption: ${description || "Not available"}

Based on the title, description, metadata, and any other signals you can detect:
1. Does the title or description show signs of misinformation, sensationalism, or manipulation?
2. Are there claims that conflict with known facts?
3. What is the likely authenticity and deepfake risk?

Return ONLY strict JSON (no markdown):
{
  "authenticityResult": "Authentic | Suspicious | Likely Manipulated",
  "deepfakeRisk": "Low | Medium | High",
  "riskScore": <integer 0-100>,
  "reasoning": ["<signal 1>", "<signal 2>", "<signal 3>"],
  "suspiciousSegments": [],
  "transcript": "",
  "extractedClaims": ["<claim from title/description>"],
  "summary": "<1-2 sentence summary>"
}
`.trim();

// ─── Platform detection ───────────────────────────────────────────────────────

function detectPlatform(url) {
  if (!url) return "video";
  const lower = url.toLowerCase();
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) return "YouTube";
  if (lower.includes("instagram.com")) return "Instagram";
  if (lower.includes("facebook.com") || lower.includes("fb.watch")) return "Facebook";
  if (lower.includes("twitter.com") || lower.includes("x.com")) return "Twitter/X";
  if (lower.includes("tiktok.com")) return "TikTok";
  if (lower.includes("reddit.com")) return "Reddit";
  if (lower.includes("vimeo.com")) return "Vimeo";
  return "web video";
}

// ─── Fetch social media metadata ──────────────────────────────────────────────

async function fetchUrlMetadata(url) {
  try {
    const response = await axios.get(url, {
      timeout: 10000,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; TruthGuardBot/1.0)",
        Accept: "text/html,application/xhtml+xml,*/*"
      },
      maxRedirects: 5
    });

    const html = response.data || "";
    const extract = (pattern) => {
      const match = html.match(pattern);
      return match ? match[1].replace(/&amp;/g, "&").replace(/&quot;/g, '"').trim() : "";
    };

    const title =
      extract(/property="og:title"\s+content="([^"]+)"/) ||
      extract(/name="og:title"\s+content="([^"]+)"/) ||
      extract(/<title>([^<]+)<\/title>/) ||
      extract(/property="twitter:title"\s+content="([^"]+)"/) ||
      "";

    const description =
      extract(/property="og:description"\s+content="([^"]+)"/) ||
      extract(/name="description"\s+content="([^"]+)"/) ||
      extract(/property="twitter:description"\s+content="([^"]+)"/) ||
      "";

    const thumbnailUrl =
      extract(/property="og:image"\s+content="([^"]+)"/) ||
      extract(/property="twitter:image"\s+content="([^"]+)"/) ||
      "";

    return { title, description, thumbnailUrl };
  } catch (error) {
    console.warn("Metadata fetch failed:", error.message);
    return { title: "", description: "", thumbnailUrl: "" };
  }
}

// ─── Fetch thumbnail as buffer ────────────────────────────────────────────────

async function fetchThumbnail(thumbnailUrl) {
  if (!thumbnailUrl) return null;
  try {
    const response = await axios.get(thumbnailUrl, {
      responseType: "arraybuffer",
      timeout: 8000,
      headers: { "User-Agent": "Mozilla/5.0 (compatible; TruthGuardBot/1.0)" }
    });
    return {
      buffer: Buffer.from(response.data),
      mimeType: response.headers["content-type"]?.split(";")[0] || "image/jpeg"
    };
  } catch (error) {
    console.warn("Thumbnail fetch failed:", error.message);
    return null;
  }
}

// ─── Fallback analysis ────────────────────────────────────────────────────────

function buildFallbackResult(title, url, platform) {
  const lower = (title + " " + url).toLowerCase();
  const sensational = ["shocking", "exposed", "secret", "you won't believe", "viral", "bombshell",
    "scandal", "conspiracy", "deepfake", "fake", "hoax", "leaked"].filter(w => lower.includes(w));
  const riskScore = Math.min(40 + sensational.length * 12, 82);
  const deepfakeRisk = riskScore >= 65 ? "High" : riskScore >= 45 ? "Medium" : "Low";
  const authenticityResult = riskScore >= 65 ? "Suspicious" : "Authentic";

  return {
    authenticityResult,
    deepfakeRisk,
    riskScore,
    reasoning: [
      sensational.length
        ? `Sensational terms detected in title/URL: ${sensational.slice(0, 3).join(", ")}`
        : "No obvious sensational signals in title.",
      `Platform: ${platform}. Metadata-only analysis performed.`,
      "No direct video frames were available for deep analysis."
    ],
    suspiciousSegments: [],
    transcript: "",
    extractedClaims: title ? [title] : [],
    summary: `Metadata-based analysis of this ${platform} video. ${sensational.length ? "Sensational signals detected." : "No strong manipulation signals detected from available metadata."}`
  };
}

// ─── Core analysis: video buffer via Gemini ───────────────────────────────────

async function analyzeVideoBuffer(buffer, mimeType, title) {
  const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = ai.getGenerativeModel({
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    generationConfig: { temperature: 0.2, responseMimeType: "application/json" }
  });

  const prompt = VIDEO_DEEPFAKE_PROMPT(title);
  const result = await model.generateContent([
    prompt,
    { inlineData: { mimeType, data: buffer.toString("base64") } }
  ]);

  const parsed = parseJsonSafe(result.response.text());
  if (!parsed) throw new Error("Gemini returned unparseable video analysis");

  return {
    authenticityResult: parsed.authenticityResult || "Suspicious",
    deepfakeRisk: parsed.deepfakeRisk || "Medium",
    riskScore: clamp(Number(parsed.riskScore) || 50, 0, 100),
    reasoning: Array.isArray(parsed.reasoning) ? parsed.reasoning.slice(0, 5) : [],
    suspiciousSegments: Array.isArray(parsed.suspiciousSegments) ? parsed.suspiciousSegments.slice(0, 10) : [],
    transcript: String(parsed.transcript || "").slice(0, 3000),
    extractedClaims: Array.isArray(parsed.extractedClaims) ? parsed.extractedClaims.slice(0, 6) : [],
    summary: String(parsed.summary || "")
  };
}

// ─── Core analysis: URL via metadata + thumbnail ──────────────────────────────

async function analyzeVideoByUrl(url, title, platform, meta, thumbnail) {
  const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = ai.getGenerativeModel({
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    generationConfig: { temperature: 0.2, responseMimeType: "application/json" }
  });

  const prompt = VIDEO_URL_METADATA_PROMPT(url, meta.title || title, meta.description, platform);

  let parts = [prompt];
  if (thumbnail) {
    parts.push({ inlineData: { mimeType: thumbnail.mimeType, data: thumbnail.buffer.toString("base64") } });
  }

  const result = await model.generateContent(parts);
  const parsed = parseJsonSafe(result.response.text());
  if (!parsed) throw new Error("Gemini returned unparseable URL analysis");

  return {
    authenticityResult: parsed.authenticityResult || "Suspicious",
    deepfakeRisk: parsed.deepfakeRisk || "Medium",
    riskScore: clamp(Number(parsed.riskScore) || 50, 0, 100),
    reasoning: Array.isArray(parsed.reasoning) ? parsed.reasoning.slice(0, 5) : [],
    suspiciousSegments: Array.isArray(parsed.suspiciousSegments) ? parsed.suspiciousSegments : [],
    transcript: String(parsed.transcript || ""),
    extractedClaims: Array.isArray(parsed.extractedClaims) ? parsed.extractedClaims.slice(0, 6) : [],
    summary: String(parsed.summary || "")
  };
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Analyze an uploaded video file buffer
 * @param {Buffer} buffer
 * @param {string} mimeType
 * @param {string} title
 */
async function analyzeVideoFile(buffer, mimeType, title = "") {
  if (process.env.GEMINI_API_KEY) {
    try {
      // Keep inline data ≤ 18 MB to stay within Gemini limits
      if (buffer.length <= 18 * 1024 * 1024) {
        return await analyzeVideoBuffer(buffer, mimeType || "video/mp4", title);
      }
      // For larger files, extract a description from the first chunk
      const chunk = buffer.slice(0, 12 * 1024 * 1024);
      return await analyzeVideoBuffer(chunk, mimeType || "video/mp4", title);
    } catch (error) {
      console.warn("Gemini video analysis failed:", error.message);
    }
  }
  return buildFallbackResult(title, "", "video file");
}

/**
 * Analyze a social media / web video URL
 * (YouTube, Instagram, Facebook, Twitter/X, TikTok, Vimeo, etc.)
 * @param {string} url
 * @param {string} title
 */
async function analyzeVideoUrl(url, title = "") {
  const platform = detectPlatform(url);

  if (!process.env.GEMINI_API_KEY) {
    return buildFallbackResult(title, url, platform);
  }

  // Fetch page metadata + thumbnail
  const meta = await fetchUrlMetadata(url);
  const thumbnail = meta.thumbnailUrl ? await fetchThumbnail(meta.thumbnailUrl) : null;

  try {
    return await analyzeVideoByUrl(url, title, platform, meta, thumbnail);
  } catch (error) {
    console.warn("Gemini URL video analysis failed:", error.message);
    return buildFallbackResult(meta.title || title, url, platform);
  }
}

module.exports = {
  analyzeVideoFile,
  analyzeVideoUrl,
  detectPlatform
};

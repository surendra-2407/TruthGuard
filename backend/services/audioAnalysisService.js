const { GoogleGenerativeAI } = require("@google/generative-ai");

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

const AUDIO_ANALYSIS_PROMPT = (title = "") => `
You are an audio forensics and misinformation detection expert. Analyze this audio file for:
1. Signs of synthetic or AI-generated voice (deepfake audio)
2. Voice cloning artifacts or unnatural speech patterns
3. Audio splicing or editing artifacts
4. The speech content for factual claims that may be false or misleading

Return ONLY strict JSON (no markdown, no extra text):
{
  "authenticityResult": "Authentic | Suspicious | Likely Manipulated",
  "deepfakeRisk": "Low | Medium | High",
  "riskScore": <integer 0-100, higher = more suspicious>,
  "reasoning": ["<signal 1>", "<signal 2>", "<signal 3>"],
  "suspiciousSegments": [
    { "timestamp": "<MM:SS>", "description": "<what was detected>" }
  ],
  "transcript": "<full transcription of speech>",
  "extractedClaims": ["<factual claim 1>", "<factual claim 2>"],
  "speakerCount": <number of distinct speakers>,
  "summary": "<1-2 sentence summary of findings>"
}

Detection signals to look for:
- Unnatural prosody, monotone delivery, robotic cadence
- Missing breath sounds, ambient noise inconsistencies
- Sudden audio quality changes suggesting splicing
- Words that seem copied from different recordings
- Background noise that doesn't match across segments
- AI-generated voice characteristics (perfect articulation, no hesitation)

${title ? `Audio title/context: ${title}` : ""}
`.trim();

// ─── Fallback ─────────────────────────────────────────────────────────────────

function buildFallbackAudioResult(title = "") {
  return {
    authenticityResult: "Suspicious",
    deepfakeRisk: "Medium",
    riskScore: 50,
    reasoning: [
      "Audio analysis API unavailable — heuristic mode used.",
      "No waveform-level analysis could be performed.",
      "Manual review recommended."
    ],
    suspiciousSegments: [],
    transcript: "",
    extractedClaims: title ? [title] : [],
    speakerCount: 1,
    summary: "Audio could not be fully analyzed. Manual review is recommended."
  };
}

// ─── Core analysis via Gemini ─────────────────────────────────────────────────

async function analyzeAudioBuffer(buffer, mimeType, title) {
  const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = ai.getGenerativeModel({
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    generationConfig: { temperature: 0.2, responseMimeType: "application/json" }
  });

  const prompt = AUDIO_ANALYSIS_PROMPT(title);
  const result = await model.generateContent([
    prompt,
    { inlineData: { mimeType, data: buffer.toString("base64") } }
  ]);

  const parsed = parseJsonSafe(result.response.text());
  if (!parsed) throw new Error("Gemini returned unparseable audio analysis");

  return {
    authenticityResult: parsed.authenticityResult || "Suspicious",
    deepfakeRisk: parsed.deepfakeRisk || "Medium",
    riskScore: clamp(Number(parsed.riskScore) || 50, 0, 100),
    reasoning: Array.isArray(parsed.reasoning) ? parsed.reasoning.slice(0, 5) : [],
    suspiciousSegments: Array.isArray(parsed.suspiciousSegments) ? parsed.suspiciousSegments.slice(0, 10) : [],
    transcript: String(parsed.transcript || "").slice(0, 3000),
    extractedClaims: Array.isArray(parsed.extractedClaims) ? parsed.extractedClaims.slice(0, 6) : [],
    speakerCount: Number(parsed.speakerCount) || 1,
    summary: String(parsed.summary || "")
  };
}

// ─── MIME type normalizer ─────────────────────────────────────────────────────

function normalizeAudioMime(mimeType = "", fileName = "") {
  const lower = (mimeType + fileName).toLowerCase();
  if (lower.includes("mp3") || lower.includes("mpeg")) return "audio/mp3";
  if (lower.includes("wav")) return "audio/wav";
  if (lower.includes("ogg")) return "audio/ogg";
  if (lower.includes("m4a") || lower.includes("mp4a")) return "audio/mp4";
  if (lower.includes("aac")) return "audio/aac";
  if (lower.includes("flac")) return "audio/flac";
  if (lower.includes("webm")) return "audio/webm";
  if (lower.includes("aiff") || lower.includes("aif")) return "audio/aiff";
  // Gemini safe default
  return "audio/mp3";
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Analyze an uploaded audio file buffer for synthetic speech / misinformation
 * @param {Buffer} buffer
 * @param {string} mimeType
 * @param {string} [title]
 * @param {string} [fileName]
 */
async function analyzeAudioFile(buffer, mimeType, title = "", fileName = "") {
  const safeMime = normalizeAudioMime(mimeType, fileName);

  if (process.env.GEMINI_API_KEY) {
    try {
      // Keep inline data ≤ 18 MB
      const chunk = buffer.length <= 18 * 1024 * 1024
        ? buffer
        : buffer.slice(0, 18 * 1024 * 1024);
      return await analyzeAudioBuffer(chunk, safeMime, title);
    } catch (error) {
      console.warn("Gemini audio analysis failed:", error.message);
    }
  }

  return buildFallbackAudioResult(title);
}

module.exports = {
  analyzeAudioFile,
  normalizeAudioMime
};

const Together = require("together-ai");
const Groq = require("groq-sdk");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const { extractVerificationQuery, normalizePrediction } = require("../utils/contentHelpers");

// ─── Utilities ────────────────────────────────────────────────────────────────

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function parseJsonSafely(text = "") {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch (_) {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (match) {
      try { return JSON.parse(match[0]); } catch (__) {}
    }
  }
  return null;
}

const TEXT_ANALYSIS_PROMPT = (content, title, sourceUrl) =>
  `You are TruthGuard, an AI that analyzes whether news content is Real, Fake, or Misleading.

Return ONLY strict JSON (no markdown, no extra text):
{
  "prediction": "Real | Fake | Misleading",
  "confidence": <integer 0-100>,
  "explanation": "<concise paragraph>",
  "highlightedSignals": ["<signal 1>", "<signal 2>", "<signal 3>"],
  "querySuggestion": "<short web search query for verification>"
}

Focus on: emotional manipulation, evidence quality, named sources, internal consistency, misinformation patterns.

Title: ${title || "N/A"}
Source URL: ${sourceUrl || "N/A"}
Article Content:
${content.slice(0, 12000)}`.trim();

// ─── Heuristic fallback (always works offline) ────────────────────────────────

function heuristicAnalyze(content, title = "", sourceUrl = "") {
  const lower = content.toLowerCase();

  const sensationalTerms = [
    "shocking", "secret", "they don't want you to know", "miracle",
    "guaranteed", "breaking", "viral", "exposed", "hoax", "truth about",
    "you won't believe", "mind-blowing", "scandal", "outrage", "fake news",
    "cover-up", "conspiracy", "bombshell", "explosive", "unbelievable"
  ];
  const credibilityTerms = [
    "according to", "reported by", "study", "data", "official", "agency",
    "research", "university", "reuters", "bloomberg", "department", "spokesperson",
    "confirmed", "published", "statement", "evidence", "peer-reviewed"
  ];

  const sensationalHits = sensationalTerms.filter((t) => lower.includes(t));
  const credibilityHits = credibilityTerms.filter((t) => lower.includes(t));
  const textEntropy = Math.min(15, Math.floor(content.length / 150));
  const hasLinks = /(https?:\/\/[^\s]+)/g.test(content) ? 5 : 0;

  let prediction = "Misleading";
  let confidence = 55 + textEntropy;

  if (sensationalHits.length >= 2 || (sensationalHits.length >= 1 && credibilityHits.length === 0)) {
    prediction = "Fake";
    confidence = clamp(60 + sensationalHits.length * 8 + textEntropy, 40, 95);
  } else if (credibilityHits.length >= 2 || (hasLinks && credibilityHits.length >= 1)) {
    prediction = "Real";
    confidence = clamp(55 + credibilityHits.length * 6 + textEntropy + hasLinks, 50, 92);
  } else if (content.length > 500 && sensationalHits.length === 0) {
    prediction = "Real";
    confidence = clamp(60 + textEntropy, 55, 78);
  } else {
    confidence = clamp(45 + textEntropy + credibilityHits.length * 4, 30, 65);
    prediction = "Misleading";
  }

  return {
    prediction,
    confidence,
    explanation: "TruthGuard used its offline heuristic engine to evaluate this content.",
    highlightedSignals: [
      sensationalHits.length
        ? `Sensational cues detected: ${sensationalHits.slice(0, 3).join(", ")}`
        : "No strong sensational phrasing detected.",
      credibilityHits.length
        ? `Credibility cues detected: ${credibilityHits.slice(0, 3).join(", ")}`
        : "Few direct references to evidence or official sources were detected.",
      sourceUrl ? `Source URL analyzed: ${sourceUrl}` : "No publisher URL supplied."
    ],
    model: "heuristic-fallback",
    querySuggestion: extractVerificationQuery(title, content)
  };
}

// ─── Provider: Gemini ─────────────────────────────────────────────────────────

async function analyzeWithGeminiInternal(content, title, sourceUrl) {
  const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const modelName = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const model = ai.getGenerativeModel({
    model: modelName,
    generationConfig: { temperature: 0.2, responseMimeType: "application/json" }
  });
  const result = await model.generateContent(TEXT_ANALYSIS_PROMPT(content, title, sourceUrl));
  const parsed = parseJsonSafely(result.response.text());
  if (!parsed) throw new Error("Gemini returned unparseable response");
  return {
    prediction: normalizePrediction(parsed.prediction),
    confidence: clamp(Number(parsed.confidence) || 60, 0, 100),
    explanation: parsed.explanation || "No explanation provided.",
    highlightedSignals: Array.isArray(parsed.highlightedSignals) ? parsed.highlightedSignals.slice(0, 4) : [],
    model: modelName,
    querySuggestion: parsed.querySuggestion || extractVerificationQuery(title, content) || title || "latest news"
  };
}

async function extractTextFromVisualGemini(buffer, mimeType, titleHint, fileName) {
  const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = ai.getGenerativeModel({
    model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    generationConfig: { temperature: 0.1, responseMimeType: "application/json" }
  });
  const prompt = `Extract readable news text from this image. Return JSON: {"title":"...","text":"...","summary":"..."}. Title hint: ${titleHint || "N/A"}`;
  const result = await model.generateContent([
    prompt,
    { inlineData: { mimeType, data: buffer.toString("base64") } }
  ]);
  const parsed = parseJsonSafely(result.response.text());
  if (!parsed?.text) throw new Error("Gemini vision returned empty result");
  return {
    title: String(parsed.title || titleHint || fileName || "Uploaded image").trim(),
    text: String(parsed.text || "").trim(),
    summary: String(parsed.summary || "").trim()
  };
}

// ─── Provider: Together AI ────────────────────────────────────────────────────

async function analyzeWithTogether(content, title, sourceUrl) {
  const client = new Together({ apiKey: process.env.TOGETHER_API_KEY });
  const response = await client.chat.completions.create({
    model: "meta-llama/Llama-3.3-70B-Instruct-Turbo",
    messages: [{ role: "user", content: TEXT_ANALYSIS_PROMPT(content, title, sourceUrl) }],
    temperature: 0.2,
    max_tokens: 600
  });
  const parsed = parseJsonSafely(response.choices[0].message.content);
  if (!parsed) throw new Error("Together AI returned unparseable response");
  return {
    prediction: normalizePrediction(parsed.prediction),
    confidence: clamp(Number(parsed.confidence) || 60, 0, 100),
    explanation: parsed.explanation || "No explanation provided.",
    highlightedSignals: Array.isArray(parsed.highlightedSignals) ? parsed.highlightedSignals.slice(0, 4) : [],
    model: "llama-3.3-70b",
    querySuggestion: parsed.querySuggestion || extractVerificationQuery(title, content) || title || "latest news"
  };
}

async function extractTextFromVisualTogether(buffer, mimeType, titleHint, fileName) {
  const client = new Together({ apiKey: process.env.TOGETHER_API_KEY });
  const base64Image = buffer.toString("base64");
  const dataUrl = `data:${mimeType};base64,${base64Image}`;

  const prompt = `Extract readable news text from this image. Return ONLY JSON (no markdown): {"title":"...","text":"...","summary":"..."}. Title hint: ${titleHint || "N/A"}`;

  const response = await client.chat.completions.create({
    model: "meta-llama/Llama-3.2-11B-Vision-Instruct-Turbo",
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: prompt },
          { type: "image_url", image_url: { url: dataUrl } }
        ]
      }
    ],
    temperature: 0.1,
    max_tokens: 600
  });

  const raw = response.choices[0].message.content;
  const parsed = parseJsonSafely(raw);
  const extractedText = String(parsed?.text || parsed?.summary || raw || "").trim();
  if (!extractedText || extractedText.length < 10) throw new Error("Together AI returned empty visual extraction");
  return {
    title: String(parsed?.title || titleHint || fileName || "Uploaded image").trim(),
    text: extractedText,
    summary: String(parsed?.summary || "").trim()
  };
}

// ─── Provider: Groq ───────────────────────────────────────────────────────────

async function analyzeWithGroq(content, title, sourceUrl) {
  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [{ role: "user", content: TEXT_ANALYSIS_PROMPT(content, title, sourceUrl) }],
    temperature: 0.2,
    max_tokens: 600,
    response_format: { type: "json_object" }
  });
  const parsed = parseJsonSafely(response.choices[0].message.content);
  if (!parsed) throw new Error("Groq returned unparseable response");
  return {
    prediction: normalizePrediction(parsed.prediction),
    confidence: clamp(Number(parsed.confidence) || 60, 0, 100),
    explanation: parsed.explanation || "No explanation provided.",
    highlightedSignals: Array.isArray(parsed.highlightedSignals) ? parsed.highlightedSignals.slice(0, 4) : [],
    model: "groq-llama-3.3-70b",
    querySuggestion: parsed.querySuggestion || extractVerificationQuery(title, content) || title || "latest news"
  };
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Analyze content: Gemini → Together AI → Groq → Heuristic
 */
async function analyzeWithGemini(content, title = "", sourceUrl = "") {
  if (process.env.GEMINI_API_KEY) {
    try { return await analyzeWithGeminiInternal(content, title, sourceUrl); }
    catch (e) { console.warn("Gemini failed:", e.message); }
  }

  if (process.env.TOGETHER_API_KEY) {
    try { return await analyzeWithTogether(content, title, sourceUrl); }
    catch (e) { console.warn("Together AI failed:", e.message); }
  }

  if (process.env.GROQ_API_KEY) {
    try { return await analyzeWithGroq(content, title, sourceUrl); }
    catch (e) { console.warn("Groq failed:", e.message); }
  }

  return heuristicAnalyze(content, title, sourceUrl);
}

/**
 * Extract text from image: Gemini Vision → Together Vision → filename fallback
 */
async function extractTextFromVisual(buffer, mimeType, titleHint = "", fileName = "") {
  if (process.env.GEMINI_API_KEY) {
    try { return await extractTextFromVisualGemini(buffer, mimeType, titleHint, fileName); }
    catch (e) { console.warn("Gemini vision failed:", e.message); }
  }

  if (process.env.TOGETHER_API_KEY) {
    try { return await extractTextFromVisualTogether(buffer, mimeType, titleHint, fileName); }
    catch (e) { console.warn("Together AI vision failed:", e.message); }
  }

  // Groq does not support vision — fall through to filename fallback
  console.warn("All vision APIs failed. Client-side OCR should have handled this.");
  return {
    title: titleHint || fileName || "Uploaded Image",
    text: `Image file: ${fileName}. ${titleHint ? "Context: " + titleHint : ""}`.trim(),
    summary: "No text could be extracted from this image."
  };
}

module.exports = {
  analyzeWithGemini,
  extractTextFromVisual
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function mapAiScore(aiPrediction) {
  const confidence = clamp(Number(aiPrediction?.confidence || 50), 0, 100);
  const prediction = aiPrediction?.prediction || "Misleading";

  if (prediction === "Real") {
    return 50 + confidence * 0.5;
  }

  if (prediction === "Fake") {
    return 50 - confidence * 0.5;
  }

  return 48 + (50 - Math.abs(50 - confidence)) * 0.1;
}

function mapFactCheckRating(rating = "") {
  const normalized = rating.toLowerCase();

  if (
    normalized.includes("true") ||
    normalized.includes("correct") ||
    normalized.includes("accurate")
  ) {
    return 92;
  }

  if (
    normalized.includes("false") ||
    normalized.includes("fake") ||
    normalized.includes("incorrect") ||
    normalized.includes("scam") ||
    normalized.includes("pants on fire")
  ) {
    return 12;
  }

  if (
    normalized.includes("misleading") ||
    normalized.includes("mixed") ||
    normalized.includes("partly") ||
    normalized.includes("unproven")
  ) {
    return 42;
  }

  return 50;
}

function scoreFactChecks(factChecks = []) {
  if (!factChecks.length) {
    return 50;
  }

  const average =
    factChecks.reduce((sum, item) => sum + mapFactCheckRating(item.rating), 0) / factChecks.length;

  return clamp(average, 0, 100);
}

function scoreNewsCoverage(newsMatches = []) {
  if (!newsMatches.length) {
    return 45;
  }

  const trustedCount = newsMatches.filter((item) => item.isTrusted).length;
  const ratio = trustedCount / newsMatches.length;

  return clamp(35 + trustedCount * 12 + ratio * 20, 0, 100);
}

/**
 * Convert a video authenticity/riskScore into a credibility-friendly score.
 * Higher manipulation risk → lower score.
 */
function scoreVideoAnalysis(videoAnalysis) {
  if (!videoAnalysis) return null;
  const riskScore = clamp(Number(videoAnalysis.riskScore || 50), 0, 100);
  // Invert: high risk score = low credibility
  return clamp(100 - riskScore, 0, 100);
}

/**
 * Convert an audio authenticity/riskScore into a credibility-friendly score.
 */
function scoreAudioAnalysis(audioAnalysis) {
  if (!audioAnalysis) return null;
  const riskScore = clamp(Number(audioAnalysis.riskScore || 50), 0, 100);
  return clamp(100 - riskScore, 0, 100);
}

function applyHardChecks(score, factCheckScore, factChecks = []) {
  if (factChecks.length >= 2 && factCheckScore <= 20) {
    return Math.min(score, 34);
  }

  if (factChecks.length >= 2 && factCheckScore >= 80) {
    return Math.max(score, 72);
  }

  return score;
}

function getVerdict(score) {
  if (score >= 70) {
    return "Real";
  }

  if (score <= 40) {
    return "Fake";
  }

  return "Misleading";
}

function buildNarrative({ verdict, aiPrediction, factChecks, newsMatches, sourceReputation, videoAnalysis, audioAnalysis }) {
  const factors = [];

  factors.push(
    `AI analysis leaned ${aiPrediction.prediction.toLowerCase()} with ${Math.round(
      aiPrediction.confidence
    )}% confidence.`
  );

  if (factChecks.length) {
    factors.push(`Fact-check databases returned ${factChecks.length} related review(s).`);
  } else {
    factors.push("No matching fact-check reviews were found for the extracted claim query.");
  }

  const trustedCoverage = newsMatches.filter((item) => item.isTrusted).length;
  factors.push(`${trustedCoverage} trusted news report(s) matched the topic search.`);

  if (sourceReputation.domain) {
    factors.push(
      `The source domain ${sourceReputation.domain} was rated ${sourceReputation.reputation.toLowerCase()}.`
    );
  }

  if (videoAnalysis) {
    factors.push(
      `Video analysis: ${videoAnalysis.authenticityResult}. Deepfake risk: ${videoAnalysis.deepfakeRisk}.`
    );
  }

  if (audioAnalysis) {
    factors.push(
      `Audio analysis: ${audioAnalysis.authenticityResult}. Deepfake risk: ${audioAnalysis.deepfakeRisk}.`
    );
  }

  return `TruthGuard classified this submission as ${verdict}. ${factors.join(" ")}`.trim();
}

function calculateCredibility(inputs) {
  const ai = mapAiScore(inputs.aiPrediction);
  const factCheck = scoreFactChecks(inputs.factChecks);
  const news = scoreNewsCoverage(inputs.newsMatches);
  const source = clamp(Number(inputs.sourceReputation?.score || 50), 0, 100);

  const videoScore = scoreVideoAnalysis(inputs.videoAnalysis);
  const audioScore = scoreAudioAnalysis(inputs.audioAnalysis);

  // Dynamic weights: redistribute when video/audio signals are present
  let credibilityScore;
  const scoreBreakdown = {
    ai: Math.round(ai),
    factCheck: Math.round(factCheck),
    news: Math.round(news),
    source: Math.round(source)
  };

  if (videoScore !== null && audioScore !== null) {
    // All 6 modalities
    credibilityScore = ai * 0.30 + factCheck * 0.20 + news * 0.15 + source * 0.10 +
                       videoScore * 0.15 + audioScore * 0.10;
    scoreBreakdown.videoManipulation = Math.round(videoScore);
    scoreBreakdown.audioAuthenticity = Math.round(audioScore);
  } else if (videoScore !== null) {
    // 5 modalities (video present)
    credibilityScore = ai * 0.35 + factCheck * 0.22 + news * 0.18 + source * 0.10 +
                       videoScore * 0.15;
    scoreBreakdown.videoManipulation = Math.round(videoScore);
  } else if (audioScore !== null) {
    // 5 modalities (audio present)
    credibilityScore = ai * 0.35 + factCheck * 0.22 + news * 0.18 + source * 0.10 +
                       audioScore * 0.15;
    scoreBreakdown.audioAuthenticity = Math.round(audioScore);
  } else {
    // Baseline 4 modalities
    credibilityScore = ai * 0.45 + factCheck * 0.25 + news * 0.20 + source * 0.10;
  }

  credibilityScore = applyHardChecks(credibilityScore, factCheck, inputs.factChecks);
  credibilityScore = clamp(Math.round(credibilityScore), 0, 100);

  const verdict = getVerdict(credibilityScore);
  const explanation = buildNarrative({
    verdict,
    aiPrediction: inputs.aiPrediction,
    factChecks: inputs.factChecks,
    newsMatches: inputs.newsMatches,
    sourceReputation: inputs.sourceReputation,
    videoAnalysis: inputs.videoAnalysis,
    audioAnalysis: inputs.audioAnalysis
  });

  return {
    verdict,
    credibilityScore,
    explanation,
    scoreBreakdown
  };
}

module.exports = {
  calculateCredibility
};

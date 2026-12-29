const { calculateCredibility } = require("../services/scoringService");

// ─── Helper to build a minimal input object ────────────────────────────────

function makeInput(overrides = {}) {
  return {
    aiPrediction: { prediction: "Real", confidence: 80 },
    factChecks: [],
    newsMatches: [],
    sourceReputation: { score: 60, domain: "bbc.com", reputation: "High" },
    videoAnalysis: null,
    audioAnalysis: null,
    ...overrides,
  };
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("scoringService.calculateCredibility", () => {

  test("returns Real verdict for high-confidence Real AI prediction", () => {
    const result = calculateCredibility(makeInput({
      aiPrediction: { prediction: "Real", confidence: 90 },
      sourceReputation: { score: 80, domain: "bbc.com", reputation: "High" },
      newsMatches: [{ isTrusted: true }, { isTrusted: true }, { isTrusted: true }],
    }));
    expect(result.verdict).toBe("Real");
    expect(result.credibilityScore).toBeGreaterThanOrEqual(70);
  });

  test("returns Fake verdict for high-confidence Fake AI prediction", () => {
    const result = calculateCredibility(makeInput({
      aiPrediction: { prediction: "Fake", confidence: 90 },
      sourceReputation: { score: 10, domain: "scamsite.com", reputation: "Low" },
    }));
    expect(result.verdict).toBe("Fake");
    expect(result.credibilityScore).toBeLessThanOrEqual(40);
  });

  test("returns Misleading verdict for borderline scores", () => {
    const result = calculateCredibility(makeInput({
      aiPrediction: { prediction: "Misleading", confidence: 50 },
      sourceReputation: { score: 50, domain: "", reputation: "Medium" },
    }));
    expect(result.verdict).toBe("Misleading");
    expect(result.credibilityScore).toBeGreaterThan(40);
    expect(result.credibilityScore).toBeLessThan(70);
  });

  test("hard check: multiple fake fact-checks cap score below 34", () => {
    const result = calculateCredibility(makeInput({
      aiPrediction: { prediction: "Fake", confidence: 70 },
      factChecks: [
        { rating: "False" },
        { rating: "Pants on Fire" },
        { rating: "Incorrect" },
      ],
    }));
    expect(result.credibilityScore).toBeLessThanOrEqual(34);
    expect(result.verdict).toBe("Fake");
  });

  test("hard check: multiple true fact-checks boost score above 72", () => {
    const result = calculateCredibility(makeInput({
      aiPrediction: { prediction: "Real", confidence: 75 },
      factChecks: [
        { rating: "True" },
        { rating: "Correct" },
        { rating: "Accurate" },
      ],
      newsMatches: [{ isTrusted: true }, { isTrusted: true }],
    }));
    expect(result.credibilityScore).toBeGreaterThanOrEqual(72);
  });

  test("video analysis with high deepfake risk lowers score", () => {
    const withHighRisk = calculateCredibility(makeInput({
      aiPrediction: { prediction: "Real", confidence: 70 },
      videoAnalysis: { riskScore: 90, authenticityResult: "Likely Manipulated", deepfakeRisk: "High" },
    }));
    const withLowRisk = calculateCredibility(makeInput({
      aiPrediction: { prediction: "Real", confidence: 70 },
      videoAnalysis: { riskScore: 10, authenticityResult: "Authentic", deepfakeRisk: "Low" },
    }));
    expect(withHighRisk.credibilityScore).toBeLessThan(withLowRisk.credibilityScore);
    expect(withHighRisk.scoreBreakdown.videoManipulation).toBeDefined();
  });

  test("audio analysis reduces score when deepfake risk is high", () => {
    const result = calculateCredibility(makeInput({
      aiPrediction: { prediction: "Real", confidence: 60 },
      audioAnalysis: { riskScore: 85, authenticityResult: "Suspicious", deepfakeRisk: "High" },
    }));
    expect(result.scoreBreakdown.audioAuthenticity).toBeDefined();
    expect(result.scoreBreakdown.audioAuthenticity).toBeLessThan(20);
  });

  test("scoreBreakdown always contains ai, factCheck, news, source fields", () => {
    const result = calculateCredibility(makeInput());
    expect(result.scoreBreakdown).toHaveProperty("ai");
    expect(result.scoreBreakdown).toHaveProperty("factCheck");
    expect(result.scoreBreakdown).toHaveProperty("news");
    expect(result.scoreBreakdown).toHaveProperty("source");
  });

  test("credibilityScore is always clamped between 0 and 100", () => {
    const extreme = calculateCredibility(makeInput({
      aiPrediction: { prediction: "Fake", confidence: 100 },
      factChecks: Array(10).fill({ rating: "False" }),
      sourceReputation: { score: 0, domain: "fake.com", reputation: "Very Low" },
    }));
    expect(extreme.credibilityScore).toBeGreaterThanOrEqual(0);
    expect(extreme.credibilityScore).toBeLessThanOrEqual(100);
  });

  test("explanation string is non-empty and mentions verdict", () => {
    const result = calculateCredibility(makeInput());
    expect(typeof result.explanation).toBe("string");
    expect(result.explanation.length).toBeGreaterThan(20);
    expect(result.explanation).toContain(result.verdict);
  });
});

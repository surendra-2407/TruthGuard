const mongoose = require("mongoose");

const analysisResultSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    article: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Article",
      required: true
    },
    inputType: {
      type: String,
      enum: ["text", "url", "file", "image", "mixed", "video", "audio"],
      default: "text"
    },
    verdict: {
      type: String,
      enum: ["Real", "Fake", "Misleading"],
      required: true
    },
    credibilityScore: {
      type: Number,
      min: 0,
      max: 100,
      required: true
    },
    explanation: {
      type: String,
      required: true
    },
    aiPrediction: {
      prediction: String,
      confidence: Number,
      explanation: String,
      highlightedSignals: [String],
      model: String
    },
    factChecks: [
      {
        claim: String,
        claimant: String,
        rating: String,
        publisher: String,
        reviewSummary: String,
        reviewUrl: String,
        reviewDate: String
      }
    ],
    newsMatches: [
      {
        title: String,
        source: String,
        description: String,
        url: String,
        publishedAt: String,
        isTrusted: Boolean
      }
    ],
    scoreBreakdown: {
      ai: Number,
      factCheck: Number,
      news: Number,
      source: Number,
      videoManipulation: Number,
      audioAuthenticity: Number
    },
    sourceReputationSnapshot: {
      domain: String,
      reputation: String,
      score: Number,
      rationale: String
    },
    // ── Video analysis results ──────────────────────────────────────
    videoAnalysis: {
      authenticityResult: String,   // "Authentic" | "Suspicious" | "Likely Manipulated"
      deepfakeRisk: String,         // "Low" | "Medium" | "High"
      riskScore: Number,            // 0-100
      reasoning: [String],
      transcript: String,
      extractedClaims: [String],
      summary: String
    },
    // ── Audio analysis results ──────────────────────────────────────
    audioAnalysis: {
      authenticityResult: String,
      deepfakeRisk: String,
      riskScore: Number,
      reasoning: [String],
      transcript: String,
      extractedClaims: [String],
      speakerCount: Number,
      summary: String
    },
    // ── Suspicious segments timeline (video + audio) ────────────────
    suspiciousSegments: [
      {
        timestamp: String,     // "00:32"
        type: String,          // "video" | "audio"
        description: String
      }
    ],
    verificationQuery: String,
    analysisDate: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

module.exports =
  mongoose.models.AnalysisResult || mongoose.model("AnalysisResult", analysisResultSchema);

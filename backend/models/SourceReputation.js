const mongoose = require("mongoose");

const sourceReputationSchema = new mongoose.Schema(
  {
    domain: {
      type: String,
      required: true,
      unique: true
    },
    reputation: {
      type: String,
      enum: ["High Trust", "Medium Trust", "Low Trust", "Unknown"],
      default: "Unknown"
    },
    score: {
      type: Number,
      min: 0,
      max: 100,
      default: 50
    },
    trustedSourceMatches: {
      type: Number,
      default: 0
    },
    rationale: String,
    lastEvaluatedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

module.exports =
  mongoose.models.SourceReputation || mongoose.model("SourceReputation", sourceReputationSchema);

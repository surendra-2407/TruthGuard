const mongoose = require("mongoose");

const articleSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    title: {
      type: String,
      default: "Untitled submission"
    },
    sourceUrl: String,
    sourceDomain: String,
    rawText: {
      type: String,
      required: true
    },
    contentSnippet: String,
    queryUsed: String,
    // SHA-256 fingerprint of normalized text+url for fast cache lookups
    contentHash: {
      type: String,
      index: true,
      sparse: true
    }
  },
  {
    timestamps: true
  }
);

// Index for URL-based cache lookups
articleSchema.index({ sourceUrl: 1, createdAt: -1 });

module.exports = mongoose.models.Article || mongoose.model("Article", articleSchema);


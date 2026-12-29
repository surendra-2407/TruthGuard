const mongoose = require("mongoose");

const SourceReputation = require("../models/SourceReputation");
const { TRUSTED_SOURCES } = require("./newsService");
const { syncSourceReputationRecord } = require("./supabaseService");

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function classifyReputation(score) {
  if (score >= 80) {
    return "High Trust";
  }

  if (score >= 50) {
    return "Medium Trust";
  }

  return "Low Trust";
}

async function assessSourceReputation(domain, newsMatches = []) {
  if (!domain) {
    return {
      domain: "",
      reputation: "Unknown",
      score: 50,
      rationale: "No source domain was provided for this submission."
    };
  }

  const trustedMatch = Object.keys(TRUSTED_SOURCES).find(
    (trustedDomain) => domain === trustedDomain || domain.endsWith(`.${trustedDomain}`)
  );
  const suspiciousSignals = ["rumor", "viral", "blog", "daily", "breaking"];
  const matchingCoverage = newsMatches.filter((item) => item.isTrusted).length;

  let score = 48;
  const rationaleParts = [];

  if (trustedMatch) {
    score = 90;
    rationaleParts.push("Domain matches a known mainstream or wire-service publisher.");
  } else {
    rationaleParts.push("Domain is not on the built-in high-trust publisher list.");
  }

  if (suspiciousSignals.some((signal) => domain.includes(signal))) {
    score -= 18;
    rationaleParts.push("Domain naming pattern looks more promotional or sensational than editorial.");
  }

  if (matchingCoverage > 0) {
    score += Math.min(10, matchingCoverage * 2);
    rationaleParts.push(`Trusted coverage exists for the topic across ${matchingCoverage} external report(s).`);
  }

  score = clamp(score, 10, 98);
  const reputation = classifyReputation(score);

  if (mongoose.connection.readyState === 1) {
    await SourceReputation.findOneAndUpdate(
      { domain },
      {
        domain,
        reputation,
        score,
        trustedSourceMatches: matchingCoverage,
        rationale: rationaleParts.join(" "),
        lastEvaluatedAt: new Date()
      },
      { upsert: true, new: true }
    );
  }

  // Sync to Supabase if enabled
  syncSourceReputationRecord({
    domain,
    reputation,
    score,
    trustedSourceMatches: matchingCoverage,
    rationale: rationaleParts.join(" ")
  }).catch(syncError => {
    console.warn('Supabase sync failed for source reputation:', syncError.message);
  });

  return {
    domain,
    reputation,
    score,
    rationale: rationaleParts.join(" ")
  };
}

module.exports = {
  assessSourceReputation
};

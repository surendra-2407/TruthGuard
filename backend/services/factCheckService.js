const axios = require("axios");

async function searchFactChecks(query) {
  if (!query || !process.env.GOOGLE_FACT_CHECK_API_KEY) {
    return [];
  }

  try {
    const response = await axios.get(
      "https://factchecktools.googleapis.com/v1alpha1/claims:search",
      {
        params: {
          query,
          languageCode: "en-US",
          pageSize: 5,
          key: process.env.GOOGLE_FACT_CHECK_API_KEY
        },
        timeout: 12000
      }
    );

    const claims = response.data.claims || [];

    return claims.flatMap((claim) =>
      (claim.claimReview || []).map((review) => ({
        claim: claim.text || "",
        claimant: claim.claimant || "",
        rating: review.textualRating || review.title || "Unrated",
        publisher: review.publisher?.name || "Unknown publisher",
        reviewSummary: review.title || review.textualRating || "Fact check available",
        reviewUrl: review.url,
        reviewDate: review.reviewDate
      }))
    );
  } catch (_error) {
    return [];
  }
}

module.exports = {
  searchFactChecks
};

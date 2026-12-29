const axios = require("axios");

const TRUSTED_SOURCES = {
  "apnews.com": "Associated Press",
  "reuters.com": "Reuters",
  "bbc.com": "BBC",
  "bbc.co.uk": "BBC",
  "npr.org": "NPR",
  "nytimes.com": "The New York Times",
  "theguardian.com": "The Guardian",
  "wsj.com": "The Wall Street Journal",
  "washingtonpost.com": "The Washington Post",
  "cbsnews.com": "CBS News",
  "abcnews.go.com": "ABC News",
  "nbcnews.com": "NBC News",
  "cnn.com": "CNN"
};

function isTrustedNewsSource(url = "", sourceName = "") {
  try {
    const hostname = new URL(url).hostname.replace(/^www\./, "");
    return Object.keys(TRUSTED_SOURCES).some(
      (trustedDomain) => hostname === trustedDomain || hostname.endsWith(`.${trustedDomain}`)
    );
  } catch (_error) {
    return Object.values(TRUSTED_SOURCES).some(
      (trustedName) => trustedName.toLowerCase() === sourceName.toLowerCase()
    );
  }
}

async function searchCoverage(query) {
  if (!query || !process.env.GNEWS_API_KEY) {
    return [];
  }

  try {
    const response = await axios.get("https://gnews.io/api/v4/search", {
      params: {
        q: query,
        lang: "en",
        max: 8,
        apikey: process.env.GNEWS_API_KEY
      },
      timeout: 12000
    });

    return (response.data.articles || []).map((article) => ({
      title: article.title,
      source: article.source?.name || "Unknown source",
      description: article.description || "",
      url: article.url,
      publishedAt: article.publishedAt,
      isTrusted: isTrustedNewsSource(article.url, article.source?.name || "")
    }));
  } catch (error) {
    console.warn("GNews API error:", error.message);
    return [];
  }
}

module.exports = {
  TRUSTED_SOURCES,
  isTrustedNewsSource,
  searchCoverage
};

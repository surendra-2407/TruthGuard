const STOPWORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "for",
  "from",
  "has",
  "he",
  "in",
  "is",
  "it",
  "its",
  "of",
  "on",
  "that",
  "the",
  "to",
  "was",
  "were",
  "will",
  "with"
]);

function stripHtml(html = "") {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizePrediction(value = "") {
  const normalized = value.toLowerCase();

  if (normalized.includes("mislead")) {
    return "Misleading";
  }

  if (normalized.includes("fake") || normalized.includes("false")) {
    return "Fake";
  }

  return "Real";
}

function extractDomain(url = "") {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch (_error) {
    return "";
  }
}

function extractVerificationQuery(title = "", text = "") {
  const seed = `${title} ${text}`.trim();
  const words = seed
    .replace(/[^\w\s]/g, " ")
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word && word.length > 3 && !STOPWORDS.has(word));

  const frequency = words.reduce((acc, word) => {
    acc[word] = (acc[word] || 0) + 1;
    return acc;
  }, {});

  return Object.entries(frequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([word]) => word)
    .join(" ");
}

function getSnippet(text = "", maxLength = 260) {
  if (!text) {
    return "";
  }

  return text.length > maxLength ? `${text.slice(0, maxLength).trim()}...` : text;
}

module.exports = {
  extractDomain,
  extractVerificationQuery,
  getSnippet,
  normalizePrediction,
  stripHtml
};

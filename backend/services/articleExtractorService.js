const axios = require("axios");
const { extract } = require("@extractus/article-extractor");

const { stripHtml } = require("../utils/contentHelpers");

async function extractArticleFromUrl(url) {
  try {
    const article = await extract(url);

    if (article && (article.content || article.text || article.description)) {
      const text = stripHtml(article.content || article.text || article.description || "");

      return {
        title: article.title || "Imported article",
        text
      };
    }
  } catch (_error) {
    // Fall back to plain HTML extraction below.
  }

  let response;
  try {
    response = await axios.get(url, {
      timeout: 12000,
      responseType: "text"
    });
  } catch (axiosError) {
    return { title: "Imported article", text: "" };
  }

  const html = response.data || "";
  const titleMatch = html.match(/<title>(.*?)<\/title>/i);

  return {
    title: titleMatch ? titleMatch[1].trim() : "Imported article",
    text: stripHtml(html)
  };
}

module.exports = {
  extractArticleFromUrl
};

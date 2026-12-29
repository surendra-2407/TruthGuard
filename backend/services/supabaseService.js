const { createClient } = require("@supabase/supabase-js");

let supabaseClient;
let schemaProbeCache = {
  checkedAt: 0,
  status: null
};

const REQUIRED_SUPABASE_TABLES = [
  "user_profiles",
  "articles",
  "analysis_results",
  "source_reputation"
];

function isSupabaseEnabled() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function getSupabaseClient() {
  if (!isSupabaseEnabled()) {
    return null;
  }

  if (!supabaseClient) {
    supabaseClient = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
  }

  return supabaseClient;
}

function toPlainJson(value) {
  if (value === undefined) {
    return null;
  }

  return JSON.parse(JSON.stringify(value));
}

async function probeSupabaseSchema(force = false) {
  if (!isSupabaseEnabled()) {
    return {
      enabled: false,
      ready: false,
      missingTables: REQUIRED_SUPABASE_TABLES,
      message: "Supabase credentials are not configured."
    };
  }

  const now = Date.now();

  if (!force && schemaProbeCache.status && now - schemaProbeCache.checkedAt < 30000) {
    return schemaProbeCache.status;
  }

  try {
    const response = await fetch(`${process.env.SUPABASE_URL}/rest/v1/`, {
      headers: {
        apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
        Accept: "application/openapi+json"
      }
    });

    if (!response.ok) {
      const body = await response.text();
      const status = {
        enabled: true,
        ready: false,
        missingTables: REQUIRED_SUPABASE_TABLES,
        message: `Supabase OpenAPI probe failed with ${response.status}: ${body}`
      };
      schemaProbeCache = { checkedAt: now, status };
      return status;
    }

    const document = await response.json();
    const paths = document.paths || {};
    const availableTables = Object.keys(paths)
      .map((path) => path.replace(/^\//, ""))
      .filter(Boolean);
    const missingTables = REQUIRED_SUPABASE_TABLES.filter(
      (table) => !availableTables.includes(table)
    );

    const status = {
      enabled: true,
      ready: missingTables.length === 0,
      availableTables,
      missingTables,
      message:
        missingTables.length === 0
          ? "Supabase REST schema is ready."
          : `Supabase REST schema is missing required tables: ${missingTables.join(", ")}`
    };

    schemaProbeCache = { checkedAt: now, status };
    return status;
  } catch (error) {
    const status = {
      enabled: true,
      ready: false,
      missingTables: REQUIRED_SUPABASE_TABLES,
      message: `Supabase OpenAPI probe failed: ${error.message}`
    };
    schemaProbeCache = { checkedAt: now, status };
    return status;
  }
}

async function upsertRecord(table, payload, onConflict) {
  const client = getSupabaseClient();

  if (!client) {
    return { skipped: true };
  }

  const schemaStatus = await probeSupabaseSchema();

  if (!schemaStatus.ready) {
    return {
      skipped: true,
      reason: schemaStatus.message
    };
  }

  const { error } = await client.from(table).upsert(payload, {
    onConflict,
    ignoreDuplicates: false
  });

  if (error) {
    throw error;
  }

  return { skipped: false };
}

function logSupabaseWarning(scope, error) {
  console.warn(`[Supabase sync] ${scope} failed: ${error.message}`);
}

async function syncUserProfile(user) {
  if (!user) {
    return;
  }

  try {
    await upsertRecord(
      "user_profiles",
      {
        mongo_user_id: String(user._id || user.id),
        name: user.name,
        email: user.email,
        created_at: user.createdAt ? new Date(user.createdAt).toISOString() : new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      "mongo_user_id"
    );
  } catch (error) {
    logSupabaseWarning("user_profiles", error);
  }
}

async function syncArticleRecord(article, userId) {
  if (!article) {
    return;
  }

  try {
    await upsertRecord(
      "articles",
      {
        mongo_article_id: String(article._id || article.id),
        mongo_user_id: String(article.user || userId || ""),
        title: article.title,
        source_url: article.sourceUrl || "",
        source_domain: article.sourceDomain || "",
        raw_text: article.rawText,
        content_snippet: article.contentSnippet || "",
        query_used: article.queryUsed || "",
        created_at: article.createdAt ? new Date(article.createdAt).toISOString() : new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      "mongo_article_id"
    );
  } catch (error) {
    logSupabaseWarning("articles", error);
  }
}

async function syncAnalysisResultRecord(result, article, userId) {
  if (!result) {
    return;
  }

  try {
    await upsertRecord(
      "analysis_results",
      {
        mongo_analysis_id: String(result._id || result.id),
        mongo_user_id: String(result.user || userId || ""),
        mongo_article_id: String(result.article || article?._id || article?.id || ""),
        input_type: result.inputType,
        verdict: result.verdict,
        credibility_score: result.credibilityScore,
        explanation: result.explanation,
        ai_prediction: toPlainJson(result.aiPrediction),
        fact_checks: toPlainJson(result.factChecks || []),
        news_matches: toPlainJson(result.newsMatches || []),
        score_breakdown: toPlainJson(result.scoreBreakdown),
        source_reputation_snapshot: toPlainJson(result.sourceReputationSnapshot),
        verification_query: result.verificationQuery || "",
        analysis_date: result.analysisDate
          ? new Date(result.analysisDate).toISOString()
          : new Date().toISOString(),
        created_at: result.createdAt ? new Date(result.createdAt).toISOString() : new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      "mongo_analysis_id"
    );
  } catch (error) {
    logSupabaseWarning("analysis_results", error);
  }
}

async function syncSourceReputationRecord(snapshot) {
  if (!snapshot?.domain) {
    return;
  }

  try {
    await upsertRecord(
      "source_reputation",
      {
        domain: snapshot.domain,
        reputation: snapshot.reputation,
        score: snapshot.score,
        trusted_source_matches: snapshot.trustedSourceMatches || 0,
        rationale: snapshot.rationale || "",
        last_evaluated_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      },
      "domain"
    );
  } catch (error) {
    logSupabaseWarning("source_reputation", error);
  }
}

module.exports = {
  isSupabaseEnabled,
  getSupabaseClient,
  probeSupabaseSchema,
  syncUserProfile,
  syncArticleRecord,
  syncAnalysisResultRecord,
  syncSourceReputationRecord
};

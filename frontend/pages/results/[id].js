import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";

import FactCheckPanel from "../../components/FactCheckPanel";
import LoadingSpinner from "../../components/LoadingSpinner";
import NewsCoveragePanel from "../../components/NewsCoveragePanel";
import ProtectedRoute from "../../components/ProtectedRoute";
import SourceReputationCard from "../../components/SourceReputationCard";
import VideoPlayerWithHighlights from "../../components/VideoPlayerWithHighlights";
import { fetchArticleDetails } from "../../services/api";
import { useAuth } from "../../utils/auth";
import {
  formatDate,
  formatInputType,
  verdictTone,
  deepfakeRiskColor,
  deepfakeRiskTone,
  authenticityTone
} from "../../utils/formatters";

// ─── Verdict helpers ──────────────────────────────────────────────────────────

function verdictIcon(verdict) {
  if (verdict === "Real") return "✅";
  if (verdict === "Fake") return "❌";
  return "⚠️";
}

function verdictLabel(verdict) {
  if (verdict === "Real") return "This content appears credible";
  if (verdict === "Fake") return "This content appears to be false";
  return "This content may be misleading";
}

function verdictDescription(verdict, score) {
  if (verdict === "Real")
    return `Our analysis gave this a credibility score of ${score}/100. The content shows signs of being factual and trustworthy based on AI analysis, source reputation, and fact-check databases.`;
  if (verdict === "Fake")
    return `Our analysis gave this a credibility score of ${score}/100. The content shows multiple red flags common in misinformation — low source trust, sensational language, and no verifiable facts.`;
  return `Our analysis gave this a credibility score of ${score}/100. The content has mixed signals — some claims may be partially true, but important context is missing or exaggerated.`;
}

function scoreColor(score) {
  if (score >= 70) return "#22c55e";
  if (score >= 40) return "#f59e0b";
  return "#ef4444";
}

// ─── Score ring ───────────────────────────────────────────────────────────────

function ScoreRing({ score }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const fill = (score / 100) * circumference;
  const color = scoreColor(score);

  return (
    <div className="flex flex-col items-center">
      <div className="relative inline-flex items-center justify-center">
        <svg width={128} height={128} style={{ transform: "rotate(-90deg)" }}>
          <circle cx={64} cy={64} r={radius} fill="none" stroke="currentColor" strokeWidth={10} className="text-gray-200 opacity-30" />
          <circle
            cx={64} cy={64} r={radius} fill="none"
            stroke={color} strokeWidth={10}
            strokeDasharray={circumference}
            strokeDashoffset={circumference - fill}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 1s ease" }}
          />
        </svg>
        <div className="absolute text-center">
          <p className="text-3xl font-bold" style={{ color }}>{score}</p>
          <p className="text-xs theme-text-muted">/100</p>
        </div>
      </div>
      <p className="mt-2 text-sm font-medium theme-text-secondary">Credibility Score</p>
    </div>
  );
}

// ─── Deepfake risk ring ───────────────────────────────────────────────────────

function RiskRing({ riskScore, label }) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const fill = (riskScore / 100) * circumference;
  const color = deepfakeRiskColor(riskScore >= 65 ? "High" : riskScore >= 40 ? "Medium" : "Low");

  return (
    <div className="flex flex-col items-center">
      <div className="relative inline-flex items-center justify-center">
        <svg width={96} height={96} style={{ transform: "rotate(-90deg)" }}>
          <circle cx={48} cy={48} r={radius} fill="none" stroke="currentColor" strokeWidth={8} className="text-gray-200 opacity-30" />
          <circle
            cx={48} cy={48} r={radius} fill="none"
            stroke={color} strokeWidth={8}
            strokeDasharray={circumference}
            strokeDashoffset={circumference - fill}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 1s ease" }}
          />
        </svg>
        <div className="absolute text-center">
          <p className="text-xl font-bold" style={{ color }}>{riskScore}</p>
        </div>
      </div>
      <p className="mt-1 text-xs font-medium theme-text-secondary">{label}</p>
    </div>
  );
}

// ─── Authenticity result card ─────────────────────────────────────────────────

function AuthenticityCard({ analysis, type, icon }) {
  if (!analysis) return null;

  const riskScore = analysis.riskScore ?? 50;

  return (
    <div className="theme-card-solid rounded-2xl p-5">
      <div className="flex flex-col sm:flex-row sm:items-start gap-5">
        <RiskRing riskScore={riskScore} label="Risk Score" />
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className="text-xl">{icon}</span>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${authenticityTone(analysis.authenticityResult)}`}>
              {analysis.authenticityResult || "Unknown"}
            </span>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${deepfakeRiskTone(analysis.deepfakeRisk)}`}>
              {analysis.deepfakeRisk || "Medium"} Risk
            </span>
          </div>
          {analysis.summary && (
            <p className="theme-text-secondary text-sm leading-6 mb-3">{analysis.summary}</p>
          )}
          {analysis.reasoning?.length > 0 && (
            <ul className="grid gap-2">
              {analysis.reasoning.map((r, i) => (
                <li key={i} className="theme-card-muted rounded-xl px-3 py-2 text-xs theme-text-secondary flex items-start gap-2">
                  <span className="mt-0.5 text-orange-500">▸</span>
                  {r}
                </li>
              ))}
            </ul>
          )}
          {type === "audio" && analysis.speakerCount > 0 && (
            <p className="theme-text-muted text-xs mt-3">
              Detected speakers: <strong>{analysis.speakerCount}</strong>
            </p>
          )}
        </div>
      </div>

      {/* Transcript excerpt */}
      {analysis.transcript && (
        <div className="mt-4 rounded-xl theme-card-muted px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wider theme-text-muted mb-1">
            Transcript excerpt
          </p>
          <p className="text-sm theme-text-secondary leading-6 italic">
            &ldquo;{analysis.transcript.slice(0, 300)}{analysis.transcript.length > 300 ? "…" : ""}&rdquo;
          </p>
        </div>
      )}

      {/* Extracted claims */}
      {analysis.extractedClaims?.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold uppercase tracking-wider theme-text-muted mb-2">
            Extracted claims
          </p>
          <ul className="flex flex-wrap gap-2">
            {analysis.extractedClaims.map((claim, i) => (
              <li key={i} className="rounded-full px-3 py-1 text-xs theme-accent-pill">
                {claim.length > 80 ? claim.slice(0, 80) + "…" : claim}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ─── Suspicious segments timeline ─────────────────────────────────────────────

function SuspiciousSegments({ segments }) {
  if (!segments?.length) return null;

  return (
    <section className="theme-panel p-6 sm:p-8">
      <p className="theme-accent text-xs font-semibold uppercase tracking-[0.35em] mb-5">
        Suspicious Segments
      </p>
      <div className="grid gap-3">
        {segments.map((seg, i) => (
          <div key={i} className="theme-card-solid rounded-2xl px-5 py-4 flex items-start gap-4">
            <div className="flex-shrink-0">
              <span
                className="inline-flex items-center justify-center rounded-xl px-3 py-1.5 text-xs font-bold font-mono"
                style={{
                  background: seg.type === "video" ? "rgba(239,68,68,.12)" : "rgba(245,158,11,.12)",
                  color: seg.type === "video" ? "#ef4444" : "#f59e0b"
                }}
              >
                {seg.timestamp || "?"}
              </span>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm">{seg.type === "video" ? "🎬" : "🎵"}</span>
                <span className="text-xs font-semibold uppercase tracking-wider theme-text-muted">
                  {seg.type === "video" ? "Video" : "Audio"} segment
                </span>
              </div>
              <p className="theme-text-secondary text-sm">{seg.description}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ─── Main result page ─────────────────────────────────────────────────────────

export default function ResultPage() {
  const router = useRouter();
  const { ready, isAuthenticated } = useAuth();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!router.query.id || !ready || !isAuthenticated) return;

    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await fetchArticleDetails(router.query.id);
        setResult(data);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load this analysis report.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [isAuthenticated, ready, router.query.id]);

  return (
    <ProtectedRoute>
      <Head>
        <title>Analysis Result | TruthGuard</title>
      </Head>

      {loading ? (
        <section className="theme-panel p-8 text-center">
          <LoadingSpinner size="lg" text="Loading analysis report..." />
        </section>
      ) : error ? (
        <section className="rounded-[2rem] border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
          {error}
        </section>
      ) : (
        <div className="w-full grid gap-6">

          {/* ── Top nav ── */}
          <section className="theme-panel p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="theme-accent text-xs font-semibold uppercase tracking-[0.35em]">Analysis Result</p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl leading-snug">{result.article?.title || "Untitled"}</h1>
              <p className="theme-text-secondary text-xs mt-1">
                {formatInputType(result.inputType)} · {formatDate(result.analysisDate)}
              </p>
            </div>
            <div className="flex gap-3 flex-shrink-0">
              <Link href="/analyze" className="theme-ghost-button rounded-full px-5 py-2.5 text-sm font-medium">
                New Analysis
              </Link>
              <Link href="/dashboard" className="theme-primary-button rounded-full px-5 py-2.5 text-sm font-medium">
                Dashboard
              </Link>
            </div>
          </section>

          {/* ── Cache hit banner ── */}
          {result.fromCache && (
            <section
              className="rounded-2xl px-5 py-3 flex items-center gap-3 text-sm font-medium"
              style={{ background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.3)", color: "#818cf8" }}
            >
              <span className="text-lg">⚡</span>
              <div>
                <span className="font-semibold">Instant result from cache</span>
                <span className="ml-2 font-normal opacity-75">
                  This content was already analyzed recently — no API calls were needed, saving quota.
                </span>
              </div>
              {result.cachedAt && (
                <span className="ml-auto text-xs opacity-60 shrink-0">
                  Cached {new Date(result.cachedAt).toLocaleString()}
                </span>
              )}
            </section>
          )}

          {/* ── Verdict hero ── */}
          <section className="theme-panel p-6 sm:p-8">
            <div className="flex flex-col md:flex-row gap-8 items-center md:items-start">
              <div className="flex-shrink-0">
                <ScoreRing score={result.credibilityScore} />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <span className="text-3xl">{verdictIcon(result.verdict)}</span>
                  <span className={`inline-flex rounded-full px-4 py-1.5 text-sm font-bold ${verdictTone(result.verdict)}`}>
                    {result.verdict}
                  </span>
                </div>
                <h2 className="text-xl font-bold mb-2">{verdictLabel(result.verdict)}</h2>
                <p className="theme-text-secondary text-sm leading-7">
                  {verdictDescription(result.verdict, result.credibilityScore)}
                </p>

                <div className="mt-5">
                  <div className="flex justify-between text-xs theme-text-muted mb-1.5">
                    <span>AI Confidence</span>
                    <span className="font-semibold">{result.aiPrediction?.confidence}%</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-gray-200 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${result.aiPrediction?.confidence}%`,
                        backgroundColor: scoreColor(result.aiPrediction?.confidence)
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ── Video & Audio authenticity (only if present) ── */}
          {(result.videoAnalysis || result.audioAnalysis) && (
            <section className="theme-panel p-6 sm:p-8">
              <p className="theme-accent text-xs font-semibold uppercase tracking-[0.35em] mb-5">
                Multimedia Authenticity Analysis
              </p>

              <div className="grid gap-5 md:grid-cols-2">
                {result.videoAnalysis && (
                  <div>
                    <p className="text-sm font-semibold mb-3 flex items-center gap-2">
                      <span>🎬</span> Video Authenticity
                    </p>
                    <AuthenticityCard analysis={result.videoAnalysis} type="video" icon="🎬" />
                  </div>
                )}
                {result.audioAnalysis && (
                  <div>
                    <p className="text-sm font-semibold mb-3 flex items-center gap-2">
                      <span>🎵</span> Audio Authenticity
                    </p>
                    <AuthenticityCard analysis={result.audioAnalysis} type="audio" icon="🎵" />
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ── Deepfake Risk Indicator ── */}
          {(result.videoAnalysis || result.audioAnalysis) && (() => {
            const videoRisk = result.videoAnalysis?.deepfakeRisk;
            const audioRisk = result.audioAnalysis?.deepfakeRisk;
            const combined = videoRisk || audioRisk;
            const signals = [
              ...(result.videoAnalysis?.reasoning || []),
              ...(result.audioAnalysis?.reasoning || [])
            ].slice(0, 6);

            return (
              <section className="theme-panel p-6 sm:p-8">
                <p className="theme-accent text-xs font-semibold uppercase tracking-[0.35em] mb-5">
                  Deepfake Risk Indicator
                </p>
                <div className="flex flex-col sm:flex-row gap-6 items-start">
                  <div className="flex-shrink-0 flex flex-col items-center gap-2">
                    <div
                      className="w-24 h-24 rounded-[1.5rem] flex items-center justify-center text-2xl font-black"
                      style={{
                        background: deepfakeRiskColor(combined) + "18",
                        color: deepfakeRiskColor(combined),
                        border: `2px solid ${deepfakeRiskColor(combined)}40`
                      }}
                    >
                      {combined === "High" ? "🔴" : combined === "Medium" ? "🟡" : "🟢"}
                    </div>
                    <span
                      className={`rounded-full px-4 py-1.5 text-sm font-bold ${deepfakeRiskTone(combined)}`}
                    >
                      {combined} Risk
                    </span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold mb-3">Detected Signals</p>
                    {signals.length > 0 ? (
                      <ul className="grid gap-2">
                        {signals.map((s, i) => (
                          <li key={i} className="theme-card-muted rounded-xl px-4 py-2.5 text-sm theme-text-secondary flex items-start gap-2">
                            <span className="mt-0.5" style={{ color: deepfakeRiskColor(combined) }}>▸</span>
                            {s}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="theme-text-secondary text-sm">No specific manipulation signals detected.</p>
                    )}
                  </div>
                </div>
              </section>
            );
          })()}

          {/* ── What the AI found ── */}
          <section className="theme-panel p-6 sm:p-8">
            <p className="theme-accent text-xs font-semibold uppercase tracking-[0.35em] mb-4">What the AI Found</p>

            {result.aiPrediction?.explanation && (
              <div className="theme-card-solid rounded-2xl p-5 mb-5">
                <p className="text-sm font-semibold mb-2">🤖 AI Reasoning</p>
                <p className="theme-text-secondary text-sm leading-7">{result.aiPrediction.explanation}</p>
              </div>
            )}

            {result.aiPrediction?.highlightedSignals?.length > 0 && (
              <div>
                <p className="text-sm font-semibold mb-3">🔍 Key Signals Detected</p>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {result.aiPrediction.highlightedSignals.map((signal, i) => (
                    <li key={i} className="theme-card-muted rounded-2xl px-4 py-3 text-sm theme-text-secondary flex items-start gap-2">
                      <span className="mt-0.5 text-blue-500">→</span>
                      {signal}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="theme-text-muted text-xs mt-5">
              Analysed by: <span className="font-medium">{result.aiPrediction?.model || "TruthGuard AI"}</span>
            </p>
          </section>

          {/* ── Score breakdown ── */}
          <section className="theme-panel p-6 sm:p-8">
            <p className="theme-accent text-xs font-semibold uppercase tracking-[0.35em] mb-5">Score Breakdown</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {[
                { label: "AI Analysis",      value: result.scoreBreakdown?.ai,               desc: "Pattern & language analysis" },
                { label: "Fact Checks",       value: result.scoreBreakdown?.factCheck,        desc: "Cross-referenced with fact databases" },
                { label: "News Coverage",     value: result.scoreBreakdown?.news,             desc: "Matched with news reports" },
                { label: "Source Trust",      value: result.scoreBreakdown?.source,           desc: "Publisher domain reliability" },
                result.scoreBreakdown?.videoManipulation != null
                  ? { label: "Video Integrity", value: result.scoreBreakdown.videoManipulation, desc: "Deepfake & manipulation detection" }
                  : null,
                result.scoreBreakdown?.audioAuthenticity != null
                  ? { label: "Audio Auth.",    value: result.scoreBreakdown.audioAuthenticity, desc: "Synthetic speech detection" }
                  : null,
              ].filter(Boolean).map(({ label, value, desc }) => (
                <div key={label} className="theme-card-muted rounded-2xl p-4">
                  <p className="theme-text-muted text-xs uppercase tracking-wider mb-2">{label}</p>
                  <p className="text-3xl font-bold" style={{ color: scoreColor(value ?? 50) }}>{value ?? "–"}</p>
                  <p className="theme-text-secondary text-xs mt-1">{desc}</p>
                  <div className="mt-3 h-1.5 rounded-full bg-gray-200 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${value ?? 50}%`, backgroundColor: scoreColor(value ?? 50) }} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* ── Suspicious segments ── */}
          {result.article?.sourceUrl && result.videoAnalysis ? (
            <section className="theme-panel p-6 sm:p-8">
              <p className="theme-accent text-xs font-semibold uppercase tracking-[0.35em] mb-5">Video Highlights</p>
              <VideoPlayerWithHighlights 
                videoUrl={result.article.sourceUrl} 
                suspiciousSegments={result.suspiciousSegments} 
              />
            </section>
          ) : (
            <SuspiciousSegments segments={result.suspiciousSegments} />
          )}

          {/* ── What to do next ── */}
          <section className="theme-panel p-6 sm:p-8">
            <p className="theme-accent text-xs font-semibold uppercase tracking-[0.35em] mb-5">What Should You Do?</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {result.verdict === "Real" ? (
                <>
                  <div className="rounded-2xl border border-green-200 bg-green-50 p-5">
                    <p className="font-semibold text-green-800 mb-1">✅ Content looks credible</p>
                    <p className="text-sm text-green-700">This content passed most of our verification checks and appears to be trustworthy.</p>
                  </div>
                  <div className="theme-card-muted rounded-2xl p-5">
                    <p className="font-semibold mb-1">📰 Always cross-check</p>
                    <p className="theme-text-secondary text-sm">Even credible content benefits from a second opinion. Compare with major news outlets.</p>
                  </div>
                </>
              ) : result.verdict === "Fake" ? (
                <>
                  <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
                    <p className="font-semibold text-red-800 mb-1">❌ Do not share this content</p>
                    <p className="text-sm text-red-700">This content shows strong indicators of being false or fabricated. Sharing it could spread misinformation.</p>
                  </div>
                  <div className="theme-card-muted rounded-2xl p-5">
                    <p className="font-semibold mb-1">🔎 Verify on trusted sites</p>
                    <p className="theme-text-secondary text-sm">Check Snopes, PolitiFact, FactCheck.org, or BBC Verify for official fact checks on this topic.</p>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-2xl border border-yellow-200 bg-yellow-50 p-5">
                    <p className="font-semibold text-yellow-800 mb-1">⚠️ Be cautious sharing this</p>
                    <p className="text-sm text-yellow-700">Parts of this content may be true, but important context appears to be missing or exaggerated.</p>
                  </div>
                  <div className="theme-card-muted rounded-2xl p-5">
                    <p className="font-semibold mb-1">📋 Look for full context</p>
                    <p className="theme-text-secondary text-sm">Seek out the original source or look for complete coverage from established news organisations.</p>
                  </div>
                </>
              )}
            </div>
          </section>

          {/* ── Content preview ── */}
          {(result.article?.contentSnippet || result.article?.rawText) && (
            <section className="theme-panel p-6 sm:p-8">
              <p className="theme-accent text-xs font-semibold uppercase tracking-[0.35em] mb-4">Content Analysed</p>
              <div className="theme-card-solid rounded-2xl p-5">
                <p className="theme-text-secondary text-sm leading-7">
                  {result.article?.contentSnippet || result.article?.rawText?.slice(0, 400)}
                  {result.article?.rawText?.length > 400 ? "…" : ""}
                </p>
              </div>
              {result.article?.sourceUrl && (
                <p className="theme-text-muted text-xs mt-3">
                  Source:{" "}
                  <a href={result.article.sourceUrl} target="_blank" rel="noopener noreferrer" className="theme-accent underline underline-offset-2">
                    {result.article.sourceUrl.length > 80
                      ? result.article.sourceUrl.slice(0, 80) + "…"
                      : result.article.sourceUrl}
                  </a>
                </p>
              )}
            </section>
          )}

          {/* ── External verification ── */}
          <SourceReputationCard
            sourceReputation={result.sourceReputation}
            scoreBreakdown={result.scoreBreakdown}
            verificationQuery={result.verificationQuery}
          />
          <FactCheckPanel factChecks={result.factChecks} />
          <NewsCoveragePanel newsMatches={result.newsMatches} />

        </div>
      )}
    </ProtectedRoute>
  );
}

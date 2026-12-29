import Head from "next/head";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import ClassificationPieChart from "../charts/ClassificationPieChart";
import HistoryTrendChart from "../charts/HistoryTrendChart";
import ProtectedRoute from "../components/ProtectedRoute";
import { fetchHistory } from "../services/api";
import { useAuth } from "../utils/auth";
import { useTheme } from "../utils/theme";
import { formatDate, formatInputType, verdictTone } from "../utils/formatters";

function useCountUp(target, duration, start) {
  duration = duration || 1200;
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!start || !target) return;
    const step = target / (duration / 16);
    let cur = 0;
    const t = setInterval(() => {
      cur = Math.min(cur + step, target);
      setVal(Math.round(cur));
      if (cur >= target) clearInterval(t);
    }, 16);
    return () => clearInterval(t);
  }, [start, target, duration]);
  return val;
}

function KpiCard({ label, value, icon, color, suffix, trend, animate }) {
  const count = useCountUp(Number(value) || 0, 1200, animate);
  return (
    <div className="kpi-card" style={{ "--kpi-color": color }}>
      <div className="kpi-top">
        <div className="kpi-icon-wrap">{icon}</div>
        {trend && <span className="kpi-trend">{trend}</span>}
      </div>
      <p className="kpi-val">{count}<span className="kpi-suffix">{suffix}</span></p>
      <p className="kpi-label">{label}</p>
      <div className="kpi-bar-bg"><div className="kpi-bar" style={{ width: animate ? Math.min(100, Number(value) || 0) + "%" : "0%" }} /></div>
    </div>
  );
}

function VerdictBadge({ verdict }) {
  const map = {
    Real:       { bg: "rgba(22,163,74,.12)",  color: "#16a34a", label: "Real" },
    Fake:       { bg: "rgba(220,38,38,.12)",  color: "#dc2626", label: "Fake" },
    Misleading: { bg: "rgba(217,119,6,.12)",  color: "#d97706", label: "Misleading" },
  };
  const s = map[verdict] || { bg: "rgba(100,116,139,.12)", color: "#64748b", label: verdict };
  return (
    <span className="verdict-badge" style={{ background: s.bg, color: s.color }}>
      {s.label}
    </span>
  );
}

function ScoreRing({ score }) {
  const r = 20, circ = 2 * Math.PI * r;
  const pct = Math.min(100, Math.max(0, score || 0));
  const dash = (pct / 100) * circ;
  const color = pct >= 70 ? "#16a34a" : pct >= 40 ? "#d97706" : "#dc2626";
  return (
    <div className="score-ring-wrap">
      <svg width="52" height="52" viewBox="0 0 52 52" className="score-ring-svg">
        <circle cx="26" cy="26" r={r} fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="4" />
        <circle cx="26" cy="26" r={r} fill="none" stroke={color} strokeWidth="4"
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
          style={{ transformOrigin: "center", transform: "rotate(-90deg)" }} />
      </svg>
      <span className="score-ring-val" style={{ color }}>{score}</span>
    </div>
  );
}

export default function DashboardPage() {
  const { ready, isAuthenticated, user } = useAuth();
  const { isDark } = useTheme();
  const [history, setHistory] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [animate, setAnimate] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    if (!ready || !isAuthenticated) return;
    const load = async () => {
      setLoading(true); setError("");
      try {
        const d = await fetchHistory();
        setHistory(d.items);
        setSummary(d.summary);
        setTimeout(() => setAnimate(true), 200);
      } catch (e) {
        setError(e.response?.data?.message || "Could not load your analysis history.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isAuthenticated, ready]);

  const firstName = user?.name?.split(" ")[0] || "there";
  const isPro = user?.role === "pro" || user?.role === "admin";
  const isAdmin = user?.role === "admin";
  const totalChecks = history.length;
  const avgScore = summary?.averageScore || 0;
  const realCount = summary?.counts?.Real || 0;
  const fakeCount = (summary?.counts?.Fake || 0) + (summary?.counts?.Misleading || 0);
  const safeRate = totalChecks > 0 ? Math.round((realCount / totalChecks) * 100) : 0;

  return (
    <ProtectedRoute>
      <Head>
        <title>Dashboard | TruthGuard</title>
        <meta name="description" content="Your TruthGuard analysis dashboard." />
      </Head>

      <div className={`dash-root ${isDark ? "dash-dark" : "dash-light"}`}>

        {/* ══ SIDEBAR ═══════════════════════════════════════════════ */}
        <aside className="dash-sidebar">
          {/* User card */}
          <div className="sb-user-card">
            <div className="sb-avatar">
              {user?.avatarUrl
                ? <img src={user.avatarUrl} alt={user.name} className="sb-avatar-img" />
                : <span className="sb-avatar-initials">{(user?.name || "U")[0].toUpperCase()}</span>
              }
              <span className="sb-avatar-status" />
            </div>
            <div className="sb-user-info">
              <p className="sb-user-name">{user?.name || "User"}</p>
              <p className="sb-user-email">{user?.email}</p>
            </div>
            {isPro
              ? <span className="sb-role-badge sb-role-pro">{isAdmin ? "🛡 Admin" : "⚡ Pro"}</span>
              : <span className="sb-role-badge sb-role-free">Free</span>
            }
          </div>

          {/* Nav links */}
          <nav className="sb-nav">
            <button className={`sb-nav-item ${activeTab === "overview" ? "active" : ""}`} onClick={() => setActiveTab("overview")}>
              <svg viewBox="0 0 24 24" fill="none" width="17" height="17"><rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8"/><rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8"/><rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8"/><rect x="14" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8"/></svg>
              Overview
            </button>
            <Link href="/analyze" className="sb-nav-item">
              <svg viewBox="0 0 24 24" fill="none" width="17" height="17"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8"/><path d="m16.5 16.5 4 4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8"/></svg>
              New Analysis
            </Link>
            <button className={`sb-nav-item ${activeTab === "history" ? "active" : ""}`} onClick={() => setActiveTab("history")}>
              <svg viewBox="0 0 24 24" fill="none" width="17" height="17"><path d="M3 12a9 9 0 1 0 9-9 9.04 9.04 0 0 0-6 2.3" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8"/><path d="M3 3v4h4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"/><path d="M12 7v5l4 2" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8"/></svg>
              History
              {totalChecks > 0 && <span className="sb-count">{totalChecks}</span>}
            </button>
            {isAdmin && (
              <Link href="/admin/panel" className="sb-nav-item">
                <svg viewBox="0 0 24 24" fill="none" width="17" height="17"><path d="M12 2 4 6v5c0 5.25 3.5 10.15 8 11.5C17.5 21.15 21 16.25 21 11V6l-9-4Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8"/></svg>
                Admin Panel
              </Link>
            )}
          </nav>

          <div className="sb-spacer" />

          {/* Pro CTA */}
          {!isPro && (
            <Link href="/upgrade" className="sb-pro-cta">
              <svg viewBox="0 0 24 24" fill="none" width="18" height="18"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
              <div>
                <p className="sb-pro-cta-title">Upgrade to Pro</p>
                <p className="sb-pro-cta-sub">Unlock unlimited checks</p>
              </div>
              <span className="sb-pro-shimmer" aria-hidden="true" />
            </Link>
          )}
        </aside>

        {/* ══ MAIN CONTENT ══════════════════════════════════════════ */}
        <main className="dash-main">

          {/* ── TOPBAR ──────────────────────────────────────────── */}
          <div className="dash-topbar">
            <div>
              <p className="dash-topbar-eyebrow">
                <span className="dash-live-dot" />
                Live Dashboard
              </p>
              <h1 className="dash-topbar-title" style={{ fontFamily: "'Syne', sans-serif" }}>
                Welcome back, <span className="dash-name-grad">{firstName}</span>
                {isPro && <span className="dash-pro-chip">{isAdmin ? "🛡 Admin" : "⚡ PRO"}</span>}
              </h1>
            </div>
            <Link href="/analyze" className="dash-new-btn">
              <svg viewBox="0 0 24 24" fill="none" width="16" height="16"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2.2"/><path d="m16.5 16.5 4 4" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2"/></svg>
              New Analysis
            </Link>
          </div>

          {/* ── ERROR ─────────────────────────────────────────── */}
          {error && (
            <div className="dash-error" role="alert">
              <svg viewBox="0 0 24 24" fill="none" width="18" height="18"><path d="M12 9v4M12 17h.01" stroke="currentColor" strokeLinecap="round" strokeWidth="2"/><path d="m10.29 3.86-8.38 14.5A2 2 0 0 0 3.63 21h16.74a2 2 0 0 0 1.72-3.01L13.71 3.86a2 2 0 0 0-3.42 0Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2"/></svg>
              {error}
            </div>
          )}

          {/* ── LOADING ────────────────────────────────────────── */}
          {loading && !error && (
            <div className="dash-loading">
              <div className="dash-spinner" />
              <p>Loading your workspace…</p>
            </div>
          )}

          {!loading && !error && (
            <>
              {/* ── KPI CARDS ──────────────────────────────────── */}
              <div className="kpi-grid">
                <KpiCard label="Total Analyses" value={totalChecks} color="#0f766e" animate={animate}
                  suffix=""
                  icon={<svg viewBox="0 0 24 24" fill="none" width="20" height="20"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2"/><path d="m16.5 16.5 4 4" stroke="currentColor" strokeLinecap="round" strokeWidth="2"/></svg>}
                />
                <KpiCard label="Avg. Credibility Score" value={avgScore} color="#0891b2" animate={animate}
                  suffix="/100"
                  icon={<svg viewBox="0 0 24 24" fill="none" width="20" height="20"><path d="M5 15.5 9 11l3 3 7-7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/><path d="M5 19h14" stroke="currentColor" strokeLinecap="round" strokeWidth="2"/></svg>}
                />
                <KpiCard label="Safe Rate" value={safeRate} color="#16a34a" animate={animate}
                  suffix="%"
                  icon={<svg viewBox="0 0 24 24" fill="none" width="20" height="20"><path d="M12 3 5 6v5c0 4.6 3 8.8 7 10 4-1.2 7-5.4 7-10V6l-7-3Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2"/><path d="m9.5 12 1.7 1.7 3.3-3.7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>}
                />
                <KpiCard label="Flagged Content" value={fakeCount} color="#ef4444" animate={animate}
                  suffix=""
                  icon={<svg viewBox="0 0 24 24" fill="none" width="20" height="20"><path d="M12 9v4M12 17h.01" stroke="currentColor" strokeLinecap="round" strokeWidth="2"/><path d="m10.29 3.86-8.38 14.5A2 2 0 0 0 3.63 21h16.74a2 2 0 0 0 1.72-3.01L13.71 3.86a2 2 0 0 0-3.42 0Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2"/></svg>}
                />
              </div>

              {/* ── CHARTS ─────────────────────────────────────── */}
              <div className="charts-grid">
                <div className="chart-card">
                  <div className="chart-card-head">
                    <div>
                      <p className="chart-eyebrow">Trend</p>
                      <h2 className="chart-title">Credibility over time</h2>
                    </div>
                  </div>
                  <HistoryTrendChart data={summary?.trends || []} />
                </div>
                <div className="chart-card">
                  <div className="chart-card-head">
                    <div>
                      <p className="chart-eyebrow">Distribution</p>
                      <h2 className="chart-title">Verdict breakdown</h2>
                    </div>
                  </div>
                  <ClassificationPieChart counts={summary?.counts || {}} />
                </div>
              </div>

              {/* ── HISTORY TABLE ──────────────────────────────── */}
              <div className="hist-card">
                <div className="hist-head">
                  <div>
                    <p className="chart-eyebrow">Saved</p>
                    <h2 className="chart-title">Investigation History</h2>
                  </div>
                  <Link href="/analyze" className="hist-new-btn">
                    <svg viewBox="0 0 24 24" fill="none" width="14" height="14"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeLinecap="round" strokeWidth="2"/></svg>
                    New
                  </Link>
                </div>

                {!history.length ? (
                  <div className="hist-empty">
                    <div className="hist-empty-icon">
                      <svg viewBox="0 0 24 24" fill="none" width="36" height="36"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.5"/><path d="m16.5 16.5 4 4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5"/></svg>
                    </div>
                    <p className="hist-empty-title">No analyses yet</p>
                    <p className="hist-empty-sub">Run your first fact-check to see results here.</p>
                    <Link href="/analyze" className="hist-empty-cta">Start Analyzing</Link>
                  </div>
                ) : (
                  <div className="hist-table-wrap">
                    <table className="hist-table">
                      <thead>
                        <tr>
                          <th>Content</th>
                          <th>Type</th>
                          <th>Score</th>
                          <th>Verdict</th>
                          <th>Date</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {history.map((item) => (
                          <tr key={item.id} className="hist-row">
                            <td className="hist-cell-title">
                              <p className="hist-title">{item.article?.title || "Untitled"}</p>
                              <p className="hist-domain">{item.article?.sourceDomain || "Direct submission"}</p>
                            </td>
                            <td>
                              <span className="hist-type-chip">{formatInputType(item.inputType)}</span>
                            </td>
                            <td>
                              <ScoreRing score={item.credibilityScore} />
                            </td>
                            <td>
                              <VerdictBadge verdict={item.verdict} />
                            </td>
                            <td className="hist-date">{formatDate(item.analysisDate)}</td>
                            <td>
                              <Link href={`/results/${item.id}`} className="hist-view-btn">
                                View
                                <svg viewBox="0 0 24 24" fill="none" width="13" height="13"><path d="m9 18 6-6-6-6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </main>
      </div>

      <style jsx>{`
        /* ── ROOT LAYOUT ────────────────────────────────────────────── */
        .dash-root {
          display: grid;
          grid-template-columns: 260px 1fr;
          gap: 0;
          min-height: calc(100vh - 64px);
          margin: -1.5rem -1rem -3rem -1rem;
        }
        @media (max-width: 900px) {
          .dash-root { grid-template-columns: 1fr; }
          .dash-sidebar { display: none; }
        }

        /* ── SIDEBAR ────────────────────────────────────────────────── */
        .dash-sidebar {
          display: flex; flex-direction: column; gap: 0;
          padding: 1.5rem 1rem;
          border-right: 1px solid var(--border-soft);
          min-height: calc(100vh - 64px);
          position: sticky; top: 64px;
          height: calc(100vh - 64px);
          overflow-y: auto;
        }
        .dash-dark .dash-sidebar { background: rgba(10,17,35,0.6); backdrop-filter: blur(20px); }
        .dash-light .dash-sidebar { background: rgba(248,250,252,0.9); backdrop-filter: blur(20px); }

        /* User card */
        .sb-user-card {
          display: flex; align-items: center; gap: .75rem;
          padding: 1rem; border-radius: 1rem; margin-bottom: 1.25rem;
          background: var(--surface-soft); border: 1px solid var(--border-strong);
        }
        .sb-avatar { position: relative; flex-shrink: 0; }
        .sb-avatar-img { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; }
        .sb-avatar-initials {
          width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center;
          background: linear-gradient(135deg, #0f766e, #0891b2); color: #fff; font-weight: 700; font-size: 1rem;
        }
        .sb-avatar-status {
          position: absolute; bottom: 1px; right: 1px;
          width: 10px; height: 10px; border-radius: 50%;
          background: #16a34a; border: 2px solid var(--surface-panel);
        }
        .sb-user-info { flex: 1; min-width: 0; }
        .sb-user-name { font-size: .82rem; font-weight: 700; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .sb-user-email { font-size: .68rem; color: var(--text-muted); margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .sb-role-badge {
          font-size: .6rem; font-weight: 800; letter-spacing: .06em; text-transform: uppercase;
          padding: .2rem .5rem; border-radius: 999px; flex-shrink: 0;
        }
        .sb-role-pro { background: rgba(245,158,11,.15); color: #f59e0b; border: 1px solid rgba(245,158,11,.25); }
        .sb-role-free { background: rgba(100,116,139,.12); color: var(--text-muted); border: 1px solid var(--border-strong); }

        /* Nav */
        .sb-nav { display: flex; flex-direction: column; gap: .25rem; }
        .sb-nav-item {
          display: flex; align-items: center; gap: .65rem;
          padding: .65rem .85rem; border-radius: .75rem;
          font-size: .84rem; font-weight: 500; color: var(--text-secondary);
          background: transparent; border: none; cursor: pointer;
          text-decoration: none; transition: all .18s; width: 100%; text-align: left;
        }
        .sb-nav-item:hover { background: var(--surface-soft); color: var(--text-primary); }
        .sb-nav-item.active {
          background: var(--accent-soft); color: var(--accent);
          font-weight: 700; border: 1px solid var(--accent-border);
        }
        .sb-count {
          margin-left: auto; font-size: .65rem; font-weight: 700;
          background: var(--accent-soft); color: var(--accent);
          padding: .1rem .45rem; border-radius: 999px;
        }
        .sb-spacer { flex: 1; min-height: 1.5rem; }

        /* Pro CTA */
        .sb-pro-cta {
          position: relative; overflow: hidden;
          display: flex; align-items: center; gap: .7rem;
          padding: 1rem; border-radius: 1rem; text-decoration: none;
          background: linear-gradient(135deg, #f59e0b, #f97316);
          color: #fff; transition: transform .2s, box-shadow .2s;
          box-shadow: 0 4px 20px rgba(245,158,11,.3); margin-top: .5rem;
        }
        .sb-pro-cta:hover { transform: translateY(-2px); box-shadow: 0 8px 28px rgba(245,158,11,.45); }
        .sb-pro-cta-title { font-size: .82rem; font-weight: 800; margin: 0; }
        .sb-pro-cta-sub { font-size: .68rem; opacity: .85; margin: 0; }
        .sb-pro-shimmer {
          position: absolute; top: 0; left: -100%; width: 60%; height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,.25), transparent);
          animation: shimmer 2.4s ease-in-out infinite;
        }
        @keyframes shimmer { 0%{left:-100%} 60%,100%{left:150%} }

        /* ── MAIN ───────────────────────────────────────────────────── */
        .dash-main {
          display: flex; flex-direction: column; gap: 1.5rem;
          padding: 1.75rem 2rem 3rem;
          overflow-y: auto;
          min-height: calc(100vh - 64px);
        }

        /* Topbar */
        .dash-topbar {
          display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;
        }
        .dash-topbar-eyebrow {
          display: flex; align-items: center; gap: .45rem;
          font-size: .68rem; font-weight: 700; text-transform: uppercase; letter-spacing: .1em;
          color: var(--accent); margin: 0 0 .3rem;
        }
        .dash-live-dot {
          width: 7px; height: 7px; border-radius: 50%; background: #16a34a;
          animation: dot-pulse 2s ease-in-out infinite; display: inline-block; flex-shrink: 0;
        }
        @keyframes dot-pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(1.5)} }
        .dash-topbar-title { font-size: clamp(1.5rem,2.5vw,2rem); font-weight: 800; margin: 0; letter-spacing: -.025em; }
        .dash-name-grad {
          background: linear-gradient(130deg, var(--accent) 0%, #06b6d4 60%, #818cf8 100%);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
        }
        .dash-pro-chip {
          display: inline-flex; align-items: center;
          font-size: .68rem; font-weight: 800; letter-spacing: .05em;
          padding: .2rem .55rem; border-radius: 999px; margin-left: .5rem;
          background: linear-gradient(135deg, rgba(245,158,11,.18), rgba(249,115,22,.18));
          color: #f59e0b; border: 1px solid rgba(245,158,11,.3);
          vertical-align: middle;
        }
        .dash-new-btn {
          display: inline-flex; align-items: center; gap: .45rem;
          padding: .65rem 1.3rem; border-radius: 999px;
          background: linear-gradient(135deg, var(--accent), #0891b2);
          color: #fff; font-weight: 700; font-size: .84rem; text-decoration: none;
          box-shadow: 0 4px 18px rgba(15,118,110,.32);
          transition: transform .2s, box-shadow .2s; white-space: nowrap;
        }
        .dash-new-btn:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(15,118,110,.44); }

        /* Error / loading */
        .dash-error {
          display: flex; align-items: center; gap: .75rem;
          padding: 1rem 1.5rem; border-radius: 1rem;
          background: rgba(239,68,68,.07); border: 1px solid rgba(239,68,68,.2); color: #ef4444;
          font-size: .875rem;
        }
        .dash-loading { display: flex; flex-direction: column; align-items: center; gap: 1rem; padding: 4rem 0; color: var(--text-muted); font-size: .88rem; }
        .dash-spinner { width: 36px; height: 36px; border-radius: 50%; border: 3px solid var(--border-strong); border-top-color: var(--accent); animation: spin .75s linear infinite; }
        @keyframes spin { to{transform:rotate(360deg)} }

        /* ── KPI CARDS ──────────────────────────────────────────────── */
        .kpi-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 1rem; }
        @media (max-width:1200px) { .kpi-grid { grid-template-columns: repeat(2,1fr); } }
        @media (max-width:600px)  { .kpi-grid { grid-template-columns: 1fr; } }

        .kpi-card {
          padding: 1.35rem 1.25rem; border-radius: 1.25rem;
          background: var(--surface-panel); border: 1px solid var(--border-soft);
          display: flex; flex-direction: column; gap: .65rem;
          transition: transform .2s, box-shadow .2s;
          position: relative; overflow: hidden;
        }
        .kpi-card::before {
          content: ""; position: absolute; top: 0; left: 0; right: 0; height: 3px;
          background: var(--kpi-color); opacity: .7;
        }
        .kpi-card:hover { transform: translateY(-3px); box-shadow: 0 12px 32px rgba(0,0,0,.1); }
        .kpi-top { display: flex; align-items: center; justify-content: space-between; }
        .kpi-icon-wrap {
          width: 38px; height: 38px; border-radius: .85rem;
          background: color-mix(in srgb, var(--kpi-color) 12%, transparent);
          display: flex; align-items: center; justify-content: center;
          color: var(--kpi-color);
        }
        .kpi-trend {
          font-size: .68rem; font-weight: 700; padding: .2rem .5rem; border-radius: 999px;
          background: rgba(22,163,74,.12); color: #16a34a;
        }
        .kpi-val {
          font-size: 2.1rem; font-weight: 800; letter-spacing: -.04em; margin: 0;
          color: var(--kpi-color); line-height: 1;
          font-variant-numeric: tabular-nums;
        }
        .kpi-suffix { font-size: .9rem; font-weight: 500; opacity: .65; letter-spacing: 0; }
        .kpi-label { font-size: .72rem; font-weight: 600; text-transform: uppercase; letter-spacing: .08em; color: var(--text-muted); margin: 0; }
        .kpi-bar-bg { height: 3px; border-radius: 999px; background: var(--surface-soft); overflow: hidden; }
        .kpi-bar { height: 100%; border-radius: 999px; background: var(--kpi-color); transition: width 1.3s ease; opacity: .6; }

        /* ── CHARTS ─────────────────────────────────────────────────── */
        .charts-grid { display: grid; grid-template-columns: 1.2fr 0.8fr; gap: 1rem; }
        @media (max-width:900px) { .charts-grid { grid-template-columns: 1fr; } }

        .chart-card {
          padding: 1.5rem; border-radius: 1.25rem;
          background: var(--surface-panel); border: 1px solid var(--border-soft);
        }
        .chart-card-head { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 1.25rem; }
        .chart-eyebrow {
          font-size: .62rem; font-weight: 700; text-transform: uppercase; letter-spacing: .12em;
          color: var(--accent); margin: 0 0 .2rem;
        }
        .chart-title { font-size: 1rem; font-weight: 700; margin: 0; }

        /* ── HISTORY TABLE ──────────────────────────────────────────── */
        .hist-card {
          border-radius: 1.25rem;
          background: var(--surface-panel); border: 1px solid var(--border-soft);
          overflow: hidden;
        }
        .hist-head {
          display: flex; align-items: center; justify-content: space-between;
          padding: 1.5rem 1.5rem 1rem;
        }
        .hist-new-btn {
          display: inline-flex; align-items: center; gap: .35rem;
          padding: .45rem .9rem; border-radius: 999px; font-size: .78rem; font-weight: 600;
          background: var(--surface-soft); border: 1px solid var(--border-strong);
          color: var(--text-primary); text-decoration: none; transition: background .18s;
        }
        .hist-new-btn:hover { background: var(--surface-panel-hover); }

        .hist-table-wrap { overflow-x: auto; }
        .hist-table { width: 100%; border-collapse: collapse; }
        .hist-table thead tr { border-bottom: 1px solid var(--border-soft); }
        .hist-table th {
          padding: .65rem 1rem; text-align: left;
          font-size: .65rem; font-weight: 700; text-transform: uppercase; letter-spacing: .1em;
          color: var(--text-muted); white-space: nowrap;
        }
        .hist-table th:first-child { padding-left: 1.5rem; }
        .hist-table th:last-child { padding-right: 1.5rem; }

        .hist-row {
          border-bottom: 1px solid var(--border-soft);
          transition: background .18s; cursor: pointer;
        }
        .hist-row:last-child { border-bottom: none; }
        .hist-row:hover { background: var(--surface-soft); }
        .hist-table td { padding: .85rem 1rem; vertical-align: middle; }
        .hist-table td:first-child { padding-left: 1.5rem; }
        .hist-table td:last-child { padding-right: 1.5rem; }

        .hist-title { font-size: .84rem; font-weight: 600; margin: 0; color: var(--text-primary); max-width: 320px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .hist-domain { font-size: .7rem; color: var(--text-muted); margin: .15rem 0 0; }
        .hist-type-chip {
          font-size: .65rem; font-weight: 700; text-transform: uppercase; letter-spacing: .08em;
          padding: .25rem .6rem; border-radius: 999px;
          background: var(--surface-soft); border: 1px solid var(--border-strong);
          color: var(--text-secondary); white-space: nowrap;
        }
        .hist-date { font-size: .72rem; color: var(--text-muted); white-space: nowrap; }

        .verdict-badge {
          display: inline-flex; align-items: center;
          font-size: .72rem; font-weight: 700; padding: .3rem .75rem; border-radius: 999px;
          white-space: nowrap;
        }

        .hist-view-btn {
          display: inline-flex; align-items: center; gap: .25rem;
          font-size: .76rem; font-weight: 600; color: var(--accent); text-decoration: none;
          padding: .35rem .7rem; border-radius: .5rem;
          transition: background .15s, gap .2s;
        }
        .hist-view-btn:hover { background: var(--accent-soft); gap: .45rem; }

        /* Score ring */
        .score-ring-wrap { position: relative; display: inline-flex; align-items: center; justify-content: center; }
        .score-ring-svg { display: block; }
        .score-ring-val {
          position: absolute; font-size: .65rem; font-weight: 800;
          letter-spacing: -.02em;
        }

        /* Empty state */
        .hist-empty {
          display: flex; flex-direction: column; align-items: center; gap: .85rem;
          padding: 3.5rem 2rem; text-align: center;
        }
        .hist-empty-icon {
          width: 72px; height: 72px; border-radius: 50%;
          background: var(--surface-soft); border: 1px solid var(--border-strong);
          display: flex; align-items: center; justify-content: center;
          color: var(--text-muted);
        }
        .hist-empty-title { font-size: 1.05rem; font-weight: 700; margin: 0; }
        .hist-empty-sub { font-size: .84rem; color: var(--text-muted); max-width: 320px; line-height: 1.6; margin: 0; }
        .hist-empty-cta {
          display: inline-flex; align-items: center; gap: .4rem;
          padding: .65rem 1.35rem; border-radius: 999px; font-size: .84rem; font-weight: 700;
          background: linear-gradient(135deg, var(--accent), #0891b2);
          color: #fff; text-decoration: none;
          box-shadow: 0 4px 16px rgba(15,118,110,.28); transition: transform .2s;
        }
        .hist-empty-cta:hover { transform: translateY(-2px); }
      `}</style>
    </ProtectedRoute>
  );
}

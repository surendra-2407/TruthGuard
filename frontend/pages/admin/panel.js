import Head from "next/head";
import Link from "next/link";
import { useEffect, useState } from "react";

import AdminRoute from "../../components/AdminRoute";
import { fetchAdminOverview, fetchAllUsers, fetchUserDetails, fetchDatabaseStats, syncDataToSupabase } from "../../services/api";
import { useAuth } from "../../utils/auth";
import { formatDate, verdictTone } from "../../utils/formatters";

function StatCard({ label, value, icon, color }) {
  return (
    <div className="ap-stat">
      <div className="ap-stat-icon" style={{ background: color + "18", color }}>{icon}</div>
      <p className="ap-stat-label">{label}</p>
      <p className="ap-stat-val">{value ?? "—"}</p>
    </div>
  );
}

export default function AdminPanelPage() {
  const { logout } = useAuth();
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userDetails, setUserDetails] = useState(null);
  const [databaseStats, setDatabaseStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [syncMsg, setSyncMsg] = useState("");
  const [confirmModal, setConfirmModal] = useState(null);

  useEffect(() => { loadAdminData(); }, []);

  const loadAdminData = async () => {
    setLoading(true); setError("");
    try {
      const [ov, us, db] = await Promise.all([fetchAdminOverview(), fetchAllUsers(), fetchDatabaseStats()]);
      setOverview(ov); setUsers(us.users || []); setDatabaseStats(db);
    } catch (e) { setError(e.response?.data?.message || "Could not load admin data."); }
    finally { setLoading(false); }
  };

  const handleUserClick = async (userId) => {
    try { const d = await fetchUserDetails(userId); setUserDetails(d); setSelectedUser(userId); setActiveTab("user-details"); }
    catch (e) { setError(e.response?.data?.message || "Could not load user details."); }
  };

  const handleSync = async () => {
    setSyncing(true); setError(""); setSyncMsg("");
    try { const r = await syncDataToSupabase(); setSyncMsg(`Synced ${r.users} users, ${r.articles} articles, ${r.analyses} analyses.`); await loadAdminData(); }
    catch (e) { setError(e.response?.data?.message || "Sync failed."); }
    finally { setSyncing(false); }
  };

  const statusDot = (s) => {
    if (s === "ready" || s === "connected") return "#16a34a";
    if (s === "error" || s === "not_ready") return "#dc2626";
    return "#d97706";
  };

  const TABS = [
    { id: "overview", label: "Overview" },
    { id: "users", label: `Users (${users.length})` },
    { id: "database", label: "Database" },
    ...(selectedUser ? [{ id: "user-details", label: "User Details" }] : []),
  ];

  return (
    <AdminRoute>
      <Head><title>Admin Panel | TruthGuard</title></Head>
      <div className="ap-root">

        {/* ── HERO HEADER ────────────────────────────────────── */}
        <section className="ap-hero">
          <div className="ap-hero-bg" aria-hidden="true" />
          <div className="ap-hero-glow" aria-hidden="true" />
          <div className="ap-hero-content">
            <div className="ap-hero-badge">
              <span className="ap-badge-dot" />
              Admin Console
            </div>
            <h1 className="ap-hero-title" style={{ fontFamily: "'Syne', sans-serif" }}>Platform Management</h1>
            <p className="ap-hero-sub">Monitor users, database health, and platform analytics in real-time.</p>
            {overview && (
              <div className="ap-hero-stats">
                <StatCard label="Total Users" value={overview.stats.users} color="#0f766e"
                  icon={<svg viewBox="0 0 24 24" fill="none" width="20" height="20"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/><circle cx="9" cy="7" r="4" stroke="currentColor" strokeWidth="2"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>} />
                <StatCard label="Analyses" value={overview.stats.analyses} color="#0891b2"
                  icon={<svg viewBox="0 0 24 24" fill="none" width="20" height="20"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2"/><path d="m16.5 16.5 4 4" stroke="currentColor" strokeLinecap="round" strokeWidth="2"/></svg>} />
                <StatCard label="Articles" value={overview.stats.articles} color="#7c3aed"
                  icon={<svg viewBox="0 0 24 24" fill="none" width="20" height="20"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/><polyline points="14 2 14 8 20 8" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>} />
                <StatCard label="Admins" value={overview.stats.admins} color="#d97706"
                  icon={<svg viewBox="0 0 24 24" fill="none" width="20" height="20"><path d="M12 2 4 6v5c0 5.25 3.5 10.15 8 11.5C17.5 21.15 21 16.25 21 11V6l-9-4Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2"/></svg>} />
              </div>
            )}
          </div>
          <div className="ap-hero-actions">
            <button onClick={loadAdminData} className="ap-btn-ghost"
              style={{ display: "inline-flex", alignItems: "center", gap: ".4rem", whiteSpace: "nowrap" }}
            >
              <svg viewBox="0 0 24 24" fill="none" width="16" height="16"><path d="M23 4v6h-6M1 20v-6h6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
              Refresh
            </button>
            <Link href="/admin/payments" className="ap-btn-primary"
              style={{ display: "inline-flex", alignItems: "center", gap: ".45rem", whiteSpace: "nowrap" }}
            >
              <svg viewBox="0 0 24 24" fill="none" width="16" height="16"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" stroke="currentColor" strokeLinecap="round" strokeWidth="2"/></svg>
              Pending Payments
            </Link>
            <button onClick={logout} className="ap-btn-danger"
              style={{ display: "inline-flex", alignItems: "center", whiteSpace: "nowrap" }}
            >Sign Out</button>
          </div>
        </section>

        {/* ── TABS ───────────────────────────────────────────── */}
        <section className="ap-tabs-wrap">
          <div className="ap-tabs" role="tablist">
            {TABS.map(t => (
              <button key={t.id} role="tab" aria-selected={activeTab===t.id}
                onClick={() => setActiveTab(t.id)}
                className={`ap-tab ${activeTab===t.id?"ap-tab-active":""}`}>
                {t.label}
              </button>
            ))}
          </div>
        </section>

        {/* ── ERROR ──────────────────────────────────────────── */}
        {error && <div className="ap-error" role="alert">{error}</div>}

        {/* ── LOADING ────────────────────────────────────────── */}
        {loading && (
          <div className="theme-panel p-10 text-center">
            <div className="ap-spinner" aria-hidden="true" />
            <p className="mt-4 theme-text-secondary text-sm">Loading admin data…</p>
          </div>
        )}

        {!loading && !error && (
          <>
            {/* OVERVIEW TAB */}
            {activeTab==="overview" && overview && (
              <div className="grid gap-6">
                <section className="theme-panel p-6">
                  <div className="flex items-center gap-2 mb-5">
                    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 theme-accent"><path d="M3 3v18h18" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/><path d="m7 16 4-4 4 4 4-4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                    <h2 className="text-base font-semibold">Recent Analyses</h2>
                  </div>
                  <div className="space-y-3">
                    {overview.recentAnalyses.map((a) => (
                      <div key={a.id} className="ap-analysis-row">
                        <div className="ap-row-accent" style={{ background: a.verdict==="Real"?"#16a34a":a.verdict==="Fake"?"#dc2626":"#d97706" }} />
                        <div className="flex-1 px-4 py-3 flex items-center justify-between flex-wrap gap-3">
                          <div>
                            <p className="font-medium text-sm">{a.title}</p>
                            <p className="theme-text-muted text-xs mt-1">{formatDate(a.analysisDate)}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${verdictTone(a.verdict)}`}>{a.verdict}</span>
                            <span className="theme-card-muted rounded-full px-3 py-1 text-xs font-medium">Score {a.credibilityScore}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {/* USERS TAB */}
            {activeTab==="users" && (
              <section className="theme-panel p-6">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <p className="ap-eyebrow">User Management</p>
                    <h2 className="text-base font-semibold mt-1">All Users</h2>
                  </div>
                  <span className="theme-accent-pill rounded-full px-3 py-1 text-xs font-semibold">{users.length} users</span>
                </div>
                <div className="space-y-2">
                  {users.map(u => (
                    <button key={u.id} onClick={() => handleUserClick(u.id)} className="ap-user-row w-full text-left">
                      <div className="ap-avatar" style={{ background: u.role==="admin"?"rgba(217,119,6,.15)":u.role==="pro"?"rgba(245,158,11,.15)":"rgba(15,118,110,.15)", color: u.role==="admin"?"#d97706":u.role==="pro"?"#f59e0b":"#0f766e" }}>
                        {u.name?.charAt(0)?.toUpperCase() || "U"}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-medium text-sm">{u.name}</p>
                          {/* Role badge */}
                          <span className="ap-role-badge" style={{
                            background: u.role==="admin"?"rgba(217,119,6,.15)":u.role==="pro"?"rgba(245,158,11,.13)":"rgba(15,118,110,.12)",
                            color: u.role==="admin"?"#d97706":u.role==="pro"?"#f59e0b":"#0f766e",
                            border: `1px solid ${u.role==="admin"?"rgba(217,119,6,.25)":u.role==="pro"?"rgba(245,158,11,.25)":"rgba(15,118,110,.2)"}`
                          }}>
                            {u.role==="admin"?"🛡 Admin":u.role==="pro"?"⚡ Pro":"Free"}
                          </span>
                          {u.provider && <span className="ap-role-badge" style={{ background:"rgba(129,140,248,.12)",color:"#818cf8",border:"1px solid rgba(129,140,248,.2)" }}>{u.provider}</span>}
                        </div>
                        <p className="theme-text-secondary text-xs mt-0.5">{u.email}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="theme-text-muted text-xs">{formatDate(u.createdAt)}</p>
                        <p className="theme-accent text-xs mt-1 font-medium">View details →</p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* DATABASE TAB */}
            {activeTab==="database" && databaseStats && (
              <div className="grid gap-6">
                <div className="grid gap-4 md:grid-cols-2">
                  {[{ label:"Supabase (Primary)", data:databaseStats.supabase }, { label:"MongoDB (Backup)", data:databaseStats.mongodb }].map(({ label, data }) => (
                    <div key={label} className="theme-panel p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold">{label}</h3>
                        <span className="ap-status-dot" style={{ background: statusDot(data.status) }} title={data.status} />
                      </div>
                      <div className="space-y-3 text-sm">
                        <div className="flex justify-between"><span className="theme-text-secondary">Status</span><span className="font-medium capitalize" style={{ color: statusDot(data.status) }}>{data.status?.replace("_"," ")}</span></div>
                        {data.enabled && <>
                          <div className="flex justify-between"><span className="theme-text-secondary">Users</span><span className="font-medium">{data.users ?? 0}</span></div>
                          <div className="flex justify-between"><span className="theme-text-secondary">Analyses</span><span className="font-medium">{data.analyses ?? 0}</span></div>
                          {data.articles != null && <div className="flex justify-between"><span className="theme-text-secondary">Articles</span><span className="font-medium">{data.articles}</span></div>}
                        </>}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="theme-panel p-6">
                  <h3 className="font-semibold mb-2">Data Synchronization</h3>
                  <p className="theme-text-secondary text-sm mb-4">Sync existing MongoDB data to Supabase. Copies all users, articles, and analyses to the primary database.</p>
                  {syncMsg && <div className="ap-sync-msg mb-4">{syncMsg}</div>}
                  <button onClick={handleSync} disabled={syncing || !databaseStats?.supabase?.enabled} className="ap-btn-primary">
                    {syncing ? <><span className="ap-spinner-sm" /> Syncing…</> : "Sync MongoDB → Supabase"}
                  </button>
                </div>
              </div>
            )}

            {/* USER DETAILS TAB */}
            {activeTab==="user-details" && userDetails && (
              <section className="theme-panel p-6">
                <button onClick={() => setActiveTab("users")} className="ap-btn-ghost mb-5">← Back to Users</button>
                <h2 className="font-semibold text-lg mb-5">User Details</h2>
                <div className="grid gap-4">
                  <div className="theme-card-muted rounded-2xl p-5">
                    <h3 className="font-semibold mb-4 text-sm uppercase tracking-widest theme-text-muted">Profile</h3>
                    <div className="grid gap-3 md:grid-cols-2 text-sm">
                      <div><p className="theme-text-muted text-xs mb-1">Name</p><p className="font-medium">{userDetails.user.name}</p></div>
                      <div><p className="theme-text-muted text-xs mb-1">Email</p><p className="font-medium">{userDetails.user.email}</p></div>
                      <div><p className="theme-text-muted text-xs mb-1">Source</p><p className="font-medium">{userDetails.user.source}</p></div>
                      <div><p className="theme-text-muted text-xs mb-1">Member Since</p><p className="font-medium">{formatDate(userDetails.user.createdAt)}</p></div>
                    </div>
                  </div>
                  <div className="theme-card-alt rounded-2xl p-5">
                    <h3 className="font-semibold mb-4 text-sm uppercase tracking-widest theme-text-muted">Analysis History ({userDetails.totalAnalyses})</h3>
                    <div className="space-y-2">
                      {userDetails.analyses.map(a => (
                        <div key={a.id} className="ap-analysis-row">
                          <div className="ap-row-accent" style={{ background: a.verdict==="Real"?"#16a34a":a.verdict==="Fake"?"#dc2626":"#d97706" }} />
                          <div className="flex-1 px-4 py-3 flex items-center justify-between gap-3">
                            <div><p className="font-medium text-sm">{a.inputType}</p><p className="theme-text-muted text-xs">{formatDate(a.analysisDate)}</p></div>
                            <div className="flex items-center gap-2">
                              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${verdictTone(a.verdict)}`}>{a.verdict}</span>
                              <span className="theme-card-muted rounded-full px-3 py-1 text-xs">{a.credibilityScore}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </div>

      <style jsx>{`
        .ap-root { display:flex;flex-direction:column;gap:1.25rem; }

        /* HERO */
        .ap-hero {
          position:relative;overflow:hidden;border-radius:2rem;padding:2.5rem 2rem;
          background:var(--surface-panel);border:1px solid var(--border-soft);backdrop-filter:blur(16px);
          display:flex;flex-direction:column;gap:1.5rem;
        }
        @media (min-width:768px) { .ap-hero { flex-direction:row;align-items:flex-start;justify-content:space-between; } }
        .ap-hero-bg {
          position:absolute;inset:0;pointer-events:none;
          background-image:linear-gradient(var(--accent-border) 1px, transparent 1px),
            linear-gradient(90deg, var(--accent-border) 1px, transparent 1px);
          background-size:44px 44px;opacity:.2;
          animation:ap-grid 22s linear infinite;
        }
        @keyframes ap-grid { from{background-position:0 0} to{background-position:44px 44px} }
        .ap-hero-glow {
          position:absolute;top:-60px;right:0;width:320px;height:320px;border-radius:50%;
          background:radial-gradient(circle,rgba(15,118,110,.18) 0%,transparent 65%);
          filter:blur(40px);pointer-events:none;
        }
        .ap-hero-content { position:relative;z-index:1;display:flex;flex-direction:column;gap:1rem; }
        .ap-hero-badge {
          display:inline-flex;align-items:center;gap:.45rem;padding:.28rem .8rem;border-radius:999px;
          background:var(--accent-soft);border:1px solid var(--accent-border);
          color:var(--accent);font-size:.68rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;width:fit-content;
        }
        .ap-badge-dot { width:6px;height:6px;border-radius:50%;background:var(--accent);animation:ap-dot 2s ease-in-out infinite; }
        @keyframes ap-dot { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.4;transform:scale(1.5)} }
        .ap-hero-title { font-size:clamp(1.6rem,3vw,2.2rem);font-weight:800;letter-spacing:-.02em;color:var(--text-primary);margin:0; }
        .ap-hero-sub { font-size:.9rem;color:var(--text-secondary);margin:0;max-width:480px; }

        /* Stat cards in hero */
        .ap-hero-stats { display:grid;grid-template-columns:repeat(2,1fr);gap:.65rem;max-width:520px; }
        @media (min-width:640px) { .ap-hero-stats { grid-template-columns:repeat(4,1fr); } }
        .ap-stat {
          background:var(--surface-soft);border:1px solid var(--border-strong);border-radius:1rem;
          padding:.85rem 1rem;display:flex;flex-direction:column;gap:.35rem;
        }
        .ap-stat-icon { width:36px;height:36px;border-radius:10px;display:flex;align-items:center;justify-content:center; }
        .ap-stat-label { font-size:.65rem;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:var(--text-muted); }
        .ap-stat-val { font-size:1.55rem;font-weight:800;margin:0;letter-spacing:-.02em;color:var(--text-primary); }

        .ap-hero-actions { position:relative;z-index:1;display:flex;flex-wrap:wrap;gap:.6rem;align-items:flex-start; }
        .ap-btn-primary {
          display:inline-flex;align-items:center;gap:.45rem;padding:.65rem 1.2rem;border-radius:999px;
          background:linear-gradient(135deg,var(--accent),#0891b2);color:#fff;font-weight:700;font-size:.84rem;
          text-decoration:none;border:none;cursor:pointer;transition:transform .2s,opacity .2s;
          box-shadow:0 4px 18px rgba(15,118,110,.32);white-space:nowrap;
        }
        .ap-btn-primary:hover { transform:translateY(-2px);opacity:.92; }
        .ap-btn-ghost {
          display:inline-flex;align-items:center;gap:.4rem;padding:.65rem 1.2rem;border-radius:999px;
          background:var(--surface-panel);border:1px solid var(--border-strong);
          color:var(--text-primary);font-weight:600;font-size:.84rem;cursor:pointer;
          transition:background .2s;white-space:nowrap;
        }
        .ap-btn-ghost:hover { background:var(--surface-panel-hover); }
        .ap-btn-danger {
          display:inline-flex;align-items:center;padding:.65rem 1.2rem;border-radius:999px;
          background:rgba(239,68,68,.08);border:1px solid rgba(239,68,68,.2);
          color:#ef4444;font-weight:600;font-size:.84rem;cursor:pointer;transition:background .2s;
        }
        .ap-btn-danger:hover { background:rgba(239,68,68,.14); }

        /* Tabs */
        .ap-tabs-wrap { background:var(--surface-panel);border:1px solid var(--border-soft);border-radius:1.25rem;padding:.5rem; }
        .ap-tabs { display:flex;flex-wrap:wrap;gap:.25rem; }
        .ap-tab { padding:.55rem 1.1rem;border-radius:.875rem;font-size:.84rem;font-weight:600;cursor:pointer;border:none;background:transparent;color:var(--text-secondary);transition:background .18s,color .18s; }
        .ap-tab:hover { background:var(--surface-soft);color:var(--text-primary); }
        .ap-tab-active { background:var(--accent-soft)!important;color:var(--accent)!important;border:1px solid var(--accent-border); }

        /* Error */
        .ap-error { padding:1rem 1.5rem;border-radius:1.5rem;background:rgba(239,68,68,.06);border:1px solid rgba(239,68,68,.2);color:#dc2626;font-size:.875rem; }

        /* Spinner */
        .ap-spinner { width:34px;height:34px;border-radius:50%;border:3px solid var(--border-strong);border-top-color:var(--accent);animation:ap-spin .75s linear infinite;margin:0 auto; }
        .ap-spinner-sm { display:inline-block;width:14px;height:14px;border-radius:50%;border:2px solid rgba(255,255,255,.3);border-top-color:#fff;animation:ap-spin .7s linear infinite; }
        @keyframes ap-spin { to{transform:rotate(360deg)} }

        /* Analysis row */
        .ap-analysis-row { display:flex;align-items:stretch;border-radius:1rem;overflow:hidden;background:var(--surface-soft);border:1px solid var(--border-strong); }
        .ap-row-accent { width:4px;flex-shrink:0; }

        /* User row */
        .ap-user-row {
          display:flex;align-items:center;gap:.85rem;padding:.85rem 1rem;border-radius:1rem;
          background:var(--surface-soft);border:1px solid var(--border-strong);
          cursor:pointer;transition:background .18s,border-color .18s;
        }
        .ap-user-row:hover { background:var(--surface-panel-hover);border-color:var(--accent-border); }
        .ap-avatar { width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:1rem;flex-shrink:0; }
        .ap-role-badge { font-size:.65rem;font-weight:700;padding:.18rem .55rem;border-radius:999px;text-transform:uppercase;letter-spacing:.05em; }

        /* DB status dot */
        .ap-status-dot { width:10px;height:10px;border-radius:50%;display:inline-block; }

        /* Sync msg */
        .ap-sync-msg { padding:.75rem 1rem;border-radius:.875rem;background:rgba(22,163,74,.08);border:1px solid rgba(22,163,74,.2);color:#16a34a;font-size:.85rem; }

        /* Eyebrow label */
        .ap-eyebrow {
          font-size: .62rem; font-weight: 700; text-transform: uppercase; letter-spacing: .14em;
          color: var(--accent); background: var(--accent-soft); border: 1px solid var(--accent-border);
          border-radius: 999px; padding: .16rem .6rem; display: inline-block; width: fit-content;
        }
      `}</style>
    </AdminRoute>
  );
}

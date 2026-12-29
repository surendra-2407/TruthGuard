import Head from "next/head";
import { useRouter } from "next/router";
import { useState } from "react";
import { adminLoginUser } from "../services/api";
import { useAuth } from "../utils/auth";

export default function AdminPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPopup, setShowPopup] = useState(false);
  const [shake, setShake] = useState(false);

  const triggerShake = () => { setShake(true); setTimeout(() => setShake(false), 600); };

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true); setError(""); setShowPopup(false);
    try {
      const session = await adminLoginUser(form);
      login(session); router.push("/admin/panel");
    } catch (err) {
      const status = err.response?.status;
      const msg = err.response?.data?.message || "Admin login failed.";
      if (status === 403) { setShowPopup(true); } else { setError(msg); triggerShake(); }
    } finally { setLoading(false); }
  };

  return (
    <>
      <Head><title>Admin Panel | TruthGuard</title></Head>

      {/* Popup */}
      {showPopup && (
        <div className="adm-overlay">
          <div className="adm-popup">
            <div className="adm-popup-icon">
              <svg viewBox="0 0 24 24" fill="none" width="32" height="32"><path d="M12 1 3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2"/><path d="M9 12h1m4 0h1M12 9v4" stroke="currentColor" strokeLinecap="round" strokeWidth="2"/></svg>
            </div>
            <h2 className="adm-popup-title">Access Restricted</h2>
            <p className="adm-popup-text">
              This panel is only accessible to <strong>authorised administrators</strong>. Your account does not have admin privileges.
            </p>
            <button onClick={() => setShowPopup(false)} className="adm-popup-btn">Understood</button>
          </div>
        </div>
      )}

      <div className="adm-page">
        {/* Background decoration */}
        <div className="adm-bg-grid" aria-hidden="true" />
        <div className="adm-bg-glow" aria-hidden="true" />
        {[...Array(10)].map((_, i) => <span key={i} className="adm-particle" style={{"--i": i}} aria-hidden="true" />)}

        <div className={`adm-card ${shake ? "adm-shake" : ""}`}>
          {/* Shield icon with rings */}
          <div className="adm-shield-wrap">
            <div className="adm-ring adm-ring-1" aria-hidden="true" />
            <div className="adm-ring adm-ring-2" aria-hidden="true" />
            <div className="adm-shield-core">
              <svg viewBox="0 0 24 24" fill="none" width="32" height="32"><path d="M12 2 4 6v5c0 5.25 3.5 10.15 8 11.5C17.5 21.15 21 16.25 21 11V6l-9-4Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.8"/><path d="m9 12 2 2 4-4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"/></svg>
            </div>
          </div>

          <h1 className="adm-title">Admin Access</h1>
          <p className="adm-sub">Restricted — authorised personnel only</p>

          <form className="adm-form" onSubmit={handleSubmit}>
            <div className="adm-field">
              <label className="adm-label" htmlFor="admin-email">Admin Email</label>
              <input id="admin-email" type="email" name="email" value={form.email}
                onChange={e => setForm(f => ({...f, email: e.target.value}))}
                className="adm-input" placeholder="admin@truthguard.io" required />
            </div>
            <div className="adm-field">
              <label className="adm-label" htmlFor="admin-password">Password</label>
              <input id="admin-password" type="password" name="password" value={form.password}
                onChange={e => setForm(f => ({...f, password: e.target.value}))}
                className="adm-input" placeholder="••••••••" required />
            </div>

            {error && (
              <div className="adm-error" role="alert"
                style={{ display: "flex", alignItems: "center", gap: ".5rem" }}
              >
                <svg viewBox="0 0 24 24" fill="none" width="16" height="16" style={{ flexShrink: 0 }}><path d="M12 9v4M12 17h.01" stroke="currentColor" strokeLinecap="round" strokeWidth="2"/><path d="m10.29 3.86-8.38 14.5A2 2 0 0 0 3.63 21h16.74a2 2 0 0 0 1.72-3.01L13.71 3.86a2 2 0 0 0-3.42 0Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2"/></svg>
                {error}
              </div>
            )}

            <button type="submit" id="admin-submit" disabled={loading} className="adm-btn"
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: ".45rem" }}
            >
              {loading ? (
                <><span className="adm-btn-spinner" aria-hidden="true" />Verifying…</>
              ) : (
                <><svg viewBox="0 0 24 24" fill="none" width="16" height="16"><path d="M12 2 4 6v5c0 5.25 3.5 10.15 8 11.5C17.5 21.15 21 16.25 21 11V6l-9-4Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2"/></svg>Sign in as Admin</>
              )}
            </button>
          </form>
        </div>
      </div>

      <style jsx>{`
        .adm-page {
          position: fixed; inset: 0; display: flex; align-items: center; justify-content: center;
          background: #060d1a; overflow: hidden;
        }
        .adm-bg-grid {
          position: absolute; inset: 0; pointer-events: none;
          background-image: linear-gradient(rgba(15,118,110,.08) 1px, transparent 1px),
            linear-gradient(90deg, rgba(15,118,110,.08) 1px, transparent 1px);
          background-size: 44px 44px;
        }
        .adm-bg-glow {
          position: absolute; top: -20%; left: 50%; transform: translateX(-50%);
          width: 600px; height: 400px; border-radius: 50%;
          background: radial-gradient(ellipse, rgba(239,68,68,.12) 0%, rgba(15,118,110,.08) 45%, transparent 70%);
          filter: blur(60px); pointer-events: none;
        }
        .adm-particle {
          position: absolute; border-radius: 50%; background: rgba(15,118,110,.4);
          width: calc(2px + var(--i) * .4px); height: calc(2px + var(--i) * .4px);
          top: calc(5% + var(--i) * 9%); left: calc(5% + var(--i) * 9%);
          animation: adm-drift calc(5s + var(--i) * .9s) ease-in-out infinite alternate;
        }
        @keyframes adm-drift { from{opacity:.1;transform:translate(0,0)} to{opacity:.35;transform:translate(20px,-30px)} }

        .adm-card {
          position: relative; z-index: 1;
          background: rgba(13,22,45,.85); backdrop-filter: blur(24px);
          border: 1px solid rgba(255,255,255,.1); border-radius: 2rem;
          padding: 2.5rem 2rem; width: 100%; max-width: 420px;
          display: flex; flex-direction: column; align-items: center; gap: 1.25rem;
          box-shadow: 0 24px 80px rgba(0,0,0,.5);
        }
        .adm-shake { animation: adm-shake .5s ease; }
        @keyframes adm-shake {
          0%,100%{transform:translateX(0)} 20%{transform:translateX(-8px)} 40%{transform:translateX(8px)}
          60%{transform:translateX(-5px)} 80%{transform:translateX(5px)}
        }

        /* Shield */
        .adm-shield-wrap { position:relative;width:100px;height:100px;display:flex;align-items:center;justify-content:center;margin-bottom:.5rem; }
        .adm-ring { position:absolute;top:50%;left:50%;border-radius:50%;border:1px solid rgba(15,118,110,.3);transform:translate(-50%,-50%); }
        .adm-ring-1 { width:100%;height:100%;animation:adm-spin 16s linear infinite; border-style:dashed; }
        .adm-ring-2 { width:72%;height:72%;animation:adm-spin 10s linear infinite reverse;opacity:.6; }
        @keyframes adm-spin { from{transform:translate(-50%,-50%) rotate(0)} to{transform:translate(-50%,-50%) rotate(360deg)} }
        .adm-shield-core {
          width:64px;height:64px;border-radius:50%;
          background:linear-gradient(135deg,rgba(239,68,68,.15),rgba(15,118,110,.2));
          border:1px solid rgba(239,68,68,.3); display:flex;align-items:center;justify-content:center;
          box-shadow:0 0 32px rgba(239,68,68,.2),0 0 64px rgba(15,118,110,.1);
          animation:adm-glow 3s ease-in-out infinite;
        }
        @keyframes adm-glow {
          0%,100%{box-shadow:0 0 32px rgba(239,68,68,.2),0 0 64px rgba(15,118,110,.1)}
          50%{box-shadow:0 0 48px rgba(239,68,68,.35),0 0 80px rgba(15,118,110,.18)}
        }
        .adm-shield-ico { width:28px;height:28px;color:rgba(239,68,68,.8); }

        .adm-title { font-size:1.65rem;font-weight:800;color:#f8fbff;margin:0;letter-spacing:-.02em; }
        .adm-sub { font-size:.8rem;color:rgba(203,213,225,.5);margin:0;letter-spacing:.05em; }

        .adm-form { width:100%;display:flex;flex-direction:column;gap:1rem; }
        .adm-field { display:flex;flex-direction:column;gap:.4rem; }
        .adm-label { font-size:.68rem;font-weight:700;text-transform:uppercase;letter-spacing:.12em;color:rgba(203,213,225,.5); }
        .adm-input {
          width:100%;padding:.75rem 1rem;border-radius:.875rem;
          background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);
          color:#f8fbff;font-size:.9rem;outline:none;transition:border-color .2s,box-shadow .2s;
        }
        .adm-input::placeholder { color:rgba(203,213,225,.25); }
        .adm-input:focus { border-color:rgba(15,118,110,.5);box-shadow:0 0 0 3px rgba(15,118,110,.12); }

        .adm-error {
          display:flex;align-items:center;gap:.6rem;padding:.75rem 1rem;border-radius:.875rem;
          background:rgba(239,68,68,.08);border:1px solid rgba(239,68,68,.2);
          color:#f87171;font-size:.82rem;
        }

        .adm-btn {
          display:flex;align-items:center;justify-content:center;gap:.5rem;
          width:100%;padding:.85rem;border-radius:.875rem;
          background:linear-gradient(135deg,var(--accent,#0f766e),#0891b2);
          color:#fff;font-weight:700;font-size:.9rem;border:none;cursor:pointer;
          transition:opacity .2s,transform .2s;
        }
        .adm-btn:hover:not(:disabled) { opacity:.9;transform:translateY(-1px); }
        .adm-btn:disabled { opacity:.5;cursor:not-allowed; }
        .adm-btn-spinner {
          width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,.3);
          border-top-color:#fff;animation:adm-spin-f .7s linear infinite;
        }
        @keyframes adm-spin-f { to{transform:rotate(360deg)} }

        /* Popup */
        .adm-overlay { position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.7);backdrop-filter:blur(4px); }
        .adm-popup {
          background:rgba(13,22,45,.95);backdrop-filter:blur(24px);border:1px solid rgba(255,255,255,.1);
          border-radius:1.75rem;padding:2.5rem 2rem;max-width:360px;width:100%;text-align:center;
          display:flex;flex-direction:column;align-items:center;gap:1rem;
          box-shadow:0 24px 80px rgba(0,0,0,.5);
          animation:adm-pop-in .3s ease;
        }
        @keyframes adm-pop-in { from{opacity:0;transform:scale(.9)} to{opacity:1;transform:scale(1)} }
        .adm-popup-icon { width:64px;height:64px;border-radius:50%;background:rgba(239,68,68,.1);border:1px solid rgba(239,68,68,.2);display:flex;align-items:center;justify-content:center;color:#f87171; }
        .adm-popup-title { font-size:1.4rem;font-weight:800;color:#f8fbff;margin:0; }
        .adm-popup-text { font-size:.85rem;color:rgba(203,213,225,.7);line-height:1.65;margin:0; }
        .adm-popup-btn {
          padding:.75rem 2rem;border-radius:999px;background:linear-gradient(135deg,var(--accent,#0f766e),#0891b2);
          color:#fff;font-weight:700;font-size:.88rem;border:none;cursor:pointer;transition:opacity .2s;
        }
        .adm-popup-btn:hover { opacity:.88; }
      `}</style>
    </>
  );
}

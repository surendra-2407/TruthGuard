import React, { useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { submitUpiPayment } from "../services/api";
import { useAuth } from "../utils/auth";

const FEATURES = [
  { icon: "🎥", label: "Unlimited Video Deepfake Detection" },
  { icon: "🔊", label: "Unlimited Audio Deepfake Detection" },
  { icon: "📰", label: "Unlimited News Fact-Checking" },
  { icon: "⚡", label: "Priority AI analysis — no queue" },
  { icon: "🚫", label: "No daily quotas or limits" },
  { icon: "🔄", label: "Bypass cache for fresh results" },
];

const UPI_ID = "surendrap2272@okicici";
const PRICE = "99.00";
const UPI_LINK = `upi://pay?pa=${UPI_ID}&pn=TruthGuard Pro&am=${PRICE}&cu=INR`;
const QR_URL = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(UPI_LINK)}`;

export default function UpgradePage() {
  const router = useRouter();
  const { user } = useAuth();
  const [utrNumber, setUtrNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  if (user && user.role === "pro") { router.push("/dashboard"); return null; }

  const handleSubmit = async (e) => {
    e.preventDefault(); setError("");
    if (utrNumber.length !== 12) { setError("Please enter a valid 12-digit UTR transaction ID."); return; }
    if (!user) { router.push("/login?redirect=/upgrade"); return; }
    try { setLoading(true); await submitUpiPayment(utrNumber); setSuccess(true); }
    catch (err) { setError(err.response?.data?.message || "Failed to submit. Please try again."); }
    finally { setLoading(false); }
  };

  return (
    <div className="up-page">
      <Head>
        <title>Upgrade to Pro | TruthGuard</title>
        <meta name="description" content="Unlock unlimited AI fact-checking, deepfake detection, and news analysis with TruthGuard Pro." />
      </Head>

      {/* Background */}
      <div className="up-bg-grid" aria-hidden="true" />
      <div className="up-glow-tl" aria-hidden="true" />
      <div className="up-glow-br" aria-hidden="true" />

      <div className="up-inner">
        {/* Header */}
        <div className="up-header">
          <Link href="/dashboard" className="up-back">
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4"><path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
            Back to Dashboard
          </Link>
          <div className="up-eyebrow">
            <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
            Unlock Full Access
          </div>
          <h1 className="up-title">
            TruthGuard <span className="up-pro-badge">PRO</span>
          </h1>
          <p className="up-sub">Unlimited AI-powered fact-checking, deepfake detection, and news analysis — no restrictions.</p>
        </div>

        {/* Card grid */}
        <div className="up-grid">
          {/* Left — features */}
          <div className="up-feat-card">
            <div className="up-feat-glow" aria-hidden="true" />
            <div className="up-price-row">
              <span className="up-price">₹99</span>
              <span className="up-price-period">/ month</span>
            </div>
            <ul className="up-feat-list">
              {FEATURES.map(f => (
                <li key={f.label} className="up-feat-item">
                  <span className="up-feat-check" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4"><path d="M20 6 9 17l-5-5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"/></svg>
                  </span>
                  <span>{f.label}</span>
                </li>
              ))}
            </ul>
            <div className="up-trust">
              <span className="up-trust-item">🔒 Secure</span>
              <span className="up-trust-item">✓ Manual Verification</span>
              <span className="up-trust-item">⚡ Instant Activation</span>
            </div>
          </div>

          {/* Right — payment */}
          <div className="up-pay-card">
            {success ? (
              <div className="up-success">
                <div className="up-success-icon">
                  <svg viewBox="0 0 24 24" fill="none" className="h-10 w-10"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/><polyline points="22 4 12 14.01 9 11.01" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                </div>
                <h2 className="up-success-title">Verification Pending</h2>
                <p className="up-success-body">We received your UTR number. Our team will verify the payment within 2–4 hours and activate your Pro account.</p>
                <p className="up-success-note">You will receive an email confirmation once activated.</p>
                <Link href="/dashboard" className="up-success-btn">Return to Dashboard</Link>
              </div>
            ) : (
              <>
                <h2 className="up-pay-title">
                  <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="2" ry="2" stroke="currentColor" strokeWidth="2"/><path d="M1 10h22" stroke="currentColor" strokeWidth="2"/></svg>
                  Secure UPI Payment
                </h2>

                {/* Steps */}
                <div className="up-steps">
                  {[
                    { n:"1", label:"Scan the QR code or use the UPI ID below." },
                    { n:"2", label:"Pay ₹99 via PhonePe, Google Pay, or Paytm." },
                    { n:"3", label:"Copy your 12-digit UTR and submit it below." },
                  ].map(s => (
                    <div key={s.n} className="up-step">
                      <span className="up-step-n">{s.n}</span>
                      <p className="up-step-text">{s.label}</p>
                    </div>
                  ))}
                </div>

                {/* QR section */}
                <div className="up-qr-block">
                  <p className="up-qr-hint">Scan with any UPI app</p>
                  <div className="up-qr-frame">
                    <img src={QR_URL} alt="UPI QR Code" className="up-qr-img" />
                  </div>
                  <div className="up-upi-id">
                    <span className="up-upi-label">UPI ID</span>
                    <code className="up-upi-val">{UPI_ID}</code>
                    <button onClick={() => navigator.clipboard?.writeText(UPI_ID)} className="up-copy-btn" title="Copy UPI ID">
                      <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5"><rect x="9" y="9" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" stroke="currentColor" strokeWidth="2"/></svg>
                    </button>
                  </div>
                  <a href={UPI_LINK} className="up-open-app md:hidden">Open UPI App →</a>
                </div>

                {/* UTR form */}
                <form onSubmit={handleSubmit} className="up-form">
                  <div className="up-field">
                    <label className="up-label" htmlFor="utr-input">
                      Enter 12-Digit UTR (Transaction ID)
                      <span className="up-char-count ml-auto">{utrNumber.length}/12</span>
                    </label>
                    <input id="utr-input" type="text" value={utrNumber}
                      onChange={e => setUtrNumber(e.target.value.replace(/\D/g,"").slice(0,12))}
                      placeholder="123456789012" className="up-input" required />
                    <p className="up-field-hint">Found in your UPI app's transaction history after payment.</p>
                  </div>

                  {error && <div className="up-error" role="alert">{error}</div>}

                  <button type="submit" id="upgrade-submit-btn" disabled={loading || utrNumber.length!==12} className="up-submit">
                    {loading ? (
                      <><span className="up-spinner" aria-hidden="true" /> Submitting…</>
                    ) : (
                      <>Submit for Verification <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg></>
                    )}
                  </button>
                  <p className="up-secure-note">
                    <svg viewBox="0 0 24 24" fill="none" className="h-3 w-3 inline mr-1"><path d="M12 2 4 6v5c0 5.25 3.5 10.15 8 11.5C17.5 21.15 21 16.25 21 11V6l-9-4Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2"/></svg>
                    Secure · Manual verification · Activated within 4 hours
                  </p>
                </form>
              </>
            )}
          </div>
        </div>
      </div>

      <style jsx>{`
        .up-page {
          min-height:100vh;background:var(--bg-base);position:relative;overflow-x:hidden;padding:2rem 0 4rem;
        }
        .up-bg-grid {
          position:fixed;inset:0;pointer-events:none;z-index:0;
          background-image:linear-gradient(var(--accent-border) 1px,transparent 1px),linear-gradient(90deg,var(--accent-border) 1px,transparent 1px);
          background-size:44px 44px;opacity:.15;
        }
        .up-glow-tl { position:fixed;top:-10%;left:-5%;width:500px;height:400px;border-radius:50%;background:radial-gradient(circle,rgba(129,140,248,.12) 0%,transparent 65%);filter:blur(60px);pointer-events:none;z-index:0; }
        .up-glow-br { position:fixed;bottom:-10%;right:-5%;width:400px;height:350px;border-radius:50%;background:radial-gradient(circle,rgba(15,118,110,.12) 0%,transparent 65%);filter:blur(60px);pointer-events:none;z-index:0; }

        .up-inner { position:relative;z-index:1;max-width:1080px;margin:0 auto;padding:0 1.25rem;display:flex;flex-direction:column;gap:2.5rem; }

        .up-header { text-align:center;display:flex;flex-direction:column;align-items:center;gap:1rem; }
        .up-back { display:inline-flex;align-items:center;gap:.4rem;font-size:.82rem;color:var(--text-secondary);text-decoration:none;padding:.4rem .85rem;border-radius:999px;border:1px solid var(--border-soft);transition:background .2s; }
        .up-back:hover { background:var(--surface-soft); }
        .up-eyebrow { display:inline-flex;align-items:center;gap:.4rem;font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.14em;color:var(--accent);background:var(--accent-soft);border:1px solid var(--accent-border);padding:.3rem .9rem;border-radius:999px; }
        .up-title { font-size:clamp(2.2rem,5vw,3.5rem);font-weight:800;letter-spacing:-.025em;color:var(--text-primary);margin:0;line-height:1.12; }
        .up-pro-badge {
          display:inline-block;
          background:linear-gradient(130deg,#818cf8,#6366f1,#0891b2);
          -webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;
          font-style:italic;
        }
        .up-sub { font-size:1rem;color:var(--text-secondary);max-width:540px;line-height:1.75;margin:0; }

        .up-grid { display:grid;gap:1.5rem; }
        @media (min-width:768px) { .up-grid { grid-template-columns:1fr 1fr; } }

        /* Feature card */
        .up-feat-card { position:relative;overflow:hidden;background:var(--surface-panel);border:1px solid var(--border-soft);border-radius:2rem;padding:2rem;display:flex;flex-direction:column;gap:1.5rem; }
        .up-feat-glow { position:absolute;top:-40px;right:-40px;width:220px;height:220px;border-radius:50%;background:radial-gradient(circle,rgba(129,140,248,.14) 0%,transparent 65%);filter:blur(30px);pointer-events:none; }
        .up-price-row { display:flex;align-items:flex-end;gap:.4rem; }
        .up-price { font-size:3.5rem;font-weight:900;letter-spacing:-.04em;color:var(--text-primary);line-height:1; }
        .up-price-period { font-size:.9rem;color:var(--text-secondary);padding-bottom:.4rem; }
        .up-feat-list { list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:.85rem; }
        .up-feat-item { display:flex;align-items:center;gap:.75rem;font-size:.9rem;color:var(--text-primary); }
        .up-feat-check { width:22px;height:22px;border-radius:6px;background:rgba(22,163,74,.12);border:1px solid rgba(22,163,74,.22);display:flex;align-items:center;justify-content:center;color:#16a34a;flex-shrink:0; }
        .up-trust { display:flex;flex-wrap:wrap;gap:.5rem; }
        .up-trust-item { font-size:.7rem;color:var(--text-muted);background:var(--surface-soft);border:1px solid var(--border-strong);padding:.25rem .65rem;border-radius:999px; }

        /* Pay card */
        .up-pay-card { background:var(--surface-panel);border:1px solid var(--border-soft);border-radius:2rem;padding:2rem;display:flex;flex-direction:column;gap:1.25rem; }
        .up-pay-title { display:flex;align-items:center;gap:.6rem;font-size:1.05rem;font-weight:700;color:var(--text-primary);margin:0; }

        .up-steps { display:flex;flex-direction:column;gap:.65rem; }
        .up-step { display:flex;align-items:flex-start;gap:.65rem; }
        .up-step-n { width:22px;height:22px;border-radius:50%;background:var(--accent-soft);border:1px solid var(--accent-border);color:var(--accent);font-size:.7rem;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:.05rem; }
        .up-step-text { font-size:.82rem;color:var(--text-secondary);line-height:1.55;margin:0; }

        .up-qr-block { background:var(--surface-soft);border:1px solid var(--border-strong);border-radius:1.25rem;padding:1.25rem;display:flex;flex-direction:column;align-items:center;gap:.75rem; }
        .up-qr-hint { font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--text-muted); }
        .up-qr-frame { background:#fff;padding:.75rem;border-radius:.875rem;box-shadow:0 4px 16px rgba(0,0,0,.08);transition:transform .2s; }
        .up-qr-frame:hover { transform:scale(1.04); }
        .up-qr-img { width:160px;height:160px;display:block; }
        .up-upi-id { display:flex;align-items:center;gap:.5rem;background:var(--surface-panel);border:1px solid var(--border-strong);border-radius:.75rem;padding:.5rem .85rem; }
        .up-upi-label { font-size:.65rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--text-muted);white-space:nowrap; }
        .up-upi-val { font-family:monospace;font-size:.88rem;font-weight:700;color:var(--text-primary);flex:1; }
        .up-copy-btn { background:var(--surface-soft);border:1px solid var(--border-strong);border-radius:.5rem;padding:.3rem .4rem;cursor:pointer;color:var(--text-secondary);display:flex;align-items:center;transition:background .2s; }
        .up-copy-btn:hover { background:var(--accent-soft);color:var(--accent); }
        .up-open-app { font-size:.82rem;font-weight:700;color:var(--accent);text-decoration:none; }

        .up-form { display:flex;flex-direction:column;gap:.85rem; }
        .up-field { display:flex;flex-direction:column;gap:.4rem; }
        .up-label { display:flex;align-items:center;font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:var(--text-muted); }
        .up-char-count { font-size:.72rem;font-weight:600;color:var(--text-muted); }
        .up-input { padding:.8rem 1rem;border-radius:.875rem;background:var(--input-bg);border:1px solid var(--border-strong);color:var(--text-primary);font-size:1rem;font-family:monospace;letter-spacing:.12em;outline:none;transition:border-color .2s,box-shadow .2s; }
        .up-input::placeholder { color:var(--text-muted);letter-spacing:0; }
        .up-input:focus { border-color:var(--accent);box-shadow:0 0 0 3px var(--ring-focus); }
        .up-field-hint { font-size:.72rem;color:var(--text-muted); }
        .up-error { padding:.75rem 1rem;border-radius:.875rem;background:rgba(239,68,68,.06);border:1px solid rgba(239,68,68,.2);color:#dc2626;font-size:.84rem; }

        .up-submit {
          display:flex;align-items:center;justify-content:center;gap:.5rem;
          padding:.9rem;border-radius:.875rem;
          background:linear-gradient(135deg,var(--accent),#0891b2);
          color:#fff;font-weight:700;font-size:.95rem;border:none;cursor:pointer;
          transition:opacity .2s,transform .2s;box-shadow:0 4px 18px rgba(15,118,110,.3);
        }
        .up-submit:hover:not(:disabled) { opacity:.92;transform:translateY(-1px); }
        .up-submit:disabled { opacity:.5;cursor:not-allowed; }
        .up-spinner { width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,.3);border-top-color:#fff;animation:up-spin .7s linear infinite; }
        @keyframes up-spin { to{transform:rotate(360deg)} }
        .up-secure-note { font-size:.72rem;color:var(--text-muted);text-align:center;margin:0; }

        /* Success */
        .up-success { display:flex;flex-direction:column;align-items:center;text-align:center;gap:1rem;padding:2rem 1rem; }
        .up-success-icon { width:80px;height:80px;border-radius:50%;background:rgba(22,163,74,.1);border:1px solid rgba(22,163,74,.2);display:flex;align-items:center;justify-content:center;color:#16a34a;animation:up-pop .4s ease; }
        @keyframes up-pop { from{transform:scale(.8);opacity:0} to{transform:scale(1);opacity:1} }
        .up-success-title { font-size:1.4rem;font-weight:800;color:var(--text-primary);margin:0; }
        .up-success-body { font-size:.9rem;color:var(--text-secondary);line-height:1.7;margin:0;max-width:320px; }
        .up-success-note { font-size:.8rem;color:var(--text-muted);margin:0; }
        .up-success-btn { display:inline-flex;align-items:center;gap:.4rem;padding:.75rem 1.5rem;border-radius:999px;background:linear-gradient(135deg,var(--accent),#0891b2);color:#fff;font-weight:700;font-size:.9rem;text-decoration:none;margin-top:.5rem; }
      `}</style>
    </div>
  );
}

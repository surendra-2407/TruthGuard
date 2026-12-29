import Head from "next/head";
import Link from "next/link";
import { useEffect, useState } from "react";
import AdminRoute from "../../components/AdminRoute";
import { fetchPendingPayments, approvePayment, rejectPayment } from "../../services/api";
import { formatDate } from "../../utils/formatters";

function ConfirmModal({ title, body, confirmLabel, confirmColor, onConfirm, onCancel, hasInput, inputLabel, inputDefault }) {
  const [val, setVal] = useState(inputDefault || "");
  return (
    <div className="pm-overlay" role="dialog" aria-modal="true">
      <div className="pm-modal">
        <h3 className="pm-modal-title">{title}</h3>
        <p className="pm-modal-body">{body}</p>
        {hasInput && (
          <div className="pm-modal-field">
            <label className="pm-modal-label">{inputLabel}</label>
            <input value={val} onChange={e => setVal(e.target.value)} className="pm-modal-input" autoFocus />
          </div>
        )}
        <div className="pm-modal-actions">
          <button onClick={onCancel} className="pm-modal-cancel">Cancel</button>
          <button onClick={() => onConfirm(val)} className="pm-modal-confirm" style={{ background: confirmColor }}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState(null);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState("");

  useEffect(() => { loadPayments(); }, []);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(""), 3500); };

  const loadPayments = async () => {
    setLoading(true); setError("");
    try { const d = await fetchPendingPayments(); setPayments(d || []); }
    catch (e) { setError(e.response?.data?.message || "Could not load pending payments."); }
    finally { setLoading(false); }
  };

  const handleApprove = (id) => {
    setModal({
      title: "Approve Payment?",
      body: "This will activate TruthGuard Pro for this user. This action cannot be undone.",
      confirmLabel: "Approve & Upgrade",
      confirmColor: "#16a34a",
      onConfirm: async () => {
        setModal(null); setProcessingId(id);
        try { await approvePayment(id); setPayments(p => p.filter(x => x._id !== id)); showToast("✓ Payment approved. User upgraded to Pro."); }
        catch (e) { setError(e.response?.data?.message || "Failed to approve."); }
        finally { setProcessingId(null); }
      }
    });
  };

  const handleReject = (id) => {
    setModal({
      title: "Reject Payment",
      body: "The rejection reason will be sent to the user via email.",
      confirmLabel: "Reject Payment",
      confirmColor: "#dc2626",
      hasInput: true,
      inputLabel: "Rejection reason",
      inputDefault: "Invalid UTR or payment not received.",
      onConfirm: async (reason) => {
        if (!reason) return;
        setModal(null); setProcessingId(id);
        try { await rejectPayment(id, reason); setPayments(p => p.filter(x => x._id !== id)); showToast("Payment rejected and user notified."); }
        catch (e) { setError(e.response?.data?.message || "Failed to reject."); }
        finally { setProcessingId(null); }
      }
    });
  };

  return (
    <AdminRoute>
      <Head><title>Pending Payments | Admin · TruthGuard</title></Head>

      {modal && (
        <ConfirmModal {...modal} onCancel={() => setModal(null)} />
      )}

      {toast && <div className="pm-toast">{toast}</div>}

      <div className="pm-root">
        {/* Header */}
        <section className="pm-header">
          <div className="pm-header-bg" aria-hidden="true" />
          <div className="pm-header-content">
            <div className="pm-eyebrow">
              <svg viewBox="0 0 24 24" fill="none" width="14" height="14"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" stroke="currentColor" strokeLinecap="round" strokeWidth="2"/></svg>
              Admin · Payments
            </div>
            <h1 className="pm-title" style={{ fontFamily: "'Syne', sans-serif" }}>UPI Payment Verification</h1>
            <p className="pm-sub">Review UTR numbers and activate Pro accounts.</p>
          </div>
          <div className="pm-header-actions">
            <Link href="/admin/panel" className="pm-btn-ghost"
              style={{ display: "inline-flex", alignItems: "center", gap: ".4rem", whiteSpace: "nowrap" }}
            >← Admin Panel</Link>
            <button onClick={loadPayments} className="pm-btn-primary"
              style={{ display: "inline-flex", alignItems: "center", gap: ".4rem", whiteSpace: "nowrap" }}
            >Refresh</button>
          </div>
        </section>

        {error && <div className="pm-error" role="alert">{error}</div>}

        {loading ? (
          <div className="theme-panel p-10 text-center">
            <div className="pm-spinner" /><p className="mt-4 theme-text-secondary text-sm">Loading payments…</p>
          </div>
        ) : payments.length === 0 ? (
          <div className="pm-empty">
            <div className="pm-empty-icon">
              <svg viewBox="0 0 24 24" fill="none" width="40" height="40"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/><polyline points="22 4 12 14.01 9 11.01" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
            </div>
            <h3 className="pm-empty-title">All caught up!</h3>
            <p className="pm-empty-sub">No pending payments to review right now.</p>
          </div>
        ) : (
          <div className="pm-grid">
            {payments.map(p => (
              <div key={p._id} className="pm-card">
                <div className="pm-card-top">
                  <div className="pm-pending-badge">
                    <span className="pm-pending-dot" />
                    Pending Verification
                  </div>
                  <span className="pm-date">{formatDate(p.createdAt)}</span>
                </div>
                <div className="pm-user-row">
                  <div className="pm-avatar">{p.user?.name?.charAt(0)?.toUpperCase() || "U"}</div>
                  <div>
                    <p className="pm-user-name">{p.user?.name || "Unknown User"}</p>
                    <p className="pm-user-email">{p.user?.email}</p>
                  </div>
                </div>
                <div className="pm-utr-block">
                  <p className="pm-utr-label">Submitted UTR Number</p>
                  <p className="pm-utr-val">{p.utrNumber}</p>
                </div>
                <div className="pm-actions">
                  <button onClick={() => handleApprove(p._id)} disabled={processingId === p._id} className="pm-approve-btn"
                    style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: ".45rem" }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" width="16" height="16"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/><polyline points="22 4 12 14.01 9 11.01" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                    {processingId===p._id ? "Processing…" : "Approve & Upgrade"}
                  </button>
                  <button onClick={() => handleReject(p._id)} disabled={processingId === p._id} className="pm-reject-btn"
                    style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: ".45rem" }}
                  >
                    <svg viewBox="0 0 24 24" fill="none" width="16" height="16"><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2"/><path d="m15 9-6 6M9 9l6 6" stroke="currentColor" strokeLinecap="round" strokeWidth="2"/></svg>
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <style jsx>{`
        .pm-root { display:flex;flex-direction:column;gap:1.25rem; }

        .pm-header {
          position:relative;overflow:hidden;border-radius:2rem;padding:2rem;
          background:var(--surface-panel);border:1px solid var(--border-soft);backdrop-filter:blur(16px);
          display:flex;flex-direction:column;gap:1.25rem;
        }
        @media (min-width:640px) { .pm-header { flex-direction:row;align-items:center;justify-content:space-between; } }
        .pm-header-bg {
          position:absolute;inset:0;pointer-events:none;
          background-image:linear-gradient(var(--accent-border) 1px,transparent 1px),linear-gradient(90deg,var(--accent-border) 1px,transparent 1px);
          background-size:44px 44px;opacity:.18;
        }
        .pm-header-content { position:relative;z-index:1;display:flex;flex-direction:column;gap:.6rem; }
        .pm-eyebrow { display:inline-flex;align-items:center;gap:.4rem;font-size:.68rem;font-weight:700;text-transform:uppercase;letter-spacing:.12em;color:var(--accent); }
        .pm-title { font-size:clamp(1.4rem,3vw,2rem);font-weight:800;letter-spacing:-.02em;color:var(--text-primary);margin:0; }
        .pm-sub { font-size:.85rem;color:var(--text-secondary);margin:0; }
        .pm-header-actions { position:relative;z-index:1;display:flex;flex-wrap:wrap;gap:.6rem;align-items:center; }

        .pm-btn-primary { display:inline-flex;align-items:center;gap:.4rem;padding:.62rem 1.2rem;border-radius:999px;background:linear-gradient(135deg,var(--accent),#0891b2);color:#fff;font-weight:700;font-size:.84rem;border:none;cursor:pointer;transition:opacity .2s; }
        .pm-btn-primary:hover { opacity:.9; }
        .pm-btn-ghost { display:inline-flex;align-items:center;gap:.4rem;padding:.62rem 1.2rem;border-radius:999px;background:var(--surface-panel);border:1px solid var(--border-strong);color:var(--text-primary);font-weight:600;font-size:.84rem;text-decoration:none;cursor:pointer;transition:background .2s; }
        .pm-btn-ghost:hover { background:var(--surface-panel-hover); }

        .pm-error { padding:1rem 1.5rem;border-radius:1.5rem;background:rgba(239,68,68,.06);border:1px solid rgba(239,68,68,.2);color:#dc2626;font-size:.875rem; }

        .pm-empty { text-align:center;padding:4rem 2rem;background:var(--surface-panel);border:1px solid var(--border-soft);border-radius:2rem;display:flex;flex-direction:column;align-items:center;gap:1rem; }
        .pm-empty-icon { width:72px;height:72px;border-radius:50%;background:rgba(22,163,74,.1);border:1px solid rgba(22,163,74,.2);display:flex;align-items:center;justify-content:center;color:#16a34a; }
        .pm-empty-title { font-size:1.25rem;font-weight:700;color:var(--text-primary);margin:0; }
        .pm-empty-sub { color:var(--text-secondary);font-size:.9rem;margin:0; }

        .pm-grid { display:grid;gap:1rem; }
        .pm-card { background:var(--surface-panel);border:1px solid var(--border-soft);border-radius:1.75rem;padding:1.5rem;display:flex;flex-direction:column;gap:1.1rem; }

        .pm-card-top { display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.5rem; }
        .pm-pending-badge { display:inline-flex;align-items:center;gap:.4rem;padding:.28rem .8rem;border-radius:999px;background:rgba(234,179,8,.08);border:1px solid rgba(234,179,8,.2);color:#ca8a04;font-size:.68rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em; }
        .pm-pending-dot { width:6px;height:6px;border-radius:50%;background:#ca8a04;animation:pm-pulse 2s ease-in-out infinite; }
        @keyframes pm-pulse { 0%,100%{opacity:1} 50%{opacity:.3} }
        .pm-date { font-size:.75rem;color:var(--text-muted); }

        .pm-user-row { display:flex;align-items:center;gap:.85rem; }
        .pm-avatar { width:44px;height:44px;border-radius:50%;background:var(--accent-soft);border:1px solid var(--accent-border);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:1rem;color:var(--accent);flex-shrink:0; }
        .pm-user-name { font-weight:700;font-size:1rem;color:var(--text-primary); }
        .pm-user-email { font-size:.82rem;color:var(--text-secondary); }

        .pm-utr-block { background:var(--surface-soft);border:1px solid var(--border-strong);border-radius:1rem;padding:.85rem 1rem; }
        .pm-utr-label { font-size:.68rem;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:var(--text-muted);margin-bottom:.35rem; }
        .pm-utr-val { font-family:monospace;font-size:1.25rem;font-weight:700;letter-spacing:.12em;color:var(--accent); }

        .pm-actions { display:flex;gap:.65rem;flex-wrap:wrap; }
        .pm-approve-btn { flex:1;min-width:140px;display:inline-flex;align-items:center;justify-content:center;gap:.45rem;padding:.75rem 1.2rem;border-radius:999px;background:rgba(22,163,74,.12);border:1px solid rgba(22,163,74,.25);color:#16a34a;font-weight:700;font-size:.875rem;cursor:pointer;transition:background .2s,border-color .2s;white-space:nowrap; }
        .pm-approve-btn:hover:not(:disabled) { background:rgba(22,163,74,.2);border-color:rgba(22,163,74,.4); }
        .pm-approve-btn:disabled { opacity:.5;cursor:not-allowed; }
        .pm-reject-btn { display:inline-flex;align-items:center;justify-content:center;gap:.45rem;padding:.75rem 1.2rem;border-radius:999px;background:rgba(239,68,68,.08);border:1px solid rgba(239,68,68,.2);color:#ef4444;font-weight:600;font-size:.875rem;cursor:pointer;transition:background .2s;white-space:nowrap; }
        .pm-reject-btn:hover:not(:disabled) { background:rgba(239,68,68,.15); }
        .pm-reject-btn:disabled { opacity:.5;cursor:not-allowed; }

        .pm-spinner { width:32px;height:32px;border-radius:50%;border:3px solid var(--border-strong);border-top-color:var(--accent);animation:pm-spin .75s linear infinite;margin:0 auto; }
        @keyframes pm-spin { to{transform:rotate(360deg)} }

        /* Modal */
        .pm-overlay { position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6);backdrop-filter:blur(4px); }
        .pm-modal { background:var(--surface-panel-hover);backdrop-filter:blur(20px);border:1px solid var(--border-soft);border-radius:1.75rem;padding:2rem 1.75rem;max-width:400px;width:90%;display:flex;flex-direction:column;gap:1rem;box-shadow:0 24px 80px rgba(0,0,0,.25);animation:pm-pop .25s ease; }
        @keyframes pm-pop { from{opacity:0;transform:scale(.92)} to{opacity:1;transform:scale(1)} }
        .pm-modal-title { font-size:1.15rem;font-weight:800;color:var(--text-primary);margin:0; }
        .pm-modal-body { font-size:.875rem;color:var(--text-secondary);margin:0;line-height:1.65; }
        .pm-modal-field { display:flex;flex-direction:column;gap:.4rem; }
        .pm-modal-label { font-size:.68rem;font-weight:700;text-transform:uppercase;letter-spacing:.1em;color:var(--text-muted); }
        .pm-modal-input { padding:.7rem 1rem;border-radius:.875rem;background:var(--input-bg);border:1px solid var(--border-strong);color:var(--text-primary);font-size:.9rem;outline:none; }
        .pm-modal-input:focus { border-color:var(--accent);box-shadow:0 0 0 3px var(--ring-focus); }
        .pm-modal-actions { display:flex;gap:.65rem;justify-content:flex-end; }
        .pm-modal-cancel { padding:.65rem 1.25rem;border-radius:999px;background:var(--surface-soft);border:1px solid var(--border-strong);color:var(--text-secondary);font-weight:600;font-size:.85rem;cursor:pointer;transition:background .2s; }
        .pm-modal-cancel:hover { background:var(--surface-panel-hover); }
        .pm-modal-confirm { padding:.65rem 1.25rem;border-radius:999px;color:#fff;font-weight:700;font-size:.85rem;border:none;cursor:pointer;transition:opacity .2s; }
        .pm-modal-confirm:hover { opacity:.88; }

        /* Toast */
        .pm-toast { position:fixed;bottom:1.5rem;left:50%;transform:translateX(-50%);padding:.75rem 1.5rem;border-radius:999px;background:var(--surface-panel-hover);border:1px solid var(--accent-border);color:var(--text-primary);font-size:.875rem;font-weight:600;box-shadow:0 8px 32px rgba(0,0,0,.2);z-index:70;animation:pm-toast-in .3s ease;white-space:nowrap; }
        @keyframes pm-toast-in { from{opacity:0;transform:translateX(-50%) translateY(12px)} to{opacity:1;transform:translateX(-50%) translateY(0)} }
      `}</style>
    </AdminRoute>
  );
}

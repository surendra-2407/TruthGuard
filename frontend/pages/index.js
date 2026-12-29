import Head from "next/head";
import Link from "next/link";
import Image from "next/image";
import React, { useEffect, useRef, useState } from "react";


/* ── Typewriter cycling words ────────────────────────── */
const CYCLE_WORDS = ["Fake News.", "Misinformation.", "Propaganda.", "Deepfakes."];
function useTypewriter(words, speed, pause) {
  speed = speed || 75; pause = pause || 1900;
  const [display, setDisplay] = React.useState("");
  const [wordIdx, setWordIdx] = React.useState(0);
  const [charIdx, setCharIdx] = React.useState(0);
  const [deleting, setDeleting] = React.useState(false);
  React.useEffect(function () {
    var current = words[wordIdx];
    var delay = deleting ? speed / 2 : speed;
    var timer = setTimeout(function () {
      if (!deleting) {
        setDisplay(current.slice(0, charIdx + 1));
        if (charIdx + 1 === current.length) { setTimeout(function () { setDeleting(true); }, pause); }
        else { setCharIdx(function (c) { return c + 1; }); }
      } else {
        setDisplay(current.slice(0, charIdx - 1));
        if (charIdx - 1 === 0) { setDeleting(false); setWordIdx(function (w) { return (w + 1) % words.length; }); setCharIdx(0); }
        else { setCharIdx(function (c) { return c - 1; }); }
      }
    }, delay);
    return function () { clearTimeout(timer); };
  }, [charIdx, deleting, wordIdx, words, speed, pause]);
  return display;
}
const stats = [
  { value: "99.2%", label: "Detection Accuracy" },
  { value: "2.1s", label: "Average Analysis Time" },
  { value: "50K+", label: "Articles Verified" },
  { value: "< 3s", label: "Avg Result Time" },
];

const features = [
  {
    icon: "shield",
    title: "Instant Verdict",
    copy: "Get a clear Real / Fake / Misleading verdict backed by AI analysis and cross-referenced fact-check databases.",
    badge: "Core Feature",
  },
  {
    icon: "score",
    title: "Credibility Score",
    copy: "A 0–100 credibility score powered by multi-layer AI reasoning, source reputation, and sentiment analysis.",
    badge: "AI-Powered",
  },
  {
    icon: "search",
    title: "Source Verification",
    copy: "Cross-checks against Google Fact Check, GNews, and a curated database of trusted publications worldwide.",
    badge: "Trusted Data",
  },
  {
    icon: "reason",
    title: "Transparent Reasoning",
    copy: "Every verdict comes with a plain-language explanation — no black box decisions, just clear context you can trust.",
    badge: "Explainable AI",
  },
  {
    icon: "grid",
    title: "Multi-Format Input",
    copy: "Paste raw text, drop a news URL, or upload a PDF or image. TruthGuard handles every format without extra steps.",
    badge: "Flexible",
  },
  {
    icon: "history",
    title: "Analysis History",
    copy: "Every check is saved to your personal dashboard. Review past verdicts, track patterns, and export reports.",
    badge: "Dashboard",
  },
];

const steps = [
  {
    num: "01",
    title: "Submit Your Content",
    copy: "Paste a news claim, a URL, or upload an image or PDF. No reformatting required.",
  },
  {
    num: "02",
    title: "AI Deep Analysis",
    copy: "TruthGuard scans for logical gaps, emotional language, source quality, and cross-references live fact-check APIs.",
  },
  {
    num: "03",
    title: "Get Your Verdict",
    copy: "Receive a credibility score, a Real / Fake / Misleading verdict, and a clear explanation within seconds.",
  },
];

function FeatureIcon({ type }) {
  if (type === "score") return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
      <path d="M5 15.5 9 11l3 3 7-7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      <path d="M5 19h14" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
    </svg>
  );
  if (type === "reason") return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
      <path d="M8.5 9.5a3.5 3.5 0 1 1 5.8 2.6c-1 .9-1.8 1.5-1.8 2.9" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      <circle cx="12" cy="18" r="1" fill="currentColor" />
    </svg>
  );
  if (type === "search") return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
      <path d="m16.5 16.5 4 4" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
    </svg>
  );
  if (type === "grid") return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="2" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="2" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="2" />
      <path d="M14 17.5h7M17.5 14v7" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
    </svg>
  );
  if (type === "history") return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
      <path d="M12 8v4l3 3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      <path d="M3.05 11a9 9 0 1 0 .5-3.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      <path d="M3 5v3h3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
      <path d="M12 3 5 6v5c0 4.6 3 8.8 7 10 4-1.2 7-5.4 7-10V6l-7-3Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="2" />
      <path d="m9.5 12 1.7 1.7 3.3-3.7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

function useCountUp(target, duration, start) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!start) return;
    const num = parseFloat(target.replace(/[^0-9.]/g, ""));
    if (!num) return;
    const step = num / (duration / 16);
    let cur = 0;
    const timer = setInterval(() => {
      cur = Math.min(cur + step, num);
      setCount(cur);
      if (cur >= num) clearInterval(timer);
    }, 16);
    return () => clearInterval(timer);
  }, [start, target, duration]);
  return count;
}

function StatCard({ value, label, animate }) {
  const num = parseFloat(value.replace(/[^0-9.]/g, ""));
  const suffix = value.replace(/[0-9.]/g, "");
  const count = useCountUp(value, 1600, animate);
  const display = num % 1 === 0 ? `${Math.round(count)}${suffix}` : `${count.toFixed(1)}${suffix}`;
  return (
    <div className="idx-stat-card">
      <p className="idx-stat-value">{display}</p>
      <p className="idx-stat-label">{label}</p>
    </div>
  );
}

export default function HomePage() {
  const statsRef = useRef(null);
  const featuresRef = useRef(null);
  const [statsVisible, setStatsVisible] = useState(false);
  const [featuresVisible, setFeaturesVisible] = useState(false);

  useEffect(() => {
    const obs1 = new IntersectionObserver(([e]) => { if (e.isIntersecting) setStatsVisible(true); }, { threshold: 0.2 });
    const obs2 = new IntersectionObserver(([e]) => { if (e.isIntersecting) setFeaturesVisible(true); }, { threshold: 0.1 });
    if (statsRef.current) obs1.observe(statsRef.current);
    if (featuresRef.current) obs2.observe(featuresRef.current);
    return () => { obs1.disconnect(); obs2.disconnect(); };
  }, []);

  return (
    <>
      <Head>
        <title>TruthGuard | AI-Powered Fake News Detection</title>
        <meta name="description" content="Instantly verify news with AI. TruthGuard cross-references trusted sources, detects misinformation, and gives you a clear credibility verdict in seconds." />
      </Head>

      <div className="idx-root">

        {/* ── HERO ───────────────────────────────────────────── */}
        <section className="idx-hero" aria-labelledby="hero-heading">
          <div className="idx-particles" aria-hidden="true">
            {[...Array(16)].map((_, i) => (
              <span key={i} className="idx-particle" style={{ "--i": i }} />
            ))}
          </div>

          <div className="idx-hero-inner">
            <div className="idx-hero-badge">
              <span className="idx-badge-dot" />
              AI-Powered · Real-Time · Trusted Sources
            </div>

            <div className="idx-hero-orb" aria-hidden="true" />
            <h1 id="hero-heading" className="idx-hero-title" style={{ fontFamily: "'Syne', sans-serif" }}>
              Stop Sharing
              <span className="idx-gradient-text"> Misinformation.</span>
              <br />Start Verifying.
            </h1>

            <p className="idx-hero-sub">
              TruthGuard uses advanced AI and live fact-check APIs to analyze any
              news claim in seconds — giving you a verdict you can trust.
            </p>

            <div className="idx-input-chips">
              {[
                { label: "Text", desc: "Paste any claim or article" },
                { label: "URL", desc: "Drop a news article link" },
                { label: "File", desc: "Upload PDF or screenshot" },
              ].map((t) => (
                <span key={t.label} className="idx-chip">
                  <b>{t.label}</b>
                  <span className="idx-chip-sep">·</span>
                  <span className="idx-chip-desc">{t.desc}</span>
                </span>
              ))}
            </div>

            <div className="idx-hero-cta">
              <Link href="/analyze" id="hero-analyze-btn" className="idx-btn-primary"
                style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", whiteSpace: "nowrap" }}
              >
                <svg viewBox="0 0 24 24" fill="none" width="18" height="18" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2.2" />
                  <path d="m16.5 16.5 4 4" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2" />
                </svg>
                Verify a Claim Now
                <svg viewBox="0 0 24 24" fill="none" width="16" height="16" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                </svg>
              </Link>
              <Link href="/register" id="hero-register-btn" className="idx-btn-ghost"
                style={{ display: "inline-flex", alignItems: "center", whiteSpace: "nowrap" }}
              >
                Create Free Account
              </Link>
            </div>


          </div>

          {/* ── HERO IMAGE ─────────────────────────────────── */}
          <div className="idx-hero-preview">
            <div className="idx-hero-img-wrap">
              <Image
                src="/hero-dashboard.png"
                alt="TruthGuard analysis dashboard showing credibility score and verdict"
                width={520}
                height={380}
                className="idx-hero-img"
                priority
                unoptimized
                draggable={false}
              />
              <div className="idx-hero-img-glow" />
            </div>
          </div>
        </section>

        {/* ── STATS ──────────────────────────────────────────── */}
        <section ref={statsRef} className="idx-stats" aria-label="Platform statistics">
          {stats.map((s) => (
            <StatCard key={s.label} value={s.value} label={s.label} animate={statsVisible} />
          ))}
        </section>

        {/* ── FEATURES ───────────────────────────────────────── */}
        <section className="idx-section" aria-labelledby="features-heading">
          <div className="idx-section-hdr">
            <span className="idx-eyebrow">What You Get</span>
            <h2 id="features-heading" className="idx-section-title">
              Everything you need to<br />
              <span className="idx-gradient-text">fight misinformation</span>
            </h2>
            <p className="idx-section-sub">
              A complete verification toolkit powered by multiple AI models and trusted data sources.
            </p>
          </div>
          <div ref={featuresRef} className="idx-feat-grid">
            {features.map((f, i) => (
              <article key={f.title} className={`idx-feat-card ${featuresVisible ? "idx-feat-visible" : ""}`} style={{ "--delay": `${i * 90}ms` }}>
                <div className="idx-feat-icon">
                  <FeatureIcon type={f.icon} />
                </div>
                <span className="idx-feat-badge">{f.badge}</span>
                <h3 className="idx-feat-title">{f.title}</h3>
                <p className="idx-feat-copy">{f.copy}</p>
              </article>
            ))}
          </div>
        </section>

        {/* ── HOW IT WORKS ───────────────────────────────────── */}
        <section className="idx-how-wrap" aria-labelledby="how-heading">
          <div className="idx-section-hdr">
            <span className="idx-eyebrow">How It Works</span>
            <h2 id="how-heading" className="idx-section-title">
              From claim to verdict in <span className="idx-gradient-text">3 steps</span>
            </h2>
          </div>
          <div className="idx-steps">
            {steps.map((s, i) => (
              <div key={s.num} className="idx-step">
                <div className="idx-step-num">{s.num}</div>
                {i < steps.length - 1 && <div className="idx-step-connector" aria-hidden="true" />}
                <div className="idx-step-body">
                  <h3 className="idx-step-title">{s.title}</h3>
                  <p className="idx-step-copy">{s.copy}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── CTA ────────────────────────────────────────────── */}
        <section className="idx-cta" aria-labelledby="cta-heading">
          <div className="idx-cta-glow" aria-hidden="true" />
          <span className="idx-eyebrow">Start for Free</span>
          <h2 id="cta-heading" className="idx-cta-title">
            Don&apos;t guess. <span className="idx-gradient-text">Verify.</span>
          </h2>
          <p className="idx-cta-sub">
            Join thousands of readers, journalists, and researchers who use TruthGuard
            to separate fact from fiction every day.
          </p>
          <div className="idx-cta-btns">
            <Link
              href="/analyze"
              id="cta-analyze-btn"
              className="idx-btn-primary"
              style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", whiteSpace: "nowrap" }}
            >
              <svg viewBox="0 0 24 24" fill="none" width="18" height="18" style={{ display: "inline", flexShrink: 0, verticalAlign: "middle" }} aria-hidden="true">
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2.2" />
                <path d="m16.5 16.5 4 4" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2" />
              </svg>
              Analyze a Story Now
            </Link>
            <Link
              href="/register"
              id="cta-register-btn"
              className="idx-btn-ghost"
              style={{ display: "inline-flex", alignItems: "center", whiteSpace: "nowrap" }}
            >
              Create Free Account →
            </Link>
          </div>
        </section>
      </div>

      <style jsx>{`
        .idx-root { display: flex; flex-direction: column; }


        /* Typewriter */
        .idx-typewriter { display: inline; }
        .idx-cursor {
          display: inline-block; width: 3px; margin-left: 2px; border-radius: 2px;
          background: var(--accent); vertical-align: baseline; height: 0.82em;
          animation: idx-blink 1s step-end infinite;
        }
        @keyframes idx-blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }

        /* Hero orb glow */
        .idx-hero-orb {
          position: absolute; top: -100px; left: -80px;
          width: 480px; height: 480px; border-radius: 50%;
          background: radial-gradient(circle, rgba(15,118,110,0.2) 0%, rgba(8,145,178,0.12) 40%, transparent 68%);
          filter: blur(48px); pointer-events: none; z-index: 0;
          animation: idx-orb-pulse 4.5s ease-in-out infinite;
        }
        @keyframes idx-orb-pulse {
          0%, 100% { transform: scale(1); opacity: 0.8; }
          50% { transform: scale(1.15); opacity: 1; }
        }

        /* Feature stagger-in */
        .idx-feat-card {
          opacity: 0; transform: translateY(28px);
          transition: opacity 0.5s ease var(--delay, 0ms), transform 0.5s ease var(--delay, 0ms),
            box-shadow 0.22s, border-color 0.22s, background 0.22s;
        }
        .idx-feat-card.idx-feat-visible { opacity: 1; transform: translateY(0); }
        .idx-feat-card:hover {
          transform: translateY(-5px) !important;
          box-shadow: 0 14px 42px rgba(15,118,110,0.13);
          border-color: var(--accent-border); background: var(--surface-panel-hover);
        }

        /* HERO */
        .idx-hero {
          position: relative; overflow: hidden;
          display: grid; grid-template-columns: 1fr;
          gap: 3rem; align-items: center;
          padding: 4.5rem 0 3.5rem;
        }
        @media (min-width: 1024px) {
          .idx-hero { grid-template-columns: 1fr 1fr; padding: 6rem 0 5rem; }
        }
        .idx-hero-inner { display: flex; flex-direction: column; gap: 1.4rem; position: relative; z-index: 1; }
        .idx-hero-badge {
          display: inline-flex; align-items: center; gap: 0.5rem;
          padding: 0.4rem 1rem; border-radius: 999px;
          background: var(--accent-soft); border: 1px solid var(--accent-border);
          font-size: 0.71rem; font-weight: 700; letter-spacing: 0.08em;
          text-transform: uppercase; color: var(--accent); width: fit-content;
        }
        .idx-badge-dot {
          width: 7px; height: 7px; border-radius: 50%;
          background: var(--accent);
          animation: pulse-dot 2s infinite;
        }
        @keyframes pulse-dot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(1.5); }
        }
        .idx-hero-title {
          font-size: clamp(2.4rem, 5vw, 3.9rem);
          font-weight: 800; line-height: 1.18; letter-spacing: -0.025em;
          color: var(--text-primary); margin: 0;
        }
        .idx-hero-cta { display: flex; flex-wrap: wrap; gap: 0.85rem; align-items: center; }
        .idx-gradient-text {
          background: linear-gradient(130deg, var(--accent) 0%, #06b6d4 55%, #818cf8 100%);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
        }
        .idx-hero-sub {
          font-size: 1.05rem; line-height: 1.78; color: var(--text-secondary);
          max-width: 510px; margin: 0;
        }
        .idx-input-chips { display: flex; flex-wrap: wrap; gap: 0.55rem; }
        .idx-chip {
          display: inline-flex; align-items: center; gap: 0.35rem;
          padding: 0.42rem 0.9rem; border-radius: 999px;
          background: var(--surface-panel); border: 1px solid var(--border-strong);
          font-size: 0.8rem; color: var(--text-primary); backdrop-filter: blur(8px);
        }
        .idx-chip-sep { color: var(--text-muted); }
        .idx-chip-desc { color: var(--text-muted); font-size: 0.74rem; }
        .idx-btn-primary {
          display: inline-flex; align-items: center; gap: 0.5rem;
          padding: 0.78rem 1.55rem; border-radius: 999px;
          background: linear-gradient(135deg, var(--accent), #0891b2);
          color: #fff; font-weight: 700; font-size: 0.92rem;
          text-decoration: none; white-space: nowrap; flex-shrink: 0;
          transition: transform 0.2s, box-shadow 0.2s, opacity 0.2s;
          box-shadow: 0 4px 24px rgba(15, 118, 110, 0.38);
          line-height: 1;
        }
        .idx-btn-primary:hover { transform: translateY(-2px); box-shadow: 0 8px 32px rgba(15, 118, 110, 0.48); opacity: 0.93; }
        .idx-btn-ghost {
          display: inline-flex; align-items: center; gap: 0.4rem;
          padding: 0.78rem 1.4rem; border-radius: 999px;
          background: var(--surface-panel); border: 1px solid var(--border-strong);
          color: var(--text-primary); font-weight: 600; font-size: 0.92rem;
          text-decoration: none; white-space: nowrap; flex-shrink: 0;
          transition: background 0.2s, transform 0.2s; backdrop-filter: blur(8px);
          line-height: 1;
        }
        .idx-btn-ghost:hover { background: var(--surface-panel-hover); transform: translateY(-2px); }
        .idx-hero-note { font-size: 0.76rem; color: var(--text-muted); margin: 0; }

        /* ── Hero image ──────────────────────────────────── */
        .idx-hero-preview {
          position: relative; z-index: 1;
          display: flex; justify-content: center; align-items: center;
        }
        .idx-hero-img-wrap {
          position: relative;
          animation: float-img 6s ease-in-out infinite;
        }
        @keyframes float-img {
          0%, 100% { transform: translateY(0px); }
          50%       { transform: translateY(-14px); }
        }
        .idx-hero-img {
          width: 100%; max-width: 520px;
          border-radius: 1.5rem;
          box-shadow: 0 32px 80px rgba(0,0,0,0.3), 0 0 0 1px rgba(255,255,255,0.06);
          display: block;
        }
        .idx-hero-img-glow {
          position: absolute; inset: -30px; border-radius: 50%;
          background: radial-gradient(ellipse, rgba(15,118,110,0.3) 0%, rgba(8,145,178,0.15) 40%, transparent 70%);
          filter: blur(36px); z-index: -1; pointer-events: none;
          animation: glow-pulse 5s ease-in-out infinite;
        }
        @keyframes glow-pulse {
          0%, 100% { opacity: 0.7; transform: scale(0.95); }
          50%       { opacity: 1;   transform: scale(1.05); }
        }

        /* Particles */
        .idx-particles { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
        .idx-particle {
          position: absolute; border-radius: 50%; background: var(--accent); opacity: 0.12;
          width: calc(2px + var(--i) * 0.6px); height: calc(2px + var(--i) * 0.6px);
          top: calc(4% + (var(--i) * 5.5%)); left: calc(2% + (var(--i) * 5.8%));
          animation: drift calc(6s + var(--i) * 0.6s) ease-in-out infinite alternate;
        }
        @keyframes drift {
          from { transform: translate(0, 0) scale(1); opacity: 0.08; }
          to { transform: translate(18px, -28px) scale(1.5); opacity: 0.22; }
        }

        /* STATS */
        .idx-stats {
          display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem;
          background: var(--surface-panel); border: 1px solid var(--border-soft);
          border-radius: 2rem; padding: 2rem; margin: 2rem 0; backdrop-filter: blur(12px);
        }
        @media (min-width: 768px) { .idx-stats { grid-template-columns: repeat(4, 1fr); } }
        .idx-stat-card { display: flex; flex-direction: column; align-items: center; gap: 0.25rem; text-align: center; padding: 0.75rem; }
        .idx-stat-value {
          font-size: clamp(1.6rem, 3vw, 2.4rem); font-weight: 800; margin: 0; line-height: 1; letter-spacing: -0.02em;
          background: linear-gradient(135deg, var(--accent), #06b6d4);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
          font-variant-numeric: tabular-nums;
        }
        .idx-stat-label { font-size: 0.77rem; color: var(--text-muted); font-weight: 500; margin: 0; }

        /* SECTIONS */
        .idx-section { padding: 4.5rem 0; }
        .idx-section-hdr { text-align: center; margin-bottom: 3rem; display: flex; flex-direction: column; align-items: center; gap: 1rem; }
        .idx-eyebrow {
          display: inline-block; font-size: 0.71rem; font-weight: 700; letter-spacing: 0.18em;
          text-transform: uppercase; color: var(--accent); background: var(--accent-soft);
          border: 1px solid var(--accent-border); border-radius: 999px; padding: 0.28rem 0.85rem;
        }
        .idx-section-title {
          font-size: clamp(1.8rem, 3.5vw, 2.65rem); font-weight: 800; line-height: 1.22;
          letter-spacing: -0.02em; color: var(--text-primary); text-align: center; margin: 0;
        }
        .idx-section-sub { font-size: 1rem; color: var(--text-secondary); max-width: 520px; line-height: 1.72; text-align: center; margin: 0; }

        /* FEATURES GRID */
        .idx-feat-grid { display: grid; grid-template-columns: 1fr; gap: 1.2rem; }
        @media (min-width: 640px) { .idx-feat-grid { grid-template-columns: repeat(2, 1fr); } }
        @media (min-width: 1024px) { .idx-feat-grid { grid-template-columns: repeat(3, 1fr); } }
        .idx-feat-card {
          position: relative; background: var(--surface-panel); border: 1px solid var(--border-soft);
          border-radius: 1.5rem; padding: 1.65rem; backdrop-filter: blur(12px);
          display: flex; flex-direction: column; gap: 0.65rem;
          transition: transform 0.22s, box-shadow 0.22s, border-color 0.22s, background 0.22s;
        }
        .idx-feat-card:hover {
          transform: translateY(-5px); box-shadow: 0 14px 42px rgba(15, 118, 110, 0.13);
          border-color: var(--accent-border); background: var(--surface-panel-hover);
        }
        .idx-feat-icon {
          width: 46px; height: 46px; border-radius: 13px;
          background: var(--accent-soft); border: 1px solid var(--accent-border);
          color: var(--accent); display: flex; align-items: center; justify-content: center;
        }
        .idx-feat-badge { font-size: 0.67rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--accent); opacity: 0.75; }
        .idx-feat-title { font-size: 1.07rem; font-weight: 700; color: var(--text-primary); margin: 0; }
        .idx-feat-copy { font-size: 0.86rem; line-height: 1.7; color: var(--text-secondary); margin: 0; }

        /* HOW IT WORKS */
        .idx-how-wrap {
          background: var(--surface-panel); border: 1px solid var(--border-soft);
          border-radius: 2.5rem; padding: 4rem 2.5rem; backdrop-filter: blur(12px); margin-bottom: 2.5rem;
        }
        .idx-steps { display: flex; flex-direction: column; gap: 2.5rem; }
        @media (min-width: 768px) { .idx-steps { flex-direction: row; gap: 0; align-items: flex-start; } }
        .idx-step { display: flex; flex-direction: column; align-items: center; flex: 1; position: relative; }
        .idx-step-num {
          width: 54px; height: 54px; border-radius: 50%;
          background: linear-gradient(135deg, var(--accent), #0891b2);
          color: #fff; font-size: 1.05rem; font-weight: 800;
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 4px 18px rgba(15, 118, 110, 0.32); position: relative; z-index: 1; flex-shrink: 0;
        }
        .idx-step-connector {
          display: none;
        }
        @media (min-width: 768px) {
          .idx-step-connector {
            display: block; position: absolute; top: 27px;
            left: calc(50% + 30px); width: calc(100% - 30px); height: 2px;
            background: linear-gradient(90deg, var(--accent-border), transparent);
          }
        }
        .idx-step-body { text-align: center; padding: 1.2rem 1.2rem 0; display: flex; flex-direction: column; gap: 0.5rem; }
        .idx-step-title { font-size: 1rem; font-weight: 700; color: var(--text-primary); margin: 0; }
        .idx-step-copy { font-size: 0.84rem; line-height: 1.65; color: var(--text-secondary); margin: 0 auto; max-width: 230px; }

        /* CTA */
        .idx-cta {
          position: relative; overflow: hidden; text-align: center;
          padding: 5rem 2rem; display: flex; flex-direction: column; align-items: center; gap: 1.2rem;
          background: var(--surface-panel); border: 1px solid var(--border-soft);
          border-radius: 2.5rem; backdrop-filter: blur(16px); margin-bottom: 2.5rem;
        }
        .idx-cta-glow {
          position: absolute; top: -55%; left: 50%; transform: translateX(-50%);
          width: 600px; height: 400px;
          background: radial-gradient(ellipse, rgba(15, 118, 110, 0.15) 0%, transparent 70%);
          pointer-events: none;
        }
        .idx-cta-title { font-size: clamp(2rem, 4vw, 3.1rem); font-weight: 800; letter-spacing: -0.025em; line-height: 1.2; color: var(--text-primary); margin: 0; }
        .idx-cta-sub { font-size: 1rem; line-height: 1.72; color: var(--text-secondary); max-width: 500px; margin: 0; }
        .idx-cta-btns { display: flex; flex-wrap: wrap; gap: 0.75rem; justify-content: center; margin-top: 0.5rem; }
      `}</style>
    </>
  );
}

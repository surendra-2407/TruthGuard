const nodemailer = require("nodemailer");

let transporter;

// ─── Config ───────────────────────────────────────────────────────────────────

function isEmailConfigured() {
  return Boolean(
    process.env.BREVO_SMTP_USER &&
    process.env.BREVO_SMTP_PASS &&
    process.env.EMAIL_FROM_ADDRESS
  );
}

function getTransporter() {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: process.env.BREVO_SMTP_HOST || "smtp-relay.brevo.com",
    port: Number(process.env.BREVO_SMTP_PORT || 587),
    secure: Number(process.env.BREVO_SMTP_PORT || 587) === 465,
    auth: {
      user: process.env.BREVO_SMTP_USER,
      pass: process.env.BREVO_SMTP_PASS
    }
  });
  return transporter;
}

const FROM_NAME = () => process.env.EMAIL_FROM_NAME || "TruthGuard";
const FROM_ADDRESS = () => process.env.EMAIL_FROM_ADDRESS;
const ADMIN_ADDRESS = () => process.env.ADMIN_EMAIL || process.env.EMAIL_FROM_ADDRESS;
const APP_URL = () => process.env.CLIENT_URL || "http://localhost:3000";

async function send({ to, subject, html, text }) {
  if (!isEmailConfigured()) {
    console.warn(`[Email] Not configured – skipping email to ${to}: "${subject}"`);
    return;
  }
  try {
    await getTransporter().sendMail({
      from: `"${FROM_NAME()}" <${FROM_ADDRESS()}>`,
      to,
      subject,
      text,
      html
    });
    console.log(`[Email] Sent "${subject}" → ${to}`);
  } catch (err) {
    console.error(`[Email] Failed to send "${subject}" → ${to}:`, err.message);
  }
}

// ─── Shared template wrapper ───────────────────────────────────────────────────

function wrap(content, previewText = "") {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>TruthGuard</title>
</head>
<body style="margin:0;padding:0;background:#0f172a;font-family:'Segoe UI',Arial,sans-serif;">
  ${previewText ? `<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${previewText}</span>` : ""}
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0f172a;padding:32px 16px;">
    <tr><td align="center">
      <table width="100%" style="max-width:580px;background:#1e293b;border-radius:20px;overflow:hidden;box-shadow:0 4px 32px rgba(0,0,0,0.4);">
        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#6366f1,#8b5cf6);padding:28px 36px;text-align:center;">
            <div style="font-size:28px;font-weight:800;color:#fff;letter-spacing:-0.5px;">
              🛡️ TruthGuard
            </div>
            <div style="font-size:13px;color:rgba(255,255,255,0.8);margin-top:4px;letter-spacing:0.05em;">
              AI-Powered Deepfake & Misinformation Detection
            </div>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding:36px;color:#e2e8f0;">
            ${content}
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="background:#0f172a;padding:20px 36px;text-align:center;border-top:1px solid #334155;">
            <p style="margin:0;font-size:12px;color:#64748b;line-height:1.8;">
              TruthGuard · AI Deepfake Detection Platform<br/>
              You received this email because you have an account at <a href="${APP_URL()}" style="color:#818cf8;">truthguard.ai</a>
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function btn(label, url, color = "#6366f1") {
  return `<div style="text-align:center;margin:28px 0;">
    <a href="${url}" style="display:inline-block;padding:14px 32px;background:${color};color:#fff;text-decoration:none;border-radius:50px;font-weight:700;font-size:15px;letter-spacing:0.02em;">
      ${label}
    </a>
  </div>`;
}

function pill(label, color) {
  const map = {
    red:    { bg: "rgba(239,68,68,.15)",    text: "#f87171" },
    green:  { bg: "rgba(34,197,94,.15)",    text: "#4ade80" },
    yellow: { bg: "rgba(245,158,11,.15)",   text: "#fbbf24" },
    indigo: { bg: "rgba(99,102,241,.15)",   text: "#a5b4fc" },
    gray:   { bg: "rgba(100,116,139,.15)",  text: "#94a3b8" },
  };
  const c = map[color] || map.gray;
  return `<span style="display:inline-block;padding:4px 14px;border-radius:999px;background:${c.bg};color:${c.text};font-weight:700;font-size:13px;">${label}</span>`;
}

function stat(label, value, sub = "") {
  return `<td style="text-align:center;padding:16px 12px;">
    <div style="font-size:28px;font-weight:800;color:#e2e8f0;">${value}</div>
    <div style="font-size:12px;color:#64748b;margin-top:2px;">${label}</div>
    ${sub ? `<div style="font-size:11px;color:#475569;margin-top:2px;">${sub}</div>` : ""}
  </td>`;
}

function h(text) {
  return `<h2 style="margin:0 0 16px;font-size:22px;font-weight:700;color:#f1f5f9;">${text}</h2>`;
}

function p(text) {
  return `<p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#94a3b8;">${text}</p>`;
}

function divider() {
  return `<hr style="border:none;border-top:1px solid #334155;margin:24px 0;" />`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// 1. SIGNUP VERIFICATION CODE  (existing, kept intact)
// ═══════════════════════════════════════════════════════════════════════════════

async function sendSignupCode(email, code) {
  await send({
    to: email,
    subject: "Your TruthGuard verification code",
    text: `Your TruthGuard verification code is ${code}. It expires in 10 minutes.`,
    html: wrap(`
      ${h("Verify your TruthGuard account")}
      ${p("Use this 6-digit code to finish creating your account. It expires in <strong style='color:#f1f5f9;'>10 minutes</strong>.")}
      <div style="text-align:center;margin:28px 0;">
        <div style="display:inline-block;padding:18px 28px;border-radius:16px;background:#0f172a;font-size:36px;font-weight:800;letter-spacing:0.5em;color:#818cf8;border:2px solid #334155;">${code}</div>
      </div>
      ${p("If you didn't request this, you can safely ignore this email.")}
    `, `Your verification code: ${code}`)
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 2. WELCOME EMAIL
// ═══════════════════════════════════════════════════════════════════════════════

async function sendWelcomeEmail(email, name) {
  await send({
    to: email,
    subject: `Welcome to TruthGuard, ${name}! 🛡️`,
    text: `Welcome to TruthGuard, ${name}! Your account is ready. Visit ${APP_URL()} to start detecting deepfakes and misinformation.`,
    html: wrap(`
      ${h(`Welcome aboard, ${name}! 🎉`)}
      ${p("Your TruthGuard account is ready. You now have access to the world's most advanced AI-powered deepfake detection and misinformation analysis platform.")}
      <table cellpadding="0" cellspacing="0" width="100%" style="margin:24px 0;">
        <tr>
          <td style="padding:12px;background:#0f172a;border-radius:12px;margin-bottom:8px;display:block;">
            <span style="font-size:20px;">🎬</span> <span style="color:#e2e8f0;font-weight:600;">Video Analysis</span><br/>
            <span style="font-size:13px;color:#64748b;">Detect deepfakes frame-by-frame with AI</span>
          </td>
        </tr>
        <tr><td style="height:8px;"></td></tr>
        <tr>
          <td style="padding:12px;background:#0f172a;border-radius:12px;">
            <span style="font-size:20px;">📰</span> <span style="color:#e2e8f0;font-weight:600;">News Verification</span><br/>
            <span style="font-size:13px;color:#64748b;">Cross-check claims against fact databases</span>
          </td>
        </tr>
      </table>
      ${btn("Go to Dashboard →", `${APP_URL()}/dashboard`)}
      ${p("Questions? Reply to this email anytime.")}
    `, `Welcome to TruthGuard, ${name}!`)
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 3. PASSWORD RESET
// ═══════════════════════════════════════════════════════════════════════════════

async function sendPasswordResetEmail(email, name, resetToken) {
  const resetUrl = `${APP_URL()}/reset-password?token=${resetToken}`;
  await send({
    to: email,
    subject: "Reset your TruthGuard password",
    text: `Hi ${name}, reset your password here: ${resetUrl}. This link expires in 30 minutes.`,
    html: wrap(`
      ${h("Reset your password")}
      ${p(`Hi <strong style="color:#f1f5f9;">${name}</strong>, we received a request to reset your TruthGuard password. Click the button below. This link expires in <strong style="color:#f1f5f9;">30 minutes</strong>.`)}
      ${btn("Reset Password →", resetUrl, "#6366f1")}
      ${divider()}
      ${p("If you didn't request a password reset, you can safely ignore this email — your account is secure.")}
      <div style="background:#0f172a;border-radius:12px;padding:12px 16px;font-size:12px;color:#64748b;word-break:break-all;">
        Or copy this link: ${resetUrl}
      </div>
    `, "Reset your TruthGuard password")
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 4. PASSWORD CHANGED CONFIRMATION
// ═══════════════════════════════════════════════════════════════════════════════

async function sendPasswordChangedEmail(email, name) {
  await send({
    to: email,
    subject: "Your TruthGuard password was changed",
    text: `Hi ${name}, your TruthGuard password was successfully changed. If this wasn't you, contact us immediately.`,
    html: wrap(`
      ${h("Password changed successfully ✅")}
      ${p(`Hi <strong style="color:#f1f5f9;">${name}</strong>, your TruthGuard account password was just changed.`)}
      <div style="background:rgba(34,197,94,0.1);border:1px solid rgba(34,197,94,0.3);border-radius:12px;padding:16px;margin:20px 0;font-size:14px;color:#4ade80;">
        ✅ If you made this change, no action needed.
      </div>
      <div style="background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);border-radius:12px;padding:16px;margin:20px 0;font-size:14px;color:#f87171;">
        🚨 If you did NOT make this change, your account may be compromised. Reset your password immediately.
      </div>
      ${btn("Secure My Account →", `${APP_URL()}/reset-password`, "#ef4444")}
    `, "Your password was changed")
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 5. LOGIN FROM NEW DEVICE
// ═══════════════════════════════════════════════════════════════════════════════

async function sendLoginAlertEmail(email, name, { ip, userAgent, time }) {
  await send({
    to: email,
    subject: "New login to your TruthGuard account",
    text: `Hi ${name}, a new login to your TruthGuard account was detected from IP ${ip} at ${time}.`,
    html: wrap(`
      ${h("New login detected 🔐")}
      ${p(`Hi <strong style="color:#f1f5f9;">${name}</strong>, your TruthGuard account was just signed into from a new location.`)}
      <table style="width:100%;background:#0f172a;border-radius:14px;border:1px solid #334155;margin:20px 0;">
        <tr><td style="padding:14px 20px;border-bottom:1px solid #1e293b;">
          <span style="font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:0.08em;">Time</span><br/>
          <span style="color:#e2e8f0;font-weight:600;">${time}</span>
        </td></tr>
        <tr><td style="padding:14px 20px;border-bottom:1px solid #1e293b;">
          <span style="font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:0.08em;">IP Address</span><br/>
          <span style="color:#e2e8f0;font-weight:600;">${ip || "Unknown"}</span>
        </td></tr>
        <tr><td style="padding:14px 20px;">
          <span style="font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:0.08em;">Device</span><br/>
          <span style="color:#e2e8f0;font-size:13px;">${(userAgent || "Unknown").slice(0, 80)}</span>
        </td></tr>
      </table>
      ${p("If this was you, no action is needed. If not, reset your password immediately.")}
      ${btn("Secure My Account →", `${APP_URL()}/reset-password`, "#ef4444")}
    `, "New login to your account")
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 6. ACCOUNT LOCKED
// ═══════════════════════════════════════════════════════════════════════════════

async function sendAccountLockedEmail(email, name) {
  await send({
    to: email,
    subject: "Your TruthGuard account has been temporarily locked",
    text: `Hi ${name}, your account has been locked due to too many failed login attempts. Reset your password to unlock it.`,
    html: wrap(`
      ${h("Account temporarily locked 🔒")}
      ${p(`Hi <strong style="color:#f1f5f9;">${name}</strong>, your TruthGuard account has been temporarily locked due to multiple failed login attempts.`)}
      <div style="background:rgba(245,158,11,0.1);border:1px solid rgba(245,158,11,0.3);border-radius:12px;padding:16px;margin:20px 0;font-size:14px;color:#fbbf24;">
        ⚠️ Your account will unlock automatically after 30 minutes, or you can reset your password now to unlock it immediately.
      </div>
      ${btn("Unlock Account →", `${APP_URL()}/reset-password`, "#f59e0b")}
    `, "Your account has been locked")
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 7. ANALYSIS COMPLETE (for async video/audio jobs)
// ═══════════════════════════════════════════════════════════════════════════════

async function sendAnalysisCompleteEmail(email, name, { title, verdict, credibilityScore, resultId, inputType }) {
  const verdictColor = verdict === "Real" ? "green" : verdict === "Fake" ? "red" : "yellow";
  const typeIcon = inputType === "video" ? "🎬" : inputType === "audio" ? "🎵" : "📄";
  const resultUrl = `${APP_URL()}/results/${resultId}`;

  await send({
    to: email,
    subject: `Analysis complete: "${title}" — ${verdict} ${credibilityScore}/100`,
    text: `Hi ${name}, your ${inputType} analysis is ready. Verdict: ${verdict} (${credibilityScore}/100). View results: ${resultUrl}`,
    html: wrap(`
      ${h(`${typeIcon} Your analysis is ready!`)}
      ${p(`Hi <strong style="color:#f1f5f9;">${name}</strong>, your <strong style="color:#f1f5f9;">${inputType}</strong> analysis has finished processing.`)}
      <div style="background:#0f172a;border-radius:16px;border:1px solid #334155;padding:20px;margin:20px 0;">
        <div style="font-size:13px;color:#64748b;margin-bottom:8px;text-transform:uppercase;letter-spacing:0.08em;">Analyzed content</div>
        <div style="font-size:16px;font-weight:600;color:#e2e8f0;margin-bottom:16px;">${title}</div>
        <table cellpadding="0" cellspacing="0" style="width:100%;">
          <tr>
            ${stat("Verdict", pill(verdict, verdictColor))}
            ${stat("Credibility Score", `<span style="font-size:28px;font-weight:800;color:${verdict === "Real" ? "#4ade80" : verdict === "Fake" ? "#f87171" : "#fbbf24"};">${credibilityScore}</span><span style="font-size:14px;color:#64748b;">/100</span>`, "")}
          </tr>
        </table>
      </div>
      ${btn("View Full Report →", resultUrl)}
    `, `Your ${inputType} analysis is ready`)
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 8. HIGH-RISK DEEPFAKE ALERT
// ═══════════════════════════════════════════════════════════════════════════════

async function sendHighRiskAlertEmail(email, name, { title, deepfakeRisk, resultId, inputType }) {
  const resultUrl = `${APP_URL()}/results/${resultId}`;

  await send({
    to: email,
    subject: `⚠️ High-Risk Content Detected: "${title}"`,
    text: `Hi ${name}, TruthGuard detected HIGH deepfake risk in your submitted ${inputType}: "${title}". Please review the report before sharing.`,
    html: wrap(`
      <div style="background:rgba(239,68,68,0.1);border:2px solid rgba(239,68,68,0.4);border-radius:16px;padding:20px;margin-bottom:24px;text-align:center;">
        <div style="font-size:40px;margin-bottom:8px;">🚨</div>
        <div style="font-size:18px;font-weight:800;color:#f87171;">HIGH DEEPFAKE RISK DETECTED</div>
      </div>
      ${h("Do not share this content")}
      ${p(`Hi <strong style="color:#f1f5f9;">${name}</strong>, our AI analysis flagged <strong style="color:#f87171;">HIGH deepfake risk</strong> in the ${inputType} you submitted:`)}
      <div style="background:#0f172a;border-radius:14px;border:1px solid #334155;padding:16px 20px;margin:20px 0;">
        <div style="font-size:14px;color:#64748b;margin-bottom:4px;">Content title</div>
        <div style="font-size:16px;font-weight:600;color:#e2e8f0;">${title}</div>
        <div style="margin-top:12px;">${pill("HIGH RISK", "red")} ${pill("DEEPFAKE DETECTED", "red")}</div>
      </div>
      ${p("Sharing this content could spread dangerous misinformation. Review the full AI analysis report for detailed evidence.")}
      ${btn("Review Full Report →", resultUrl, "#ef4444")}
      ${divider()}
      ${p(`<span style="font-size:13px;">If you believe this is a false positive, the full report includes all detection signals and confidence scores for your review.</span>`)}
    `, "High-risk content alert from TruthGuard")
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 9. WEEKLY DIGEST
// ═══════════════════════════════════════════════════════════════════════════════

async function sendWeeklyDigestEmail(email, name, { totalAnalyses, realCount, fakeCount, misleadingCount, savedByCache }) {
  await send({
    to: email,
    subject: `Your TruthGuard weekly digest 📊`,
    text: `Hi ${name}, here's your weekly TruthGuard summary: ${totalAnalyses} analyses, ${fakeCount} fake, ${realCount} real, ${misleadingCount} misleading. ${savedByCache} analyses served from cache.`,
    html: wrap(`
      ${h("Your weekly summary 📊")}
      ${p(`Hi <strong style="color:#f1f5f9;">${name}</strong>, here's what TruthGuard analyzed for you this week:`)}
      <table cellpadding="0" cellspacing="0" style="width:100%;background:#0f172a;border-radius:16px;border:1px solid #334155;margin:20px 0;">
        <tr>
          ${stat("Total Analyses", totalAnalyses)}
          ${stat("Real", `<span style="color:#4ade80;">${realCount}</span>`)}
          ${stat("Fake", `<span style="color:#f87171;">${fakeCount}</span>`)}
          ${stat("Misleading", `<span style="color:#fbbf24;">${misleadingCount}</span>`)}
        </tr>
      </table>
      ${savedByCache > 0 ? `
        <div style="background:rgba(99,102,241,0.1);border:1px solid rgba(99,102,241,0.3);border-radius:12px;padding:14px 18px;margin:16px 0;font-size:14px;color:#a5b4fc;">
          ⚡ <strong>${savedByCache}</strong> analyses were served instantly from cache, saving API quota.
        </div>
      ` : ""}
      ${btn("View All My Analyses →", `${APP_URL()}/dashboard`)}
    `, `Your TruthGuard weekly digest`)
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 10. API QUOTA WARNING
// ═══════════════════════════════════════════════════════════════════════════════

async function sendQuotaWarningEmail(email, name, { used, limit, resetTime }) {
  const percent = Math.round((used / limit) * 100);
  await send({
    to: email,
    subject: `TruthGuard: You've used ${percent}% of your analysis quota`,
    text: `Hi ${name}, you've used ${used} of ${limit} analyses. Quota resets at ${resetTime}.`,
    html: wrap(`
      ${h(`Quota at ${percent}% ⚠️`)}
      ${p(`Hi <strong style="color:#f1f5f9;">${name}</strong>, you're approaching your analysis quota limit.`)}
      <div style="background:#0f172a;border-radius:14px;border:1px solid #334155;padding:20px;margin:20px 0;">
        <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
          <span style="font-size:13px;color:#64748b;">Used</span>
          <span style="font-size:13px;font-weight:600;color:#fbbf24;">${used} / ${limit}</span>
        </div>
        <div style="height:8px;background:#1e293b;border-radius:999px;overflow:hidden;">
          <div style="height:100%;width:${percent}%;background:linear-gradient(90deg,#6366f1,#f59e0b);border-radius:999px;"></div>
        </div>
        <div style="margin-top:10px;font-size:12px;color:#475569;">Resets at: ${resetTime}</div>
      </div>
      ${p("The smart cache system will automatically serve recent identical requests without spending quota.")}
      ${btn("Go to Dashboard →", `${APP_URL()}/dashboard`)}
    `, `You've used ${percent}% of your quota`)
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 11. EMAIL CHANGE CONFIRMATION
// ═══════════════════════════════════════════════════════════════════════════════

async function sendEmailChangedEmail(oldEmail, newEmail, name) {
  const msg = (toEmail, notice) => send({
    to: toEmail,
    subject: "Your TruthGuard email address was changed",
    text: `Hi ${name}, your TruthGuard account email was changed. ${notice}`,
    html: wrap(`
      ${h("Email address changed 📧")}
      ${p(`Hi <strong style="color:#f1f5f9;">${name}</strong>, your TruthGuard account email was just updated.`)}
      <div style="background:#0f172a;border-radius:14px;border:1px solid #334155;padding:16px 20px;margin:20px 0;font-size:14px;">
        <div style="margin-bottom:10px;">
          <span style="color:#64748b;">Old email: </span>
          <span style="color:#94a3b8;">${oldEmail}</span>
        </div>
        <div>
          <span style="color:#64748b;">New email: </span>
          <span style="color:#e2e8f0;font-weight:600;">${newEmail}</span>
        </div>
      </div>
      ${p("If you did not make this change, contact support immediately.")}
      ${btn("Secure My Account →", `${APP_URL()}/reset-password`, "#ef4444")}
    `)
  });
  await Promise.all([msg(oldEmail, `Your new email is ${newEmail}.`), msg(newEmail, "This is your new login email.")]);
}

// ═══════════════════════════════════════════════════════════════════════════════
// 12. INACTIVITY RE-ENGAGEMENT
// ═══════════════════════════════════════════════════════════════════════════════

async function sendInactivityEmail(email, name, daysSince) {
  await send({
    to: email,
    subject: `We miss you at TruthGuard, ${name} 👋`,
    text: `Hi ${name}, it's been ${daysSince} days since your last login. Come back and check the latest viral content!`,
    html: wrap(`
      ${h(`We miss you, ${name}! 👋`)}
      ${p(`It's been <strong style="color:#f1f5f9;">${daysSince} days</strong> since your last login. A lot of misinformation has been circulating — let TruthGuard help you stay informed.`)}
      <div style="background:#0f172a;border-radius:14px;border:1px solid #334155;padding:16px 20px;margin:20px 0;font-size:14px;color:#94a3b8;">
        💡 Did you know? You can verify any YouTube video, Twitter post, or news article in seconds.
      </div>
      ${btn("Come Back & Analyze →", `${APP_URL()}/analyze`)}
    `, `We miss you at TruthGuard!`)
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 13. ACCOUNT DELETION CONFIRMATION
// ═══════════════════════════════════════════════════════════════════════════════

async function sendAccountDeletedEmail(email, name) {
  await send({
    to: email,
    subject: "Your TruthGuard account has been deleted",
    text: `Hi ${name}, your TruthGuard account and all associated data have been permanently deleted.`,
    html: wrap(`
      ${h("Account deleted")}
      ${p(`Hi <strong style="color:#f1f5f9;">${name}</strong>, your TruthGuard account and all associated data have been permanently deleted as requested.`)}
      <div style="background:rgba(100,116,139,0.1);border:1px solid rgba(100,116,139,0.3);border-radius:12px;padding:16px;margin:20px 0;font-size:14px;color:#94a3b8;">
        All your analyses, history, and personal data have been removed from our servers.
      </div>
      ${p("We're sorry to see you go. If you ever want to come back, you can create a new account anytime.")}
      ${btn("Create a New Account", `${APP_URL()}/register`, "#64748b")}
    `)
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 14. ADMIN: NEW USER SIGNUP ALERT
// ═══════════════════════════════════════════════════════════════════════════════

async function sendAdminNewUserAlert(newUser) {
  const adminEmail = ADMIN_ADDRESS();
  if (!adminEmail) return;
  await send({
    to: adminEmail,
    subject: `[TruthGuard Admin] New user signed up: ${newUser.email}`,
    text: `New user: ${newUser.name} (${newUser.email}), provider: ${newUser.provider}, at ${new Date().toISOString()}`,
    html: wrap(`
      ${h("🆕 New user signup")}
      <table style="width:100%;background:#0f172a;border-radius:14px;border:1px solid #334155;margin:16px 0;">
        <tr><td style="padding:12px 18px;border-bottom:1px solid #1e293b;">
          <span style="font-size:12px;color:#64748b;">Name</span><br/>
          <span style="color:#e2e8f0;font-weight:600;">${newUser.name}</span>
        </td></tr>
        <tr><td style="padding:12px 18px;border-bottom:1px solid #1e293b;">
          <span style="font-size:12px;color:#64748b;">Email</span><br/>
          <span style="color:#e2e8f0;">${newUser.email}</span>
        </td></tr>
        <tr><td style="padding:12px 18px;border-bottom:1px solid #1e293b;">
          <span style="font-size:12px;color:#64748b;">Provider</span><br/>
          <span style="color:#e2e8f0;">${newUser.provider || "credentials"}</span>
        </td></tr>
        <tr><td style="padding:12px 18px;">
          <span style="font-size:12px;color:#64748b;">Signed up at</span><br/>
          <span style="color:#e2e8f0;">${new Date().toLocaleString()}</span>
        </td></tr>
      </table>
      ${btn("View in Admin Panel →", `${APP_URL()}/admin/users`)}
    `)
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 15. ADMIN: CRITICAL SERVER ERROR
// ═══════════════════════════════════════════════════════════════════════════════

async function sendAdminErrorAlert(errorMessage, { route, method, stack }) {
  const adminEmail = ADMIN_ADDRESS();
  if (!adminEmail) return;
  await send({
    to: adminEmail,
    subject: `[TruthGuard CRITICAL] Server Error: ${errorMessage.slice(0, 60)}`,
    text: `Critical error at ${method} ${route}: ${errorMessage}\n\n${stack}`,
    html: wrap(`
      <div style="background:rgba(239,68,68,0.1);border:2px solid rgba(239,68,68,0.4);border-radius:12px;padding:16px;margin-bottom:20px;">
        <div style="font-size:16px;font-weight:700;color:#f87171;">🚨 Critical Server Error</div>
        <div style="font-size:13px;color:#94a3b8;margin-top:4px;">${new Date().toISOString()}</div>
      </div>
      ${h("Error Details")}
      <table style="width:100%;background:#0f172a;border-radius:14px;border:1px solid #334155;margin:16px 0;">
        <tr><td style="padding:12px 18px;border-bottom:1px solid #1e293b;">
          <span style="font-size:12px;color:#64748b;">Route</span><br/>
          <span style="color:#e2e8f0;font-family:monospace;">${method || "?"} ${route || "?"}</span>
        </td></tr>
        <tr><td style="padding:12px 18px;border-bottom:1px solid #1e293b;">
          <span style="font-size:12px;color:#64748b;">Error</span><br/>
          <span style="color:#f87171;font-weight:600;">${errorMessage}</span>
        </td></tr>
        <tr><td style="padding:12px 18px;">
          <span style="font-size:12px;color:#64748b;">Stack trace</span><br/>
          <pre style="color:#64748b;font-size:11px;overflow:auto;white-space:pre-wrap;margin:6px 0 0;">${(stack || "").slice(0, 600)}</pre>
        </td></tr>
      </table>
    `)
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 16. ADMIN: DAILY SUMMARY
// ═══════════════════════════════════════════════════════════════════════════════

async function sendAdminDailySummary({ totalUsers, newUsersToday, analysesToday, fakeDetected, cacheHitRate }) {
  const adminEmail = ADMIN_ADDRESS();
  if (!adminEmail) return;
  await send({
    to: adminEmail,
    subject: `[TruthGuard] Daily Summary — ${new Date().toLocaleDateString()}`,
    text: `Daily summary: ${newUsersToday} new users, ${analysesToday} analyses, ${fakeDetected} fakes detected, ${cacheHitRate}% cache hit rate.`,
    html: wrap(`
      ${h(`📊 Daily Summary — ${new Date().toLocaleDateString()}`)}
      <table cellpadding="0" cellspacing="0" style="width:100%;background:#0f172a;border-radius:16px;border:1px solid #334155;margin:20px 0;">
        <tr>
          ${stat("Total Users", totalUsers)}
          ${stat("New Today", `<span style="color:#4ade80;">+${newUsersToday}</span>`)}
        </tr>
        <tr style="border-top:1px solid #1e293b;">
          ${stat("Analyses Today", analysesToday)}
          ${stat("Fakes Found", `<span style="color:#f87171;">${fakeDetected}</span>`)}
        </tr>
        <tr style="border-top:1px solid #1e293b;">
          ${stat("Cache Hit Rate", `<span style="color:#818cf8;">${cacheHitRate}%</span>`, "API calls saved")}
          ${stat("Server Status", pill("HEALTHY", "green"))}
        </tr>
      </table>
      ${btn("Open Admin Panel →", `${APP_URL()}/admin`)}
    `)
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 17. REPORT EXPORTED (when CSV/PDF export is ready)
// ═══════════════════════════════════════════════════════════════════════════════

async function sendExportReadyEmail(email, name, { exportUrl, format, recordCount }) {
  await send({
    to: email,
    subject: `Your TruthGuard export is ready (${recordCount} records)`,
    text: `Hi ${name}, your ${format} export of ${recordCount} records is ready. Download: ${exportUrl}`,
    html: wrap(`
      ${h("Your export is ready 📦")}
      ${p(`Hi <strong style="color:#f1f5f9;">${name}</strong>, your data export has been prepared and is ready to download.`)}
      <div style="background:#0f172a;border-radius:14px;border:1px solid #334155;padding:16px 20px;margin:20px 0;">
        <div style="margin-bottom:8px;"><span style="color:#64748b;">Format: </span><span style="color:#e2e8f0;font-weight:600;">${format?.toUpperCase()}</span></div>
        <div><span style="color:#64748b;">Records: </span><span style="color:#e2e8f0;font-weight:600;">${recordCount}</span></div>
      </div>
      ${p("This download link expires in <strong style=\"color:#f1f5f9;\">24 hours</strong>.")}
      ${btn("Download Export →", exportUrl, "#10b981")}
    `)
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 18. PRO UPGRADE: UTR SUBMITTED (ADMIN ALERT)
// ═══════════════════════════════════════════════════════════════════════════════

async function sendUtrSubmittedAdminAlert(user, utrNumber) {
  const adminEmail = ADMIN_ADDRESS();
  if (!adminEmail) return;
  await send({
    to: adminEmail,
    subject: `[TruthGuard Pro] Action Required: New UPI Payment (UTR: ${utrNumber})`,
    text: `User ${user.email} submitted UTR ${utrNumber} for Pro upgrade. Check your bank and approve in the Admin Panel.`,
    html: wrap(`
      ${h("New UPI Payment Submitted 💸")}
      ${p(`A user has submitted a UPI transaction ID (UTR) to upgrade their account to TruthGuard Pro.`)}
      <table style="width:100%;background:#0f172a;border-radius:14px;border:1px solid #334155;margin:16px 0;">
        <tr><td style="padding:12px 18px;border-bottom:1px solid #1e293b;">
          <span style="font-size:12px;color:#64748b;">User</span><br/>
          <span style="color:#e2e8f0;font-weight:600;">${user.name} (${user.email})</span>
        </td></tr>
        <tr><td style="padding:12px 18px;border-bottom:1px solid #1e293b;">
          <span style="font-size:12px;color:#64748b;">UTR Number</span><br/>
          <span style="color:#fbbf24;font-family:monospace;font-size:18px;letter-spacing:1px;">${utrNumber}</span>
        </td></tr>
        <tr><td style="padding:12px 18px;">
          <span style="font-size:12px;color:#64748b;">Action Required</span><br/>
          <span style="color:#e2e8f0;">Please check your bank/UPI app for this transaction. If received, click Approve below.</span>
        </td></tr>
      </table>
      ${btn("Open Admin Panel →", `${APP_URL()}/admin/payments`, "#10b981")}
    `)
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 19. PRO UPGRADE: ACTIVATED
// ═══════════════════════════════════════════════════════════════════════════════

async function sendProActivatedEmail(email, name) {
  await send({
    to: email,
    subject: `Welcome to TruthGuard Pro! 🚀`,
    text: `Hi ${name}, your payment was verified and your account is now upgraded to TruthGuard Pro. Enjoy unlimited analyses!`,
    html: wrap(`
      <div style="text-align:center;font-size:48px;margin-bottom:16px;">🚀</div>
      ${h("Welcome to TruthGuard Pro!")}
      ${p(`Hi <strong style="color:#f1f5f9;">${name}</strong>, your UPI payment has been successfully verified by our team.`)}
      <div style="background:linear-gradient(135deg,rgba(99,102,241,0.1),rgba(139,92,246,0.1));border:1px solid rgba(99,102,241,0.3);border-radius:16px;padding:20px;margin:24px 0;text-align:center;">
        <div style="font-size:20px;font-weight:700;color:#a5b4fc;margin-bottom:8px;">Your account is now Pro</div>
        <div style="color:#e2e8f0;font-size:14px;line-height:1.6;">You now have completely unlimited access to AI video, audio, and news analysis. No more daily limits!</div>
      </div>
      ${btn("Start Analyzing Now →", `${APP_URL()}/analyze`)}
    `)
  });
}

// ═══════════════════════════════════════════════════════════════════════════════
// 20. PRO UPGRADE: REJECTED
// ═══════════════════════════════════════════════════════════════════════════════

async function sendUtrRejectedEmail(email, name, reason) {
  await send({
    to: email,
    subject: `Update regarding your TruthGuard Pro upgrade`,
    text: `Hi ${name}, we could not verify your UPI payment. Reason: ${reason}. Please contact support.`,
    html: wrap(`
      ${h("Payment verification failed")}
      ${p(`Hi <strong style="color:#f1f5f9;">${name}</strong>, we were unable to verify the UPI transaction ID (UTR) you submitted for the Pro upgrade.`)}
      <div style="background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);border-radius:14px;padding:16px 20px;margin:20px 0;font-size:14px;">
        <div style="color:#f87171;font-weight:600;margin-bottom:4px;">Reason:</div>
        <div style="color:#e2e8f0;">${reason}</div>
      </div>
      ${p("If you believe this is a mistake or the money was debited from your account, please reply to this email and our support team will manually investigate it for you.")}
      ${btn("Try Again", `${APP_URL()}/upgrade`, "#64748b")}
    `)
  });
}

// ─── Exports ──────────────────────────────────────────────────────────────────

module.exports = {
  isEmailConfigured,
  // Account
  sendSignupCode,
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendPasswordChangedEmail,
  sendLoginAlertEmail,
  sendAccountLockedEmail,
  sendEmailChangedEmail,
  sendInactivityEmail,
  sendAccountDeletedEmail,
  // Analysis
  sendAnalysisCompleteEmail,
  sendHighRiskAlertEmail,
  sendQuotaWarningEmail,
  sendExportReadyEmail,
  // Weekly/digest
  sendWeeklyDigestEmail,
  // Admin
  sendAdminNewUserAlert,
  sendAdminErrorAlert,
  sendAdminDailySummary,
  // Payments
  sendUtrSubmittedAdminAlert,
  sendProActivatedEmail,
  sendUtrRejectedEmail,
};

import Link from "next/link";
import { useRouter } from "next/router";
import { useRef, useState, useEffect } from "react";

import { useAuth } from "../utils/auth";
import { useTheme } from "../utils/theme";


function getInitials(value = "") {
  const parts = value.trim().split(/\s+/).filter(Boolean);

  if (!parts.length) {
    return "TG";
  }

  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function HomeShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
      <path
        d="M12 3.2 6.3 5.6v4.1c0 4 2.4 7.7 5.7 9 3.3-1.3 5.7-5 5.7-9V5.6L12 3.2Z"
        stroke="#18a76d"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <circle cx="10.2" cy="10.2" r="2.2" stroke="#2563eb" strokeWidth="1.8" />
      <path d="m11.8 11.8 2.2 2.2" stroke="#2563eb" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3.1v2.6h3.2c1.9-1.7 3-4.2 3-7.5Z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.7 0 4.9-.9 6.6-2.3l-3.2-2.6c-.9.6-2 .9-3.4.9-2.6 0-4.8-1.8-5.6-4.2H3.1v2.7A10 10 0 0 0 12 22Z"
      />
      <path
        fill="#FBBC05"
        d="M6.4 13.8a6 6 0 0 1 0-3.6V7.5H3.1a10 10 0 0 0 0 9l3.3-2.7Z"
      />
      <path
        fill="#EA4335"
        d="M12 6c1.4 0 2.7.5 3.7 1.5l2.8-2.8A10 10 0 0 0 3.1 7.5l3.3 2.7C7.2 7.8 9.4 6 12 6Z"
      />
    </svg>
  );
}

function ProfileAvatar({ user }) {
  const isGoogleUser = user?.provider === "google";

  if (isGoogleUser && user?.avatarUrl) {
    return (
      <img
        src={user.avatarUrl}
        alt={user?.name || "User"}
        className="h-12 w-12 rounded-full object-cover"
      />
    );
  }

  if (isGoogleUser) {
    return (
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm">
        <GoogleMark />
      </span>
    );
  }

  return (
    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sand text-lg font-semibold text-ink">
      {getInitials(user?.name || user?.email || "")}
    </span>
  );
}

export default function Navbar() {
  const router = useRouter();
  const { isDark, toggleTheme } = useTheme();
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const panelHref = isAdmin ? "/admin/panel" : "/analyze";
  const panelLabel = isAdmin ? "Admin panel" : "Analyze";
  const verifiedLabel = user?.googleId ? "Verified Google user" : "Verified user";
  const isPro = user?.role === "pro" || user?.role === "admin";

  // Minimal mode: on login/admin pages show only a home icon + relevant buttons
  const isLoginPage = router.pathname === "/login";
  const isAdminLoginPage = router.pathname === "/admin";
  const isMinimalNav = isLoginPage || isAdminLoginPage;

  const btnBase = `rounded-xl border px-4 py-2 text-sm font-medium transition ${isDark ? "border-white/12 bg-white/5 text-white hover:bg-white/10" : "border-ink/10 bg-white text-ink hover:bg-mist"}`;
  const iconBtnBase = `inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${isDark ? "border-white/12 bg-white/5 text-white hover:bg-white/10" : "border-ink/10 bg-white text-ink hover:bg-mist"}`;

  const ThemeIcon = () => isDark ? (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <path d="M12 3v2.2m0 13.6V21m9-9h-2.2M5.2 12H3m14.2 6.2l-1.5-1.5M8.3 8.3 6.8 6.8m10.4 0-1.5 1.5M8.3 15.7l-1.5 1.5M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
      <path d="M19 14.5A7 7 0 0 1 9.5 5a7.2 7.2 0 1 0 9.5 9.5Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );

  const handleLogout = () => {
    logout();
    router.push("/");
    setProfileDropdownOpen(false);
  };

  const toggleProfileDropdown = () => {
    setProfileDropdownOpen(!profileDropdownOpen);
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setProfileDropdownOpen(false);
      }
    };
    if (profileDropdownOpen) {
      document.addEventListener("click", handleClickOutside);
    }
    return () => {
      document.removeEventListener("click", handleClickOutside);
    };
  }, [profileDropdownOpen]);

  return (
    <header
      className={`w-full border-b px-3 py-4 shadow-panel backdrop-blur sm:px-4 lg:px-6 ${
        isDark ? "border-white/10 bg-[#0d162d]/92 text-white" : "border-white/70 bg-white/92 text-ink"
      }`}
    >
      <div className="flex w-full items-center justify-between gap-3">

        {/* ── LEFT: home icon on minimal pages, brand link otherwise ─── */}
        <div className="min-w-0 flex-shrink-0">
          {isMinimalNav ? (
            // Compact home icon button
            <Link
              href="/"
              aria-label="Go to home"
              className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                isDark ? "border-white/12 bg-white/5 text-white hover:bg-white/10" : "border-ink/10 bg-white text-ink hover:bg-mist"
              }`}
            >
              <svg viewBox="0 0 24 24" fill="none" width="18" height="18" aria-hidden="true">
                <path d="M4.5 10.5 12 4l7.5 6.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
                <path d="M6.5 9.5v9h11v-9" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
                <path d="M10 18.5v-4h4v4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
              </svg>
            </Link>
          ) : isAuthenticated ? (
            <Link
              href={panelHref}
              className={`inline-flex w-full items-center gap-3 rounded-full border px-4 py-2.5 text-sm font-semibold transition sm:w-auto ${
                isDark
                  ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-100 hover:bg-emerald-400/16"
                  : "border-tide/20 bg-tide/10 text-tide hover:bg-tide/15"
              }`}
            >
              <span className={`flex h-11 w-11 items-center justify-center rounded-full ${
                isDark ? "bg-white/92" : "bg-white shadow-sm"
              }`}>
                <HomeShieldIcon />
              </span>
              <span className="truncate">{panelLabel}</span>
            </Link>
          ) : (
            <Link
              href="/"
              className={`inline-flex w-full items-center gap-3 rounded-full border px-4 py-2.5 text-sm font-semibold transition sm:w-auto ${
                isDark
                  ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-100 hover:bg-emerald-400/16"
                  : "border-tide/20 bg-tide/10 text-tide hover:bg-tide/15"
              }`}
            >
              <span className={`flex h-11 w-11 items-center justify-center rounded-full ${
                isDark ? "bg-white/92" : "bg-white shadow-sm"
              }`}>
                <HomeShieldIcon />
              </span>
              <span className="truncate">TruthGuard</span>
            </Link>
          )}
        </div>

        {/* ── RIGHT: context-aware buttons ──────────────────────────── */}
        {isMinimalNav ? (
          // Minimal nav: only relevant button + theme toggle
          <nav className="flex items-center gap-2">
            {/* On /login: show Admin. On /admin: show Sign In */}
            {isLoginPage && (
              <Link href="/admin" className={btnBase}>Admin</Link>
            )}
            {isAdminLoginPage && (
              <Link href="/login" className={btnBase}>Sign In</Link>
            )}
            <button type="button" onClick={toggleTheme} aria-label="Toggle color theme" className={iconBtnBase}>
              <ThemeIcon />
            </button>
          </nav>
        ) : isAuthenticated ? (
          <div className="flex items-center gap-3">
            {/* Pro badge for pro/admin users */}
            {isPro && (
              <span style={{
                fontSize: ".65rem", fontWeight: 800, letterSpacing: ".05em",
                padding: ".22rem .6rem", borderRadius: "999px",
                background: "linear-gradient(135deg, rgba(245,158,11,.18), rgba(249,115,22,.18))",
                color: "#f59e0b", border: "1px solid rgba(245,158,11,.3)",
                whiteSpace: "nowrap"
              }}>{isAdmin ? "🛡 Admin" : "⚡ PRO"}</span>
            )}
            {/* Upgrade button for free users */}
            {!isPro && (
              <Link href="/upgrade" style={{
                display: "inline-flex", alignItems: "center", gap: ".35rem",
                padding: ".4rem .9rem", borderRadius: "999px", fontSize: ".76rem", fontWeight: 700,
                background: "linear-gradient(135deg, #f59e0b, #f97316)",
                color: "#fff", textDecoration: "none",
                boxShadow: "0 3px 12px rgba(245,158,11,.28)", whiteSpace: "nowrap"
              }}>
                <svg viewBox="0 0 24 24" fill="none" width="12" height="12"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"/></svg>
                Upgrade
              </Link>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition ${
                isDark
                  ? "border-white/12 bg-white/5 text-white hover:bg-white/10"
                  : "border-ink/10 bg-white text-ink hover:bg-mist"
              }`}
            >
              <ThemeIcon />
            </button>


            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={toggleProfileDropdown}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 transition hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2"
                style={{
                  borderColor: isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.1)",
                  backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "white"
                }}
              >
                <ProfileAvatar user={user} />
              </button>

              {profileDropdownOpen && (
                <div
                  className={`absolute right-0 top-full mt-2 w-72 rounded-xl border shadow-lg backdrop-blur-sm z-50 ${
                    isDark
                      ? "border-white/20 bg-[#0d162d]/95 text-white"
                      : "border-ink/10 bg-white/95 text-ink"
                  }`}
                >
                  <div className="p-4 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="flex-shrink-0">
                        <ProfileAvatar user={user} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-base font-semibold">{user?.name || user?.email?.split("@")[0] || "User"}</p>
                        <p className={`truncate text-sm ${isDark ? "text-slate-300" : "text-ink/70"}`}>
                          {user?.email}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-opacity-20" style={{ borderColor: isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.1)" }}>
                      <p className="theme-accent text-sm font-semibold mb-3">{verifiedLabel}</p>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className={`w-full rounded-lg px-4 py-2 text-sm font-medium transition ${
                          isDark
                            ? "bg-red-500/20 text-red-300 hover:bg-red-500/30"
                            : "bg-red-50 text-red-600 hover:bg-red-100"
                        }`}
                      >
                        Sign out
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <nav className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
            <Link href="/login" className={btnBase}>Sign In</Link>
            <Link href="/admin" className={btnBase}>Admin</Link>
            <button type="button" onClick={toggleTheme} aria-label="Toggle color theme" className={iconBtnBase}>
              <ThemeIcon />
            </button>
          </nav>
        )}

      </div>
    </header>
  );
}

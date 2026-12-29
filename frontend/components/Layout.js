import Link from "next/link";
import { useRouter } from "next/router";

import Navbar from "./Navbar";
import { useTheme } from "../utils/theme";

const heroByRoute = {
  "/admin": {
    eyebrow: "Admin Console",
    title: "Oversee platform health, access points, and verification operations.",
    copy: "Keep TruthGuard organized with one place for admin-oriented context and quick control links."
  },
  "/admin/panel": {
    eyebrow: "Admin Console",
    title: "Review platform totals and recent analysis activity with admin-only access.",
    copy: "This panel is reserved for admin accounts and is separated from the normal user dashboard."
  },
  "/login": {
    eyebrow: "Secure Access",
    title: "Sign in to review saved checks and continue your investigations.",
    copy: "Your account keeps article verdicts, credibility scores, and source checks in one personal workspace."
  },
  "/register": {
    eyebrow: "Create Workspace",
    title: "Start saving your verification history in one secure place.",
    copy: "Create an account to keep every article check, score, and reasoning trail ready for later review."
  },
  "/dashboard": {
    eyebrow: "Analysis Dashboard",
    title: "Analyze news from text, a URL, or an uploaded image in one place.",
    copy:
      "Run a fresh check at the top of the page, then review saved verdicts, scores, and trends right below it."
  }
};

export default function Layout({ children }) {
  const router = useRouter();
  const isHomePage = router.pathname === "/";
  const isAuthPage = ["/login", "/register"].includes(router.pathname);   // show navbar
  const isAdminLoginPage = router.pathname === "/admin";                  // no navbar
  const isMinimalPage = isAuthPage || isAdminLoginPage;
  const { isDark } = useTheme();
  const hero = heroByRoute[router.pathname] || {
    eyebrow: "TruthGuard",
    title: "Investigate a claim with context, evidence, and transparent scoring.",
    copy: "Every report keeps the AI judgment grounded with external verification layers."
  };

  return (
    <div
      className={`min-h-screen ${
        isDark
          ? "bg-[radial-gradient(circle_at_top,_rgba(16,185,129,0.12),_transparent_22%),linear-gradient(180deg,#071022_0%,#0d1730_52%,#101d38_100%)] text-white"
          : "bg-mesh text-ink"
      }`}
    >
      {/* Show navbar on all pages EXCEPT the admin login page */}
      {isAdminLoginPage ? null : (
        <div className="w-full px-0 pt-0">
          <Navbar />
        </div>
      )}
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 pb-12 pt-6 sm:px-6 lg:px-8">

        {isHomePage || isMinimalPage ? null : (
          <section className="space-y-6 pb-8 pt-8">
            <p className="theme-accent text-sm uppercase tracking-[0.35em]">
              {hero.eyebrow}
            </p>
            <div className="space-y-4">
              <h1 className="max-w-4xl font-display text-4xl leading-tight sm:text-5xl">
                {hero.title}
              </h1>
              <p className="theme-text-secondary max-w-2xl text-base leading-7 sm:text-lg">
                {hero.copy}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 text-sm">
              <span className="theme-card rounded-full px-4 py-2 shadow-sm">
                Real / Fake / Misleading verdicts
              </span>
              <span className="theme-card rounded-full px-4 py-2 shadow-sm">
                Google Fact Check + NewsAPI verification
              </span>
              <span className="theme-card rounded-full px-4 py-2 shadow-sm">
                Persistent analysis history
              </span>
            </div>
          </section>
        )}
        <main className={`flex-1 ${isMinimalPage ? "flex items-center justify-center py-8" : ""}`}>{children}</main>
      </div>
    </div>
  );
}

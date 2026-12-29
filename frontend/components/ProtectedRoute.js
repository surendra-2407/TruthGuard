import { useEffect } from "react";
import { useRouter } from "next/router";

import { useAuth } from "../utils/auth";

export default function ProtectedRoute({ children }) {
  const router = useRouter();
  const { ready, isAuthenticated } = useAuth();

  useEffect(() => {
    if (ready && !isAuthenticated) {
      router.replace(`/login?next=${encodeURIComponent(router.asPath)}`);
    }
  }, [isAuthenticated, ready, router]);

  if (!ready || !isAuthenticated) {
    return (
      <div className="theme-panel p-8 text-center">
        <p className="font-display text-2xl">Securing your workspace...</p>
        <p className="theme-text-muted mt-2 text-sm">You'll be redirected if you're not signed in.</p>
      </div>
    );
  }

  return children;
}

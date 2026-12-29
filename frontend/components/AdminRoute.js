import { useEffect } from "react";
import { useRouter } from "next/router";

import { useAuth } from "../utils/auth";

export default function AdminRoute({ children }) {
  const router = useRouter();
  const { ready, isAuthenticated, isAdmin } = useAuth();

  useEffect(() => {
    if (!ready) {
      return;
    }

    if (!isAuthenticated) {
      router.replace("/admin");
      return;
    }

    if (!isAdmin) {
      router.replace("/dashboard");
    }
  }, [isAdmin, isAuthenticated, ready, router]);

  if (!ready || !isAuthenticated || !isAdmin) {
    return (
      <div className="theme-panel p-8 text-center">
        <p className="font-display text-2xl">Checking admin access...</p>
        <p className="theme-text-muted mt-2 text-sm">Only admin accounts can open this page.</p>
      </div>
    );
  }

  return children;
}

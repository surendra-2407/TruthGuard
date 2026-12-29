import { createContext, useContext, useEffect, useState } from "react";

const STORAGE_KEY = "truthguard-session";
const AuthContext = createContext(null);

export function getStoredSession() {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "null");
  } catch (_error) {
    return null;
  }
}

export function getToken() {
  return getStoredSession()?.token || "";
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSession(getStoredSession());
    setReady(true);
  }, []);

  const login = (nextSession) => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
  };

  const logout = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setSession(null);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user || null,
        token: session?.token || "",
        isAuthenticated: Boolean(session?.token),
        isAdmin: session?.user?.role === "admin",
        ready,
        login,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}

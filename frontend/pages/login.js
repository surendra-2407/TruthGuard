import Head from "next/head";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";

import { googleLoginUser, loginUser } from "../services/api";
import { useAuth } from "../utils/auth";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const googleButtonRef = useRef(null);
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);
  const [googleRendered, setGoogleRendered] = useState(false);
  const [error, setError] = useState("");
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

  useEffect(() => {
    if (!googleClientId || typeof window === "undefined") {
      return;
    }

    if (window.google?.accounts?.id) {
      setGoogleReady(true);
      return;
    }

    const intervalId = window.setInterval(() => {
      if (window.google?.accounts?.id) {
        setGoogleReady(true);
        window.clearInterval(intervalId);
      }
    }, 300);

    const timeoutId = window.setTimeout(() => {
      window.clearInterval(intervalId);
    }, 10000);

    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(timeoutId);
    };
  }, [googleClientId]);

  useEffect(() => {
    if (!googleClientId || !googleReady || typeof window === "undefined" || !window.google || !googleButtonRef.current) {
      return;
    }

    try {
      googleButtonRef.current.innerHTML = "";
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          setGoogleLoading(true);
          setError("");

          try {
            const session = await googleLoginUser({ credential: response.credential });
            login(session);
            router.push("/dashboard");
          } catch (requestError) {
            setError(requestError.response?.data?.message || "Google sign-in failed. Please try again.");
          } finally {
            setGoogleLoading(false);
          }
        }
      });

      window.google.accounts.id.renderButton(googleButtonRef.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "signin_with",
        shape: "pill",
        width: 320
      });
      setGoogleRendered(true);
    } catch (_error) {
      setGoogleRendered(false);
    }
  }, [googleClientId, googleReady, login, router]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const session = await loginUser(form);
      login(session);
      const nextPath = typeof router.query.next === "string" ? router.query.next : "/dashboard";
      router.push(nextPath);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Sign In | TruthGuard</title>
      </Head>
      {googleClientId ? (
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
          onLoad={() => setGoogleReady(true)}
        />
      ) : null}

      <section className="theme-panel w-full max-w-md p-6 sm:p-8">
        <h1 className="font-display text-3xl text-center">Sign in</h1>

        <form className="mt-6 grid gap-5" onSubmit={handleSubmit}>
          <div>
            <label className="label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              className="input-shell"
              placeholder="you@example.com"
              required
            />
          </div>

          <div>
            <label className="label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              value={form.password}
              onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
              className="input-shell"
              placeholder="Enter your password"
              required
            />
          </div>

          {error ? <div className="rounded-3xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div> : null}

          <button
            type="submit"
            disabled={loading}
            className="theme-primary-button rounded-full px-6 py-3 text-sm font-semibold disabled:opacity-70"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        {googleClientId ? (
          <div className="mt-6">
            <div className="theme-divider mb-5 border-t" />
            <p className="theme-text-secondary mb-4 text-center text-sm">Or continue with Google</p>
            <div className="flex min-h-[46px] justify-center">
              <div ref={googleButtonRef} />
            </div>
            {!googleRendered && googleReady ? (
              <div className="mt-3 flex justify-center">
                <button
                  type="button"
                  onClick={() => window.google?.accounts?.id?.prompt?.()}
                  className="theme-ghost-button inline-flex items-center gap-3 rounded-full px-5 py-3 text-sm font-semibold"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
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
                  <span>Continue with Google</span>
                </button>
              </div>
            ) : null}
            {googleLoading ? <p className="theme-text-secondary mt-3 text-center text-sm">Signing in with Google...</p> : null}
          </div>
        ) : null}

        <p className="theme-text-secondary mt-6 text-sm">
          Don't have an account?{" "}
          <Link href="/register" className="theme-accent font-semibold">
            Create one
          </Link>
        </p>
      </section>
    </>
  );
}

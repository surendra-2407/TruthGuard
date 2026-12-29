import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";

import { registerUser, sendVerificationCode } from "../services/api";
import { useAuth } from "../utils/auth";

export default function RegisterPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    verificationCode: ""
  });
  const [loading, setLoading] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleSendCode = async () => {
    if (!form.email) {
      setError("Enter your email first");
      return;
    }

    setSendingCode(true);
    setError("");
    setMessage("");

    try {
      await sendVerificationCode({ email: form.email });
      setMessage("Verification code sent to your email.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not send the verification code.");
    } finally {
      setSendingCode(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const session = await registerUser(form);
      login(session);
      router.push("/dashboard");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Create Account | TruthGuard</title>
      </Head>

      <section className="theme-panel w-full max-w-md p-6 sm:p-8">
        <h1 className="font-display text-3xl text-center">Create account</h1>

        <form className="mt-6 grid gap-5" onSubmit={handleSubmit}>
          <div>
            <label className="label" htmlFor="name">
              Name
            </label>
            <input
              id="name"
              name="name"
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              className="input-shell"
              placeholder="Your name"
              required
            />
          </div>

          <div>
            <label className="label" htmlFor="email">
              Email
            </label>
            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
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
              <button
                type="button"
                onClick={handleSendCode}
                disabled={sendingCode}
                className="theme-ghost-button rounded-full px-5 py-3 text-sm font-semibold disabled:opacity-70"
              >
                {sendingCode ? "Sending..." : "Send code"}
              </button>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              minLength={6}
              value={form.password}
              onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
              className="input-shell"
              placeholder="Choose a password"
              required
            />
          </div>

          <div>
            <label className="label" htmlFor="verificationCode">
              Verification code
            </label>
            <input
              id="verificationCode"
              name="verificationCode"
              value={form.verificationCode}
              onChange={(event) =>
                setForm((current) => ({ ...current, verificationCode: event.target.value.replace(/\D/g, "").slice(0, 6) }))
              }
              className="input-shell"
              placeholder="Enter the 6-digit code"
              inputMode="numeric"
              required
            />
          </div>

          {message ? <div className="rounded-3xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</div> : null}
          {error ? <div className="rounded-3xl bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</div> : null}

          <button
            type="submit"
            disabled={loading}
            className="theme-primary-button rounded-full px-6 py-3 text-sm font-semibold disabled:opacity-70"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="theme-text-secondary mt-6 text-sm">
          Already have an account?{" "}
          <Link href="/login" className="theme-accent font-semibold">
            Sign in
          </Link>
        </p>
      </section>
    </>
  );
}

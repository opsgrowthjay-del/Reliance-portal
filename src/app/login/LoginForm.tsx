"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { BrandMark } from "../BrandMark";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = (await response.json()) as { error?: string; user?: { role: string } };
    if (!response.ok || !data.user) {
      setError(plainSignInError(data.error));
      setBusy(false);
      return;
    }
    router.replace(data.user.role === "admin" ? "/admin" : "/portal");
    router.refresh();
  }

  return (
    <main id="main" className="shell py-8 sm:py-14">
      <section className="card mx-auto max-w-xl p-6 sm:p-8">
        <BrandMark
          size="lg"
          kicker="Reliance"
          title="Reliance Client Portal"
          detail="Review your homeowner leads."
        />
        <p className="help mt-4 max-w-xl">
          Sign in with your email and password, open a lead, and tap whether it is a good lead or not a good fit. This preview uses sample leads.
        </p>

        <form className="mt-8 space-y-4" onSubmit={onSubmit}>
          <div>
            <label className="lbl" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              className="field"
              type="email"
              autoComplete="username"
              inputMode="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div>
            <label className="lbl" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              className="field"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <button
              className="btn btn-secondary mt-2"
              type="button"
              aria-pressed={showPassword}
              onClick={() => setShowPassword((current) => !current)}
            >
              {showPassword ? "Hide password" : "Show password"}
            </button>
          </div>
          {error ? (
            <p className="text-[var(--rose)]" role="alert">
              {error}
            </p>
          ) : null}
          <button className="btn btn-primary w-full" disabled={busy} type="submit">
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}

function plainSignInError(message?: string): string {
  if (!message || message === "Invalid email or password") {
    return "That email or password did not match. Please try again.";
  }
  if (message === "Unable to sign in") {
    return "Sign in did not work. Please try again.";
  }
  return message;
}

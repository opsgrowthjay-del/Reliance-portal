"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { DEMO_ACCOUNTS } from "@/lib/constants";
import { BrandMark } from "../BrandMark";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  async function finish(response: Response) {
    const data = (await response.json()) as { error?: string; user?: { role: string } };
    if (!response.ok || !data.user) {
      setError(data.error || "Unable to sign in");
      return;
    }
    router.replace(data.user.role === "admin" ? "/admin" : "/portal");
    router.refresh();
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy("login");
    setError("");
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    await finish(response);
    setBusy("");
  }

  async function demo(account: string) {
    setBusy(account);
    setError("");
    const response = await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ account }),
    });
    await finish(response);
    setBusy("");
  }

  return (
    <main className="shell py-8 sm:py-14">
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="card p-6 sm:p-8">
          <BrandMark
            size="lg"
            kicker="Reliance"
            title="Reliance Client Portal"
            detail="Exclusive homeowner leads, reviewed in your own portal."
          />
          <p className="mt-4 max-w-xl text-[var(--body)]">
            Installers review only their own leads, mark quality, and send disposition notes back to the exact Meta ad
            that generated the inquiry. This preview is running on sample data.
          </p>

          <form className="mt-8 space-y-4" onSubmit={onSubmit}>
            <div>
              <label className="lbl" htmlFor="email">
                Company email
              </label>
              <input
                id="email"
                className="field"
                type="email"
                autoComplete="username"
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
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </div>
            {error ? <p className="text-sm text-[var(--rose)]">{error}</p> : null}
            <button className="btn btn-primary w-full" disabled={Boolean(busy)} type="submit">
              {busy === "login" ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </section>

        <section className="card p-6 sm:p-8">
          <h2 className="text-lg font-semibold">Sample logins</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Use a one-click demo session or type the sample credentials. Each installer account is isolated from the other.
          </p>
          <div className="mt-5 space-y-3">
            {DEMO_ACCOUNTS.map((account) => (
              <div key={account.key} className="rounded-2xl border border-[var(--line)] bg-[#101729] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{account.label}</p>
                    <p className="mt-1 text-sm text-[var(--muted)]">{account.description}</p>
                    <p className="mt-2 font-mono text-xs text-[var(--navy)]">
                      {account.email}
                      <br />
                      {account.password}
                    </p>
                  </div>
                  <button
                    className="btn btn-secondary shrink-0"
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => demo(account.key)}
                  >
                    {busy === account.key ? "Opening…" : "Open"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

type AccountRole = "buyer" | "seller";
type AuthMode = "login" | "signup";

export function MagicLinkForm({ initialMode }: { initialMode: AuthMode }) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AccountRole>("buyer");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  function chooseMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError("");
    setSent(false);
    const params = new URLSearchParams(window.location.search);
    const nextPath = nextMode === "signup" ? "/signup" : "/login";
    window.history.replaceState(
      null,
      "",
      `${nextPath}${params.size ? `?${params.toString()}` : ""}`,
    );
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const next = new URLSearchParams(window.location.search).get("next") ?? "/";
      const response = await fetch("/api/auth/magic-link/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role, next }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        setError(data?.detail ?? "We couldn’t send your secure link. Please try again.");
        return;
      }
      setSent(true);
    } catch {
      setError("We couldn’t reach the sign-in service. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-[calc(100vh-9rem)] items-center justify-center bg-[#f5f3ee] px-4 py-12 dark:bg-zinc-950">
      <Card className="w-full max-w-md overflow-hidden rounded-3xl border-zinc-200/80 shadow-xl shadow-zinc-900/5 dark:border-white/[0.08]">
        <CardHeader className="items-center px-7 pt-8 text-center sm:px-9 sm:pt-10">
          <span className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-950 text-sm font-bold text-lime-300 dark:bg-lime-300 dark:text-zinc-950">
            AI
          </span>
          <CardTitle className="text-2xl font-medium tracking-tight">
            {sent ? "Check your inbox" : mode === "signup" ? "Create your account" : "Welcome back"}
          </CardTitle>
          <CardDescription className="max-w-sm text-sm leading-6">
            {sent
              ? "If we can complete your request, a secure link is on its way."
              : mode === "signup"
                ? "Create an account with your email. No password needed."
                : "Sign in securely with your email. No password needed."}
          </CardDescription>
        </CardHeader>

        <CardContent className="px-7 pb-8 sm:px-9 sm:pb-10">
          {sent ? (
            <div className="flex flex-col gap-5">
              <div aria-live="polite" className="rounded-2xl border border-lime-200 bg-lime-50 p-4 text-sm leading-6 text-zinc-700 dark:border-lime-900/50 dark:bg-lime-950/20 dark:text-zinc-300">
                Open the link sent to <span className="font-medium">{email.trim()}</span> to continue. It expires shortly and works only once. If it doesn’t arrive, check your spam folder.
              </div>
              <Button type="button" variant="outline" className="w-full" onClick={() => setSent(false)}>
                Use a different email
              </Button>
            </div>
          ) : (
            <>
              <div role="group" aria-label="Account access" className="mb-5 grid grid-cols-2 rounded-2xl border border-zinc-200 bg-zinc-50 p-1 dark:border-zinc-700 dark:bg-zinc-800">
                {([ ["login", "Sign in"], ["signup", "Create account"] ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={mode === value}
                    onClick={() => chooseMode(value)}
                    className={`rounded-xl py-2 text-sm font-medium transition-colors ${
                      mode === value
                        ? "bg-white text-zinc-950 shadow-sm dark:bg-zinc-900 dark:text-white"
                        : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <form onSubmit={submit} className="flex flex-col gap-5" role="tabpanel">
                <div className="flex flex-col gap-2">
                  <label htmlFor="auth-email" className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    Email address
                  </label>
                  <Input
                    id="auth-email"
                    autoComplete="email"
                    autoFocus
                    placeholder="you@example.com"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  />
                </div>

                {mode === "signup" ? (
                  <fieldset>
                    <legend className="mb-2 text-sm font-medium text-zinc-700 dark:text-zinc-300">
                      I&apos;m here to
                    </legend>
                    <div role="group" aria-label="Account type" className="grid grid-cols-2 gap-2 rounded-2xl border border-zinc-200 bg-zinc-50 p-1 dark:border-zinc-700 dark:bg-zinc-800">
                      {([ ["buyer", "Shop"], ["seller", "Sell"] ] as const).map(([value, label]) => (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={role === value}
                          onClick={() => setRole(value)}
                          className={`rounded-xl py-2 text-sm font-medium transition-colors ${
                            role === value
                              ? "bg-white text-zinc-950 shadow-sm dark:bg-zinc-900 dark:text-white"
                              : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                ) : null}

                {error ? (
                  <Alert className="border-red-200 bg-red-50 text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-300">
                    <AlertDescription className="mt-0 text-red-700 dark:text-red-300">
                      {error}
                    </AlertDescription>
                  </Alert>
                ) : null}

                <Button type="submit" disabled={loading || !email.trim()} className="w-full">
                  {loading
                    ? "Sending secure link…"
                    : mode === "signup"
                      ? "Create account with email"
                      : "Email me a sign-in link"}
                </Button>
                <p className="text-center text-xs leading-5 text-zinc-500 dark:text-zinc-400">
                  One secure link works for both returning and new accounts. No password to remember.
                </p>
              </form>
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

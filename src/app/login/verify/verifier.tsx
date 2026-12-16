"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/";
  }
  return value;
}

export function MagicLinkVerifier() {
  const router = useRouter();
  const started = useRef(false);
  const [message, setMessage] = useState("Verifying your sign-in link…");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let active = true;

    async function verify() {
      const callback = new URL(window.location.href);
      const token = new URLSearchParams(callback.hash.slice(1)).get("token");
      const next = safeNextPath(callback.searchParams.get("next"));
      window.history.replaceState(
        window.history.state,
        "",
        `${callback.pathname}${callback.search}`,
      );

      await Promise.resolve();
      if (!token) {
        if (active) {
          setFailed(true);
          setMessage("This sign-in link is missing or invalid.");
        }
        return;
      }

      try {
        const response = await fetch("/api/auth/magic-link/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
          cache: "no-store",
        });
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(data?.detail ?? "This sign-in link is invalid or has expired.");
        }
        if (!active) return;
        router.replace(next);
        router.refresh();
      } catch (error) {
        if (!active) return;
        setFailed(true);
        setMessage(
          error instanceof Error
            ? error.message
            : "We couldn’t verify this link. Please request a new one.",
        );
      }
    }

    void verify();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main className="flex min-h-[calc(100vh-9rem)] items-center justify-center bg-[#f5f3ee] px-4 py-12 dark:bg-zinc-950">
      <div className="w-full max-w-md rounded-3xl border border-zinc-200/80 bg-white p-8 text-center shadow-xl shadow-zinc-900/5 dark:border-white/[0.08] dark:bg-zinc-900 sm:p-10">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-950 text-sm font-bold text-lime-300 dark:bg-lime-300 dark:text-zinc-950">
          AI
        </span>
        <h1 className="mt-5 text-2xl font-medium tracking-tight text-zinc-950 dark:text-white">
          {failed ? "Link not verified" : "Signing you in"}
        </h1>
        <p aria-live="polite" className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
          {message}
        </p>
        {failed ? (
          <a
            href="/login"
            className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-zinc-950 px-5 text-sm font-semibold text-white transition-colors hover:bg-zinc-700 dark:bg-lime-300 dark:text-zinc-950 dark:hover:bg-lime-200"
          >
            Request a new link
          </a>
        ) : (
          <span
            aria-hidden="true"
            className="mx-auto mt-6 block h-5 w-5 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900 dark:border-zinc-700 dark:border-t-lime-300"
          />
        )}
      </div>
    </main>
  );
}

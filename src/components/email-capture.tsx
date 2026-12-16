"use client";
import { useState } from "react";

export function EmailCapture() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    // In production: POST to your email service
    setDone(true);
  }

  return (
    <section className="border-t border-zinc-200/80 bg-white px-4 py-14 dark:border-white/[0.06] dark:bg-zinc-900 sm:px-6">
      <div className="mx-auto max-w-md text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
          Stay in the loop
        </p>
        <h2 className="mt-2 text-xl font-semibold text-zinc-900 dark:text-zinc-100">
          New drops, weekly
        </h2>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          Get notified when new products land. No spam, unsubscribe any time.
        </p>

        {done ? (
          <p className="mt-6 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
            ✓ You&apos;re on the list
          </p>
        ) : (
          <form onSubmit={submit} className="mt-6 flex flex-col gap-2 sm:flex-row">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm outline-none transition-shadow focus:border-zinc-300 focus:shadow-md dark:border-zinc-700 dark:bg-zinc-800"
            />
            <button
              type="submit"
              className="rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
            >
              Subscribe
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

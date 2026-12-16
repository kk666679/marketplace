"use client";

import { useEffect, useState } from "react";

const MESSAGES = [
  "Thoughtful tech, independently found.",
  "Find a better fit with our AI shopping assistant.",
  "Explore office, wearables, photography and more.",
];

export function AnnouncementBar() {
  const [idx, setIdx] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || dismissed) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % MESSAGES.length), 4000);
    return () => clearInterval(t);
  }, [paused, dismissed]);

  if (dismissed) return null;

  const prev = () => setIdx((i) => (i - 1 + MESSAGES.length) % MESSAGES.length);
  const next = () => setIdx((i) => (i + 1) % MESSAGES.length);

  return (
    <div
      className="relative flex items-center justify-center gap-3 bg-zinc-950 px-10 py-2.5 dark:bg-lime-300"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Prev */}
      <button
        onClick={prev}
        aria-label="Previous message"
        className="absolute left-3 top-1/2 -translate-y-1/2 rounded p-1 text-white/60 transition-colors hover:text-white dark:text-zinc-700 dark:hover:text-zinc-950"
      >
        <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 3 5 8l5 5" />
        </svg>
      </button>

      {/* Message */}
      <p
        key={idx}
        aria-live="polite"
        className="animate-fade-in text-center text-[11px] font-medium tracking-wide text-white dark:text-zinc-950"
      >
        {MESSAGES[idx]}
      </p>

      {/* Dots */}
      <div className="absolute left-1/2 top-full flex -translate-x-1/2 -translate-y-[calc(100%+4px)] gap-1">
        {MESSAGES.map((_, i) => (
          <button
            key={i}
            onClick={() => setIdx(i)}
            aria-label={`Message ${i + 1}`}
            className={`h-1 rounded-full transition-all ${
              i === idx               ? "w-4 bg-lime-300 dark:bg-zinc-950" : "w-1 bg-white/40 dark:bg-zinc-800"
            }`}
          />
        ))}
      </div>

      {/* Next */}
      <button
        onClick={next}
        aria-label="Next message"
        className="absolute right-8 top-1/2 -translate-y-1/2 rounded p-1 text-white/60 transition-colors hover:text-white dark:text-zinc-700 dark:hover:text-zinc-950"
      >
        <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 3l5 5-5 5" />
        </svg>
      </button>

      {/* Dismiss */}
      <button
        onClick={() => setDismissed(true)}
        aria-label="Dismiss"
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-white/50 transition-colors hover:text-white dark:text-zinc-700 dark:hover:text-zinc-950"
      >
        <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M3 3l10 10M13 3 3 13" />
        </svg>
      </button>
    </div>
  );
}

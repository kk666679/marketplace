"use client";

import { useId, useState } from "react";

export type ChainOfThoughtStep = {
  id: string;
  title: string;
  status: "running" | "complete" | "error";
};

export function ChainOfThought({ steps }: { steps: ChainOfThoughtStep[] }) {
  const [expanded, setExpanded] = useState<boolean | null>(null);
  const contentId = useId();
  if (steps.length === 0) return null;

  const isRunning = steps.some((step) => step.status === "running");
  const isExpanded = expanded ?? isRunning;
  const heading = isRunning
    ? "Checking the marketplace"
    : `Shopping actions · ${steps.length}`;

  return (
    <div className="my-1 w-full max-w-full rounded-xl border border-zinc-200/80 bg-white/70 text-xs dark:border-zinc-700 dark:bg-zinc-900/60">
      <button
        type="button"
        aria-expanded={isExpanded}
        aria-controls={contentId}
        onClick={() => setExpanded(!isExpanded)}
        className="flex min-h-10 w-full items-center gap-2.5 px-3 text-left font-medium text-zinc-700 transition-colors hover:text-zinc-950 dark:text-zinc-200 dark:hover:text-white"
      >
        {isRunning ? (
          <span className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-zinc-300 border-t-lime-600 dark:border-zinc-600 dark:border-t-lime-300" aria-hidden="true" />
        ) : (
          <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="m5 10 3.25 3.25L15.5 6" />
          </svg>
        )}
        <span className="min-w-0 flex-1 truncate">{heading}</span>
        <svg viewBox="0 0 20 20" className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${isExpanded ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="m5 7.5 5 5 5-5" />
        </svg>
      </button>
      {isExpanded ? (
        <ol id={contentId} className="space-y-2 border-t border-zinc-100 px-3 py-2.5 dark:border-zinc-800">
          {steps.map((step) => (
            <li key={step.id} className="flex items-center gap-2.5 text-zinc-600 dark:text-zinc-300">
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center ${
                  step.status === "running"
                    ? "text-lime-700 dark:text-lime-300"
                    : step.status === "error"
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-emerald-600 dark:text-emerald-400"
                }`}
                aria-hidden="true"
              >
                {step.status === "running" ? (
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-r-transparent" />
                ) : step.status === "error" ? (
                  "!"
                ) : (
                  "✓"
                )}
              </span>
              <span className="leading-5">{step.title}</span>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}

"use client";

export function Reasoning({
  active,
  label = "Putting together a helpful answer…",
}: {
  active: boolean;
  label?: string;
}) {
  if (!active) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-2 px-1 py-0.5 text-xs text-zinc-500 dark:text-zinc-400"
    >
      <span
        aria-hidden="true"
        className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-700 dark:border-zinc-700 dark:border-t-lime-300"
      />
      {label}
    </div>
  );
}

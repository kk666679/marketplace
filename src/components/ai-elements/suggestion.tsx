"use client";
import type { HTMLAttributes } from "react";
function cx(...parts: Array<string | undefined | false>) { return parts.filter(Boolean).join(" "); }
export const Suggestions = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => <div className={cx("flex flex-wrap gap-2", className)} {...props} />;
export const Suggestion = ({ suggestion, onSelect, className }: { suggestion: string; onSelect?: (v: string) => void; className?: string }) => (
  <button type="button" onClick={() => onSelect?.(suggestion)} className={cx("rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800", className)}>
    {suggestion}
  </button>
);

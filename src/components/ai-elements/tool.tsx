"use client";

import type { HTMLAttributes, ReactNode } from "react";

function cx(...parts: Array<string | undefined | false>) {
  return parts.filter(Boolean).join(" ");
}

export type ToolProps = HTMLAttributes<HTMLDivElement>;
export const Tool = ({ className, ...props }: ToolProps) => (
  <div className={cx("my-2 rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/40", className)} {...props} />
);

type ToolState = "running" | "output-available" | "error" | "input-available" | "input-streaming" | "output-error" | "approval-requested" | "approval-responded" | "output-denied";
export type ToolHeaderProps = HTMLAttributes<HTMLDivElement> & { title?: string; type?: string; state?: ToolState; toolName?: string };
const labels: Record<string, string> = {
  running: "Running",
  "input-available": "Running",
  "input-streaming": "Pending",
  "output-available": "Completed",
  error: "Error",
  "output-error": "Error",
  "approval-requested": "Awaiting approval",
  "approval-responded": "Responded",
  "output-denied": "Denied",
};
export const ToolHeader = ({ className, title, type, state = "running", ...props }: ToolHeaderProps) => {
  const name = title ?? (type ? type.replace(/^tool-/, "") : "tool");
  return (
    <div className={cx("flex items-center justify-between gap-3 px-3 py-2 text-xs", className)} {...props}>
      <span className="font-medium text-zinc-700 dark:text-zinc-200">{name}</span>
      <span className="rounded-full bg-white px-2 py-0.5 text-[11px] text-zinc-500 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-700">{labels[state] ?? state}</span>
    </div>
  );
};

export const ToolContent = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => (
  <div className={cx("space-y-3 border-t border-zinc-200 p-3 dark:border-zinc-800", className)} {...props} />
);

export const ToolInput = ({ className, input, ...props }: HTMLAttributes<HTMLDivElement> & { input?: unknown }) => (
  <div className={cx("space-y-1", className)} {...props}>
    <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">Parameters</p>
    <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-white p-2 text-xs text-zinc-700 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800">{JSON.stringify(input ?? {}, null, 2)}</pre>
  </div>
);

export const ToolOutput = ({ className, output, errorText, ...props }: HTMLAttributes<HTMLDivElement> & { output?: ReactNode; errorText?: string }) => {
  if (output == null && !errorText) return null;
  return (
    <div className={cx("space-y-1", className)} {...props}>
      <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">{errorText ? "Error" : "Result"}</p>
      <div className={cx("overflow-x-auto rounded-lg p-2 text-xs ring-1", errorText ? "bg-red-50 text-red-700 ring-red-200 dark:bg-red-950/20 dark:text-red-300 dark:ring-red-900/40" : "bg-white text-zinc-700 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800")}> 
        {errorText ? <div>{errorText}</div> : output}
      </div>
    </div>
  );
};

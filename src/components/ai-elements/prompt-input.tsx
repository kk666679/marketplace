"use client";

import type { ComponentProps, FormEvent, HTMLAttributes, KeyboardEvent } from "react";

function cx(...parts: Array<string | undefined | false>) {
  return parts.filter(Boolean).join(" ");
}

export type PromptInputProps = Omit<HTMLAttributes<HTMLFormElement>, "onSubmit"> & {
  onSubmit?: (e: FormEvent<HTMLFormElement>) => void;
};
export const PromptInput = ({ className, onSubmit, ...props }: PromptInputProps) => (
  <form
    onSubmit={(e) => {
      e.preventDefault();
      onSubmit?.(e);
    }}
    className={cx("border-t border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900", className)}
    {...props}
  />
);

export type PromptInputTextareaProps = ComponentProps<"textarea"> & { value?: string };
export const PromptInputTextarea = ({ className, onKeyDown, ...props }: PromptInputTextareaProps) => (
  <textarea
    rows={2}
    onKeyDown={(e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        e.currentTarget.form?.requestSubmit();
      }
      onKeyDown?.(e);
    }}
    className={cx(
      "w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-zinc-300 focus:bg-white dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100",
      className
    )}
    {...props}
  />
);

export type PromptInputSubmitProps = ComponentProps<"button"> & { status?: "ready" | "streaming" | "error" | "submitted" };
export const PromptInputSubmit = ({ className, status = "ready", disabled, ...props }: PromptInputSubmitProps) => {
  const busy = status === "streaming" || status === "submitted";
  return (
    <button
      type="submit"
      disabled={disabled || busy}
      className={cx(
        "inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-zinc-950 px-4 text-sm font-semibold text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-lime-300 dark:text-zinc-950 dark:hover:bg-lime-200",
        className
      )}
      {...props}
    >
      {busy ? "Sending…" : "Send"}
    </button>
  );
};

"use client";

import type { ComponentProps, HTMLAttributes, ReactNode } from "react";
import { forwardRef } from "react";

function cx(...parts: Array<string | undefined | false>) {
  return parts.filter(Boolean).join(" ");
}

export type ConversationProps = HTMLAttributes<HTMLDivElement>;
export const Conversation = forwardRef<HTMLDivElement, ConversationProps>(function Conversation(
  { className, ...props },
  ref
) {
  return (
    <div
      ref={ref}
      className={cx("relative min-h-0 flex-1 overflow-y-auto", className)}
      role="log"
      aria-label="Conversation messages"
      aria-live="polite"
      aria-relevant="additions text"
      tabIndex={0}
      {...props}
    />
  );
});

export type ConversationContentProps = HTMLAttributes<HTMLDivElement>;
export const ConversationContent = ({ className, ...props }: ConversationContentProps) => (
  <div className={cx("flex min-h-full flex-col gap-4 p-4 sm:p-5", className)} {...props} />
);

export type ConversationEmptyStateProps = HTMLAttributes<HTMLDivElement> & {
  title?: string;
  description?: string;
  icon?: ReactNode;
};
export const ConversationEmptyState = ({
  className,
  title = "No messages yet",
  description = "Start a conversation to see messages here",
  icon,
  children,
  ...props
}: ConversationEmptyStateProps) => (
  <div className={cx("flex size-full flex-col items-center justify-center gap-3 p-8 text-center", className)} {...props}>
    {children ?? (
      <>
        {icon && <div className="text-zinc-500">{icon}</div>}
        <div className="space-y-1">
          <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{title}</h3>
          {description && <p className="text-sm text-zinc-500">{description}</p>}
        </div>
      </>
    )}
  </div>
);

export type ConversationScrollButtonProps = ComponentProps<"button"> & { visible?: boolean };
export const ConversationScrollButton = ({ className, visible = false, ...props }: ConversationScrollButtonProps) => (
  <button
    type="button"
    aria-label="Scroll to latest message"
    className={cx(
      "absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 shadow-sm transition-opacity hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800",
      visible ? "opacity-100" : "pointer-events-none opacity-0",
      className
    )}
    {...props}
  >
    Jump to latest
  </button>
);

export type ConversationDownloadProps = ComponentProps<"button">;
export const ConversationDownload = ({ className, ...props }: ConversationDownloadProps) => (
  <button
    type="button"
    className={cx(
      "rounded-md px-2 py-1 text-[11px] text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 disabled:opacity-40 dark:hover:bg-zinc-800 dark:hover:text-zinc-200",
      className
    )}
    {...props}
  >
    Download
  </button>
);

export function messagesToMarkdown(messages: Array<{ role: string; content: string }>) {
  if (!messages?.length) return "# Conversation\n";
  return messages
    .map((m) => `## ${m.role === "user" ? "User" : "Assistant"}\n\n${m.content ?? ""}`)
    .join("\n\n");
}

"use client";

import type { HTMLAttributes, ReactNode } from "react";

function cx(...parts: Array<string | undefined | false>) {
  return parts.filter(Boolean).join(" ");
}

export type MessageProps = HTMLAttributes<HTMLDivElement> & { from: "user" | "assistant" | "system" };
export const Message = ({ className, from, ...props }: MessageProps) => (
  <div
    data-role={from}
    className={cx(
      "group flex w-full max-w-[96%] flex-col gap-2",
      from === "user" ? "is-user ml-auto items-end" : "is-assistant items-start",
      className
    )}
    {...props}
  />
);

export type MessageContentProps = HTMLAttributes<HTMLDivElement>;
export const MessageContent = ({ children, className, ...props }: MessageContentProps) => (
  <div
    className={cx(
      "flex w-fit min-w-0 max-w-full flex-col gap-2 overflow-hidden rounded-2xl px-4 py-3 text-sm",
      "group-[.is-user]:bg-zinc-900 group-[.is-user]:text-white dark:group-[.is-user]:bg-zinc-100 dark:group-[.is-user]:text-zinc-900",
      "group-[.is-assistant]:bg-zinc-100 group-[.is-assistant]:text-zinc-900 dark:group-[.is-assistant]:bg-zinc-800 dark:group-[.is-assistant]:text-zinc-100",
      className
    )}
    {...props}
  >
    {children}
  </div>
);

export const MessageActions = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => <div className={cx("flex items-center gap-1", className)} {...props} />;
export const MessageAction = ({ children, ...props }: HTMLAttributes<HTMLButtonElement>) => <button type="button" {...props}>{children}</button>;
export const MessageBranch = ({ className, ...props }: HTMLAttributes<HTMLDivElement>) => <div className={cx("grid gap-2", className)} {...props} />;
export const MessageBranchContent = ({ children }: { children: ReactNode }) => <>{children}</>;
export const MessageBranchSelector = ({ children }: { children?: ReactNode }) => <>{children}</>;
export const MessageBranchPrevious = ({ children, ...props }: HTMLAttributes<HTMLButtonElement>) => <button type="button" {...props}>{children}</button>;
export const MessageBranchNext = ({ children, ...props }: HTMLAttributes<HTMLButtonElement>) => <button type="button" {...props}>{children}</button>;
export const MessageBranchPage = () => null;

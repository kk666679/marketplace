"use client";

import type { ButtonHTMLAttributes } from "react";

type AssistantLaunchButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  prompt?: string;
};

export function AssistantLaunchButton({
  children,
  className,
  onClick,
  prompt,
  ...props
}: AssistantLaunchButtonProps) {
  return (
    <button
      type="button"
      className={className}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) {
          window.dispatchEvent(
            new CustomEvent("marketplace:assistant-open", { detail: { prompt } }),
          );
        }
      }}
      {...props}
    >
      {children}
    </button>
  );
}

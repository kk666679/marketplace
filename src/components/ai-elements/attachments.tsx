"use client";

import Image from "next/image";

export type ImageAttachment = {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
};

export function Attachments({
  items,
  onRemove,
  variant = "composer",
}: {
  items: ImageAttachment[];
  onRemove?: (id: string) => void;
  variant?: "composer" | "message";
}) {
  if (items.length === 0) return null;

  return (
    <ul
      aria-label="Attached images"
      className="flex flex-wrap gap-2"
    >
      {items.map((item) => (
        <li
          key={item.id}
          className={`group relative flex min-w-0 items-center gap-2 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900 ${
            variant === "composer" ? "max-w-52 p-1.5 pr-8" : "p-1.5"
          }`}
        >
          <Image
            src={item.dataUrl}
            alt={variant === "message" ? item.name : ""}
            width={variant === "message" ? 192 : 36}
            height={variant === "message" ? 128 : 36}
            unoptimized
            className={`shrink-0 rounded-lg object-cover ${
              variant === "message" ? "h-24 w-36" : "h-9 w-9"
            }`}
          />
          {variant === "composer" ? (
            <span className="min-w-0">
              <span className="block truncate text-xs font-medium text-zinc-800 dark:text-zinc-100">
                {item.name}
              </span>
              <span className="block text-[10px] text-zinc-500">
                {formatFileSize(item.size)}
              </span>
            </span>
          ) : null}
          {onRemove ? (
            <button
              type="button"
              onClick={() => onRemove(item.id)}
              aria-label={`Remove ${item.name}`}
              className="absolute right-1 top-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-zinc-950/75 text-white opacity-100 transition hover:bg-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-400 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
            >
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path strokeLinecap="round" d="m5 5 10 10M15 5 5 15" />
              </svg>
            </button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function formatFileSize(size: number) {
  return size < 1_000_000
    ? `${Math.max(1, Math.round(size / 1_000))} KB`
    : `${(size / 1_000_000).toFixed(1)} MB`;
}

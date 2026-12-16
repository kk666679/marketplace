"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type CartResponse = { count: number };

export function CartIndicator() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    const refreshCount = () => {
      void fetch("/api/cart/count", { cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) return null;
          const cart = (await response.json()) as CartResponse;
          return Number.isFinite(cart.count) ? cart.count : null;
        })
        .then((nextCount) => {
          if (active) setCount(nextCount);
        })
        .catch(() => {
          if (active) setCount(null);
        });
    };

    refreshCount();
    window.addEventListener("focus", refreshCount);
    window.addEventListener("marketplace:cart-updated", refreshCount);
    return () => {
      active = false;
      window.removeEventListener("focus", refreshCount);
      window.removeEventListener("marketplace:cart-updated", refreshCount);
    };
  }, []);

  return (
    <Link
      href="/cart"
      aria-label={count === null ? "Cart" : `Cart, ${count} item${count === 1 ? "" : "s"}`}
      className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h2l2.1 10.1a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 1.9-1.4L21 8H6" />
        <circle cx="10" cy="19" r="1" />
        <circle cx="18" cy="19" r="1" />
      </svg>
      {count !== null && count > 0 ? (
        <span className="absolute right-0 top-0 inline-flex min-w-4 translate-x-0.5 -translate-y-0.5 items-center justify-center rounded-full bg-lime-300 px-1 text-[10px] font-bold leading-4 text-zinc-950">
          {count > 99 ? "99+" : count}
        </span>
      ) : null}
    </Link>
  );
}

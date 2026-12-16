"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price ↑" },
  { value: "price_desc", label: "Price ↓" },
  { value: "name", label: "A–Z" },
];

export function ProductFilters({ params }: { params: Record<string, unknown> }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const setParam = useCallback(
    (key: string, value: string | null) => {
      const next = new URLSearchParams(searchParams.toString());
      if (value) next.set(key, value);
      else next.delete(key);
      if (key !== "page") next.delete("page");
      startTransition(() => {
        router.replace(`${pathname}?${next.toString()}`, { scroll: false });
        router.refresh();
      });
    },
    [router, pathname, searchParams]
  );

  const currentSort = (params.sort as string) ?? "newest";

  return (
    <aside className="w-full shrink-0 rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-sm dark:border-white/[0.07] dark:bg-zinc-900 lg:w-60 lg:self-start">
      <div className="space-y-5">
        {/* Sort */}
        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Sort</h3>
            {isPending && (
              <svg className="h-3.5 w-3.5 animate-spin text-zinc-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4" strokeLinecap="round" />
              </svg>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SORTS.map((s) => (
              <button
                key={s.value}
                onClick={() => setParam("sort", s.value)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                  currentSort === s.value
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "border border-zinc-200 text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Price */}
        <div>
          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Price (USD)</h3>
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400">$</span>
              <input
                type="number"
                inputMode="decimal"
                placeholder="Min"
                defaultValue={params.minPrice ? String(Number(params.minPrice) / 100) : ""}
                onBlur={(e) => setParam("min_price", e.target.value ? String(Number(e.target.value) * 100) : null)}
                className="w-full rounded-xl border border-zinc-200 bg-white py-2 pl-6 pr-2 text-sm outline-none focus:border-zinc-300 focus:shadow-sm dark:border-zinc-700 dark:bg-zinc-950"
                aria-label="Minimum price"
              />
            </div>
            <span className="shrink-0 text-xs text-zinc-400">–</span>
            <div className="relative min-w-0 flex-1">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400">$</span>
              <input
                type="number"
                inputMode="decimal"
                placeholder="Max"
                defaultValue={params.maxPrice ? String(Number(params.maxPrice) / 100) : ""}
                onBlur={(e) => setParam("max_price", e.target.value ? String(Number(e.target.value) * 100) : null)}
                className="w-full rounded-xl border border-zinc-200 bg-white py-2 pl-6 pr-2 text-sm outline-none focus:border-zinc-300 focus:shadow-sm dark:border-zinc-700 dark:bg-zinc-950"
                aria-label="Maximum price"
              />
            </div>
          </div>
        </div>

        <button
          onClick={() =>
            startTransition(() => {
              router.replace(pathname, { scroll: false });
              router.refresh();
            })
          }
          className="text-xs font-medium text-zinc-500 underline underline-offset-2 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          Clear filters
        </button>
      </div>
    </aside>
  );
}

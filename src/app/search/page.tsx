import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductListing, ListingSkeleton } from "@/components/product-listing";

export const metadata: Metadata = {
  title: "Search | AI Marketplace",
  description: "Search products across the AI Marketplace catalog.",
};

type SearchParams = Promise<Record<string, string | undefined>>;

async function SearchContent({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const q = sp.q ?? "";
  return (
    <>
      <form action="/search" className="mb-6 sm:mb-8">
        <div className="flex max-w-xl items-stretch gap-2 rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-sm transition-shadow focus-within:border-zinc-300 focus-within:shadow-md dark:border-zinc-700 dark:bg-zinc-900 sm:items-center sm:px-4 sm:py-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-2 px-2">
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-zinc-400" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" />
              <path strokeLinecap="round" d="m16.25 16.25 4 4" />
            </svg>
            <input
              name="q"
              defaultValue={q}
              placeholder="Search products…"
              autoFocus={!q}
              className="min-w-0 flex-1 bg-transparent py-2 text-sm text-zinc-900 placeholder-zinc-400 outline-none dark:text-zinc-100 dark:placeholder-zinc-500 sm:py-0"
            />
          </div>
          <button
            type="submit"
            className="shrink-0 rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            Search
          </button>
        </div>
      </form>
      <ProductListing
        title={q ? `Results for "${q}"` : "All products"}
        params={{
          q,
          sort: sp.sort,
          page: Number(sp.page) || 1,
          minPrice: sp.min_price ? Number(sp.min_price) : undefined,
          maxPrice: sp.max_price ? Number(sp.max_price) : undefined,
        }}
      />
    </>
  );
}

export default function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <Suspense fallback={<ListingSkeleton />}>
        <SearchContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

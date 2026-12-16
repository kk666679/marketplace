import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductListing, ListingSkeleton } from "@/components/product-listing";

export const metadata: Metadata = {
  title: "Shop All | AI Marketplace",
  description: "Browse all products in the AI Marketplace catalog.",
};

type SearchParams = Promise<Record<string, string | undefined>>;

async function ProductsContent({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  return (
    <ProductListing
      title="Shop All"
      params={{
        q: sp.q,
        sort: sp.sort,
        page: Number(sp.page) || 1,
        minPrice: sp.min_price ? Number(sp.min_price) : undefined,
        maxPrice: sp.max_price ? Number(sp.max_price) : undefined,
      }}
    />
  );
}

export default function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <Suspense fallback={<ListingSkeleton />}>
        <ProductsContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

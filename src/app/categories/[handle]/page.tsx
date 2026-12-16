import { Suspense } from "react";
import type { Metadata } from "next";
import { ProductListing, ListingSkeleton } from "@/components/product-listing";

type Params = Promise<{ handle: string }>;
type SearchParams = Promise<Record<string, string | undefined>>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { handle } = await params;
  const title = handle.charAt(0).toUpperCase() + handle.slice(1);
  return {
    title: `${title} | AI Marketplace`,
    description: `Browse ${title.toLowerCase()} products on AI Marketplace.`,
  };
}

async function CategoryContent({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { handle } = await params;
  const sp = await searchParams;
  const title = handle.charAt(0).toUpperCase() + handle.slice(1);
  return (
    <ProductListing
      title={title}
      params={{
        category: handle,
        sort: sp.sort,
        page: Number(sp.page) || 1,
        minPrice: sp.min_price ? Number(sp.min_price) : undefined,
        maxPrice: sp.max_price ? Number(sp.max_price) : undefined,
      }}
    />
  );
}

export default function CategoryPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <Suspense fallback={<ListingSkeleton />}>
        <CategoryContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

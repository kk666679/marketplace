"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ProductCard } from "./product-card";
import type { Product } from "@/lib/products";

export function BestsellersRail() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/products?sort=newest&page=1&limit=30")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d?.products) return;
        const categories = new Set<string>();
        const diverseProducts = d.products.filter((product: Product) => {
          const category = product.category ?? product.id;
          if (categories.has(category)) return false;
          categories.add(category);
          return true;
        });
        setProducts(diverseProducts.slice(0, 4));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="bg-white px-4 py-14 dark:bg-zinc-900 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-[1400px]">
        <div className="mb-7 flex items-end justify-between gap-4 sm:mb-9">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500 dark:text-zinc-400">
              Recently added to the catalog
            </p>
            <h2 className="mt-2 text-2xl font-medium tracking-tight text-zinc-950 dark:text-white sm:text-3xl">
              New &amp; noteworthy
            </h2>
          </div>
          <Link
            href="/products"
            className="shrink-0 text-sm font-medium text-zinc-700 underline decoration-zinc-300 underline-offset-4 hover:text-zinc-950 dark:text-zinc-300 dark:decoration-zinc-600 dark:hover:text-white"
          >
            Browse all <span aria-hidden="true">↗</span>
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900">
                <div className="skeleton aspect-square" />
                <div className="space-y-2 p-4">
                  <div className="skeleton h-4 w-2/3 rounded-lg" />
                  <div className="skeleton h-4 w-1/3 rounded-lg" />
                  <div className="skeleton h-9 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : null}
        {!loading && products.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 px-6 py-10 text-center dark:border-zinc-700">
            <p className="text-sm text-zinc-600 dark:text-zinc-300">New products are on their way.</p>
            <Link href="/products" className="mt-3 inline-flex text-sm font-semibold text-zinc-900 underline underline-offset-4 dark:text-white">
              Explore the catalog
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}

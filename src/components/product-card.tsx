import Link from "next/link";
import Image from "next/image";
import { AddToCartButton } from "./add-to-cart-button";
import type { Product } from "@/lib/products";

export function ProductCard({ product }: { product: Product }) {
  const price = (product.price_cents / 100).toFixed(2);
  const inStock = product.stock > 0;

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-[0_2px_12px_-8px_rgba(0,0,0,.18)] transition-all duration-300 hover:-translate-y-1 hover:border-zinc-300 hover:shadow-[0_18px_38px_-24px_rgba(0,0,0,.32)] dark:border-white/[0.07] dark:bg-zinc-900 dark:hover:border-white/15 dark:hover:shadow-black/30">
      <Link href={`/products/${product.id}`} className="block">
        <div className="relative aspect-[1/1.04] overflow-hidden bg-[#f2f1ed] dark:bg-zinc-800">
          {product.image_url ? (
            <Image
              src={product.image_url}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover transition-transform duration-700 group-hover:scale-[1.05]"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <svg viewBox="0 0 24 24" className="h-10 w-10 text-zinc-300 dark:text-zinc-600" fill="none" stroke="currentColor" strokeWidth="1.2">
                <rect x="3" y="3" width="18" height="18" rx="3" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 15-5-5L5 21" />
              </svg>
            </div>
          )}

          {/* Badges */}
          <div className="absolute left-2.5 top-2.5 flex flex-col gap-1.5">
            {!inStock && (
              <span className="rounded-full bg-zinc-900/75 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                Sold out
              </span>
            )}
          </div>

          {/* Category pill */}
          {product.category && (
            <span className="absolute bottom-2.5 left-2.5 rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-600 backdrop-blur-sm dark:bg-zinc-900/80 dark:text-zinc-400">
              {product.category}
            </span>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-2.5 p-3.5 sm:p-4">
        <Link href={`/products/${product.id}`} className="block">
        <h3 className="line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-zinc-900 dark:text-zinc-100">
            {product.name}
          </h3>
        </Link>

      <p className="line-clamp-2 min-h-8 text-xs leading-4 text-zinc-500 dark:text-zinc-400">
        {product.description}
      </p>

        <div className="mt-auto flex items-end justify-between gap-2">
          <div>
          <p className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-white">
              ${price}
            </p>
          <p className={`text-[11px] font-medium ${inStock ? "text-emerald-700 dark:text-emerald-400" : "text-zinc-400"}`}>
            {inStock ? (product.stock <= 5 ? `Only ${product.stock} left` : "In stock") : "Unavailable"}
            </p>
          </div>
        </div>

        <AddToCartButton productId={product.id} disabled={!inStock} />
      </div>
    </article>
  );
}

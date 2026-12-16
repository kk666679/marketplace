import Link from "next/link";
import { Suspense } from "react";
import Image from "next/image";
import type { Metadata } from "next";
import { fetchProduct, fetchProductReviews } from "@/lib/products";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { AssistantLaunchButton } from "@/components/assistant-launch-button";
import { addToWishlist, submitReview } from "@/app/actions/account";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const p = await fetchProduct(id);
  if (!p) return { title: "Product not found" };
  const title = `${p.name} | AI Marketplace`;
  const description = p.description || `Buy ${p.name} on AI Marketplace.`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: p.image_url ? [{ url: p.image_url }] : [],
      type: "website",
    },
  };
}

async function ProductContent({ params }: Props) {
  const { id } = await params;
  const [p, reviewData] = await Promise.all([fetchProduct(id), fetchProductReviews(id)]);
  if (!p) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
        <p className="rounded-2xl border border-zinc-200 bg-white p-6 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
          Product not found.
        </p>
      </main>
    );
  }
  const product = p;

  const now = new Date();
  const priceValidUntil = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  const stockCheckedAt = now.toISOString();
  const images = (product.images && product.images.length > 0 ? product.images.map((i) => i.url) : [product.image_url]).filter(Boolean) as string[];
  const variants = product.variants ?? [];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: images.length ? images : product.image_url,
    sku: product.id,
    category: product.category,
    offers: {
      "@type": "Offer",
      price: (product.price_cents / 100).toFixed(2),
      priceCurrency: "USD",
      priceValidUntil,
      availability: `https://schema.org/${product.stock > 0 ? "InStock" : "OutOfStock"}`,
      url: `/products/${product.id}`,
      itemCondition: "https://schema.org/NewCondition",
      validFrom: stockCheckedAt,
      inventoryLevel: { "@type": "QuantitativeValue", value: product.stock },
    },
    ...(reviewData.count > 0
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: reviewData.average_rating, reviewCount: reviewData.count } }
      : {}),
  };

  async function saveAction() {
    "use server";
    await addToWishlist(product.id);
  }
  async function reviewAction(formData: FormData) {
    "use server";
    await submitReview(product.id, formData);
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-500">
        <Link href="/products" className="hover:underline">Shop</Link>
        {product.category ? (
          <>
            <span>/</span>
            <Link href={`/categories/${encodeURIComponent(product.category)}`} className="hover:underline">{product.category}</Link>
          </>
        ) : null}
        <span>/</span>
        <span className="min-w-0 break-words text-zinc-700 dark:text-zinc-300">{product.name}</span>
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <div className="space-y-3">
          <div className="relative aspect-square overflow-hidden rounded-2xl bg-zinc-100 dark:bg-zinc-800">
            {images[0] ? (
              <Image src={images[0]} alt={product.name} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" priority />
            ) : (
              <div className="flex h-full items-center justify-center text-zinc-400">No image</div>
            )}
          </div>
          {images.length > 1 ? (
            <div className="grid grid-cols-4 gap-2">
              {images.slice(0, 4).map((url, i) => (
                <div key={`${url}-${i}`} className="relative aspect-square overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800">
                  <Image src={url} alt={`${product.name} ${i + 1}`} fill sizes="96px" className="object-cover" />
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div>
          <p className="text-sm uppercase tracking-wide text-zinc-500">{product.category || "Product"}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">{product.name}</h1>
          <div className="mt-2 flex items-center gap-2 text-sm text-zinc-500">
            <span>{reviewData.count > 0 ? `${reviewData.average_rating.toFixed(1)} / 5` : "No reviews yet"}</span>
            {reviewData.count > 0 ? <span>· {reviewData.count} review{reviewData.count === 1 ? "" : "s"}</span> : null}
          </div>
          <p className="mt-4 leading-relaxed text-zinc-600 dark:text-zinc-300">{product.description || "No description available."}</p>
          <p className="mt-6 text-3xl font-semibold text-zinc-900 dark:text-zinc-100">${(product.price_cents / 100).toFixed(2)}</p>
          <p className={`mt-2 text-sm ${product.stock > 0 ? "text-emerald-600" : "text-red-600"}`}>
            {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
          </p>

          {variants.length > 0 ? (
            <div className="mt-4">
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Variants</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {variants.map((v) => (
                  <span key={v.id} className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                    {v.name}{v.sku ? ` · ${v.sku}` : ""} · ${(v.price_cents / 100).toFixed(2)}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-6 flex max-w-md flex-wrap gap-3">
            <div className="min-w-[180px] flex-1">
              <AddToCartButton productId={product.id} disabled={product.stock === 0} />
            </div>
            <form action={saveAction}>
              <button type="submit" className="inline-flex items-center justify-center rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-900 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800">
                Save
              </button>
            </form>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <AssistantLaunchButton
              prompt={`Tell me more about ${product.name}. Is it a good fit and what are alternatives?`}
              className="inline-flex items-center justify-center rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-900 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800"
            >
              Ask the assistant
            </AssistantLaunchButton>
            <Link
              href={`/search?q=${encodeURIComponent(product.category || product.name)}`}
              className="inline-flex items-center justify-center rounded-xl border border-transparent px-4 py-2.5 text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              View similar
            </Link>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              { label: "Delivery", value: "Fast dispatch" },
              { label: "Returns", value: "30-day returns" },
              { label: "Support", value: "AI + human help" },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900/60">
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{item.label}</p>
                <p className="mt-1 text-sm font-medium text-zinc-900 dark:text-zinc-100">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <section className="mt-12 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Reviews</h2>
          <p className="mt-1 text-sm text-zinc-500">Verified customer feedback (server-stored).</p>
          <div className="mt-4 space-y-4">
            {reviewData.reviews.length === 0 ? (
              <p className="text-sm text-zinc-500">No reviews yet.</p>
            ) : (
              reviewData.reviews.map((r) => (
                <div key={r.id} className="border-b border-zinc-100 pb-4 last:border-0 last:pb-0 dark:border-zinc-800">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{r.author}</p>
                    <p className="text-sm text-zinc-500">{r.rating}/5</p>
                  </div>
                  {r.body ? <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{r.body}</p> : null}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Write a review</h2>
          <p className="mt-1 text-sm text-zinc-500">Log in to submit. Your latest review updates your previous one.</p>
          <form action={reviewAction} className="mt-4 space-y-3">
            <label className="block text-sm">
              <span className="text-zinc-700 dark:text-zinc-300">Rating</span>
              <select name="rating" defaultValue="5" className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950">
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} / 5</option>)}
              </select>
            </label>
            <label className="block text-sm">
              <span className="text-zinc-700 dark:text-zinc-300">Review</span>
              <textarea name="body" rows={4} maxLength={2000} placeholder="What did you think?" className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950" />
            </label>
            <button type="submit" className="rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900">Submit review</button>
          </form>
        </div>
      </section>
    </main>
  );
}

function ProductSkeleton() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <div className="mb-4 h-4 w-48 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
      <div className="grid gap-8 md:grid-cols-2">
        <div className="aspect-square animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />
        <div className="space-y-3">
          <div className="h-4 w-24 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
          <div className="h-9 w-2/3 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
          <div className="h-20 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
          <div className="h-10 w-32 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
        </div>
      </div>
    </main>
  );
}

export default function ProductPage({ params }: Props) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

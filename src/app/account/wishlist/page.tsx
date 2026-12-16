import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { removeFromWishlist } from "@/app/actions/account";
import { Panel, EmptyState, PageHeader } from "@/components/dashboard/panel";
import { StatCard, StatsGrid } from "@/components/dashboard/stat-card";

type WishlistItem = { id: number; product_id: string; name: string; price_cents: number; image_url: string; stock: number; category: string };

async function getWishlist() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return null;
  const res = await fetch(`${process.env.API_URL ?? "http://localhost:8000"}/me/wishlist`, {
    headers: { Cookie: `access_token=${token}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  return ((await res.json()).items ?? []) as WishlistItem[];
}

async function WishlistContent() {
  const items = await getWishlist();
  if (!items) return <p className="text-sm text-zinc-500">Sign in to view your wishlist.</p>;

  const inStock = items.filter((i) => i.stock > 0).length;
  const totalValue = items.reduce((s, i) => s + i.price_cents, 0);

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader eyebrow="Account" title="Wishlist" description={`${items.length} saved item${items.length !== 1 ? "s" : ""}`} />

      {items.length > 0 && (
        <StatsGrid cols={3}>
          <StatCard label="Saved Items" value={items.length} variant="violet" />
          <StatCard label="In Stock" value={inStock} variant="green" />
          <StatCard label="Total Value" value={`$${(totalValue / 100).toFixed(2)}`} variant="accent" />
        </StatsGrid>
      )}

      <Panel title="Saved Products" noPad>
        {items.length === 0 ? (
          <div className="p-5">
            <EmptyState message="No saved items yet." icon="❤️" />
            <div className="mt-3 text-center">
              <Link href="/products" className="dash-btn-primary inline-flex">Browse products</Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-px bg-zinc-100 dark:bg-zinc-800 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <div key={item.id} className="flex gap-3 bg-white p-4 dark:bg-zinc-900">
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800">
                  {item.image_url && (
                    <Image src={item.image_url} alt={item.name} fill sizes="80px" className="object-cover" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/products/${item.product_id}`}
                    className="block truncate text-sm font-semibold text-zinc-900 hover:underline dark:text-zinc-100"
                  >
                    {item.name}
                  </Link>
                  <p className="mt-0.5 text-xs text-zinc-400">{item.category}</p>
                  <p className="mt-1 text-sm font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                    ${(item.price_cents / 100).toFixed(2)}
                  </p>
                  <div className="mt-2 flex items-center gap-3">
                    <span className={`text-xs font-medium ${item.stock > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"}`}>
                      {item.stock > 0 ? `${item.stock} in stock` : "Out of stock"}
                    </span>
                    <form action={async () => { "use server"; await removeFromWishlist(item.product_id); }}>
                      <button type="submit" className="text-xs font-medium text-red-500 hover:text-red-700">Remove</button>
                    </form>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

export default function AccountWishlistPage() {
  return (
    <Suspense fallback={<div className="skeleton h-64 w-full" />}>
      <WishlistContent />
    </Suspense>
  );
}

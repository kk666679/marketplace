import { Suspense } from "react";
import { cookies } from "next/headers";
import { createProductAction } from "@/app/actions/marketplace";
import { Panel, StatusBadge, EmptyState } from "@/components/dashboard/panel";
import { StatCard, StatsGrid } from "@/components/dashboard/stat-card";

type Product = { id: string; name: string; price_cents: number; stock: number; category: string; active?: boolean };
const API = process.env.API_URL ?? "http://localhost:8000";

async function getProducts() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return null;
  try {
    const res = await fetch(`${API}/seller/dashboard`, { headers: { Cookie: `access_token=${token}` }, cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    return (data.products ?? []) as Product[];
  } catch { return null; }
}

async function ProductsContent() {
  const products = await getProducts();
  if (!products) return <p className="text-sm text-zinc-500">Sign in to manage products.</p>;

  const inStock = products.filter((p) => p.stock > 0).length;
  const outOfStock = products.filter((p) => p.stock === 0).length;
  const value = products.reduce((s, p) => s + p.price_cents * Math.max(0, p.stock), 0);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">Catalog</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Products</h2>
        <p className="mt-1 text-sm text-zinc-500">Create and manage your product listings.</p>
      </div>

      <StatsGrid>
        <StatCard label="Total Products" value={products.length} accent />
        <StatCard label="In Stock" value={inStock} />
        <StatCard label="Out of Stock" value={outOfStock} />
        <StatCard label="Inventory Value" value={`$${(value / 100).toFixed(2)}`} sub="Price x stock" />
      </StatsGrid>

      <Panel title="Add New Product" description="Publish a new listing to the marketplace">
        <form action={async (fd) => { "use server"; await createProductAction(fd); }} className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm sm:col-span-2">
            <span className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">Product name</span>
            <input name="name" placeholder="e.g. Wireless Keyboard" required className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950" />
          </label>
          <label className="block text-sm sm:col-span-2">
            <span className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">Description</span>
            <textarea name="description" placeholder="Describe the product..." rows={3} className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">Price (USD)</span>
            <input name="price" type="number" step="0.01" min="0" placeholder="0.00" required className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">Stock quantity</span>
            <input name="stock" type="number" min="0" placeholder="0" required className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">Category</span>
            <input name="category" placeholder="audio, peripherals, office..." className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">Image URL</span>
            <input name="image_url" placeholder="https://..." className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950" />
          </label>
          <div className="sm:col-span-2">
            <button type="submit" className="rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
              Create product
            </button>
          </div>
        </form>
      </Panel>

      <Panel title="Your Products" description="All listings in your store">
        {products.length === 0 ? (
          <EmptyState message="No products yet. Create your first product above." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-100 text-zinc-500 dark:border-zinc-800">
                  <th className="pb-2 pr-4 font-semibold">Product</th>
                  <th className="pb-2 pr-4 font-semibold">Category</th>
                  <th className="pb-2 pr-4 font-semibold">Price</th>
                  <th className="pb-2 pr-4 font-semibold">Stock</th>
                  <th className="pb-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b border-zinc-100 last:border-0 dark:border-zinc-800">
                    <td className="py-3 pr-4">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">{p.name}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-zinc-400">{p.id}</p>
                    </td>
                    <td className="py-3 pr-4 capitalize text-zinc-500">{p.category}</td>
                    <td className="py-3 pr-4 font-semibold text-zinc-900 dark:text-zinc-100">${(p.price_cents / 100).toFixed(2)}</td>
                    <td className={`py-3 pr-4 ${p.stock <= 0 ? "text-red-600" : p.stock < 5 ? "text-amber-600" : "text-zinc-500"}`}>{p.stock}</td>
                    <td className="py-3"><StatusBadge status={p.stock > 0 ? "active" : "out_of_stock"} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

export default function SellerProductsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />}>
      <ProductsContent />
    </Suspense>
  );
}

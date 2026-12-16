import { Suspense } from "react";
import { cookies } from "next/headers";
import { Panel, StatusBadge, EmptyState } from "@/components/dashboard/panel";
import { StatCard, StatsGrid } from "@/components/dashboard/stat-card";

type Product = { id: string; name: string; price_cents: number; stock: number; category: string; seller_id?: string; active?: boolean };
const API = process.env.API_URL ?? "http://localhost:8000";

async function getProducts() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return null;
  try {
    const res = await fetch(`${API}/admin/dashboard`, {
      headers: { Cookie: `access_token=${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    return (data.products ?? []) as Product[];
  } catch { return null; }
}

async function ProductsContent() {
  const products = await getProducts();
  if (!products) return <p className="text-sm text-zinc-500">Sign in as admin to view products.</p>;

  const active = products.filter((p) => p.active !== false).length;
  const outOfStock = products.filter((p) => p.stock <= 0).length;
  const value = products.reduce((s, p) => s + p.price_cents * Math.max(0, p.stock), 0);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">Catalog</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Products</h2>
        <p className="mt-1 text-sm text-zinc-500">Marketplace catalog across all sellers.</p>
      </div>

      <StatsGrid>
        <StatCard label="Products" value={products.length} accent />
        <StatCard label="Active" value={active} />
        <StatCard label="Out of Stock" value={outOfStock} />
        <StatCard label="Inventory Value" value={`$${(value / 100).toFixed(2)}`} sub="Price x stock" />
      </StatsGrid>

      <Panel title="Product Catalog" description="All products listed by sellers">
        {products.length === 0 ? (
          <EmptyState message="No products yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-100 text-zinc-500 dark:border-zinc-800">
                  <th className="pb-2 pr-4 font-semibold">Product</th>
                  <th className="pb-2 pr-4 font-semibold">Category</th>
                  <th className="pb-2 pr-4 font-semibold">Seller</th>
                  <th className="pb-2 pr-4 font-semibold">Stock</th>
                  <th className="pb-2 pr-4 font-semibold">Price</th>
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
                    <td className="py-3 pr-4 font-mono text-zinc-400">{p.seller_id?.slice(0, 12) ?? "—"}</td>
                    <td className={`py-3 pr-4 font-medium ${p.stock <= 0 ? "text-red-600" : p.stock < 5 ? "text-amber-600" : "text-zinc-600 dark:text-zinc-400"}`}>{p.stock}</td>
                    <td className="py-3 pr-4 font-semibold text-zinc-900 dark:text-zinc-100">${(p.price_cents / 100).toFixed(2)}</td>
                    <td className="py-3"><StatusBadge status={p.active === false ? "cancelled" : p.stock > 0 ? "active" : "pending"} /></td>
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

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />}>
      <ProductsContent />
    </Suspense>
  );
}

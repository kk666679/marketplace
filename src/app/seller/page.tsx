import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { createProductAction, startConnectOnboardingAction, updateSuborderStatusAction } from "@/app/actions/marketplace";
import { StatCard, StatsGrid } from "@/components/dashboard/stat-card";
import { Panel, StatusBadge, EmptyState, PageHeader } from "@/components/dashboard/panel";

type Dashboard = {
  seller: { id: string; email: string; display_name: string; onboarding_status: string };
  stats: { product_count: number; order_count: number; revenue_cents: number; pending_payout_cents?: number; pending_orders: number };
  products: { id: string; name: string; price_cents: number; stock: number; category: string }[];
  orders: { id: string; parent_order_id?: string | null; status: string; payment_status?: string; total_cents: number; seller_earnings_cents?: number; user_id: string }[];
};

const API = process.env.API_URL ?? "http://localhost:8000";

async function getDashboard(): Promise<{ data: Dashboard | null; status: number }> {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return { data: null, status: 401 };
  try {
    const res = await fetch(`${API}/seller/dashboard`, {
      headers: { Cookie: `access_token=${token}` },
      cache: "no-store",
    });
    if (!res.ok) return { data: null, status: res.status };
    return { data: await res.json(), status: 200 };
  } catch {
    return { data: null, status: 503 };
  }
}

function fmt(cents: number) { return `$${(cents / 100).toFixed(2)}`; }

async function SellerContent() {
  const { data, status } = await getDashboard();

  if (!data) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white p-10 text-center dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">Seller Center</p>
        <p className="mt-2 text-sm text-zinc-500">
          {status === 401 ? "Sign in to access your seller dashboard." : status === 503 ? "Marketplace API is unavailable." : "This account does not have seller access."}
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link href="/login" className="rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900">Sign in</Link>
          <Link href="/products" className="rounded-xl border border-zinc-300 px-5 py-2.5 text-sm font-medium dark:border-zinc-700">Browse marketplace</Link>
        </div>
      </div>
    );
  }

  const { stats, seller } = data;
  const recentOrders = data.orders.slice(0, 6);
  const lowStock = data.products.filter((p) => p.stock > 0 && p.stock <= 5).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">Seller overview</p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">{seller.display_name || "Your store"}</h2>
          <p className="mt-1 text-sm text-zinc-500">{seller.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={seller.onboarding_status} />
          <form action={async () => { "use server"; await startConnectOnboardingAction(); }}>
            <button type="submit" className="rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
              {seller.onboarding_status === "complete" ? "Payout settings" : "Connect payouts"}
            </button>
          </form>
        </div>
      </div>

      <StatsGrid cols={5}>
        <StatCard label="Revenue (Paid)" value={fmt(stats.revenue_cents)} sub="Gross paid sales" accent icon="$" />
        <StatCard label="Pending Payout" value={fmt(stats.pending_payout_cents ?? 0)} sub="Awaiting transfer" icon="~" />
        <StatCard label="Orders" value={stats.order_count} sub={`${stats.pending_orders} pending`} icon="#" />
        <StatCard label="Products" value={stats.product_count} sub={lowStock > 0 ? `${lowStock} low stock` : "Catalog size"} icon="*" />
        <StatCard label="Fulfillment" value={stats.pending_orders} sub="Orders to action" icon="!" />
      </StatsGrid>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Quick Add Product" description="List a new product in your catalog">
          <form action={async (fd) => { "use server"; await createProductAction(fd); }} className="space-y-3">
            <input name="name" placeholder="Product name" required className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950" />
            <textarea name="description" placeholder="Description" rows={3} className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950" />
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-zinc-500">Price (USD)</span>
                <input name="price" type="number" step="0.01" min="0" placeholder="0.00" required className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-zinc-500">Stock</span>
                <input name="stock" type="number" min="0" placeholder="0" required className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950" />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-zinc-500">Category</span>
                <input name="category" placeholder="e.g. audio" className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950" />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-zinc-500">Image URL</span>
                <input name="image_url" placeholder="https://..." className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950" />
              </label>
            </div>
            <button type="submit" className="w-full rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
              Create product
            </button>
          </form>
        </Panel>

        <Panel
          title="Recent Orders"
          description="Latest suborders requiring your attention"
          actions={<Link href="/seller/orders" className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">View all</Link>}
        >
          {recentOrders.length === 0 ? (
            <EmptyState message="No orders yet." />
          ) : (
            <div className="space-y-3">
              {recentOrders.map((o) => (
                <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-3 last:border-0 last:pb-0 dark:border-zinc-800">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-medium text-zinc-700 dark:text-zinc-300">{o.id.slice(0, 18)}{o.id.length > 18 ? "..." : ""}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <StatusBadge status={o.status} />
                      <StatusBadge status={o.payment_status ?? "unpaid"} />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{fmt(o.total_cents)}</span>
                    {o.status !== "shipped" && o.status !== "cancelled" && o.status !== "refunded" && (
                      <form action={async () => { "use server"; await updateSuborderStatusAction(o.parent_order_id || "", o.id, "shipped"); }}>
                        <button type="submit" className="rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs font-medium hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800">
                          Mark shipped
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <Panel
        title="Product Catalog"
        description="Your active listings"
        actions={<Link href="/seller/products" className="text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100">Manage products</Link>}
      >
        {data.products.length === 0 ? (
          <EmptyState message="No products yet. Create your first listing above." />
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
                {data.products.slice(0, 8).map((p) => (
                  <tr key={p.id} className="border-b border-zinc-100 last:border-0 dark:border-zinc-800">
                    <td className="py-2.5 pr-4 font-medium text-zinc-900 dark:text-zinc-100">{p.name}</td>
                    <td className="py-2.5 pr-4 capitalize text-zinc-500">{p.category}</td>
                    <td className="py-2.5 pr-4 font-medium text-zinc-900 dark:text-zinc-100">{fmt(p.price_cents)}</td>
                    <td className={`py-2.5 pr-4 ${p.stock <= 0 ? "text-red-600" : p.stock < 5 ? "text-amber-600" : "text-zinc-500"}`}>{p.stock}</td>
                    <td className="py-2.5"><StatusBadge status={p.stock > 0 ? "active" : "out_of_stock"} /></td>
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

export default function SellerPage() {
  return (
    <Suspense fallback={<div className="space-y-4">{Array.from({length:4}).map((_,i)=><div key={i} className="h-28 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />)}</div>}>
      <SellerContent />
    </Suspense>
  );
}

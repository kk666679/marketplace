import { Suspense } from "react";
import { cookies } from "next/headers";
import { Panel, StatusBadge, EmptyState } from "@/components/dashboard/panel";
import { StatCard, StatsGrid } from "@/components/dashboard/stat-card";

type Order = { id: string; status: string; payment_status?: string; total_cents: number; seller_earnings_cents?: number; created_at?: string };
type Product = { id: string; name: string; price_cents: number; stock: number; category: string };
const API = process.env.API_URL ?? "http://localhost:8000";

async function getDashboard() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return null;
  try {
    const res = await fetch(`${API}/seller/dashboard`, { headers: { Cookie: `access_token=${token}` }, cache: "no-store" });
    if (!res.ok) return null;
    return res.json();
  } catch { return null; }
}

function fmt(cents: number) { return `$${(cents / 100).toFixed(2)}`; }

async function AnalyticsContent() {
  const data = await getDashboard();
  if (!data) return <p className="text-sm text-zinc-500">Sign in to view analytics.</p>;

  const orders = (data.orders ?? []) as Order[];
  const products = (data.products ?? []) as Product[];
  const paidOrders = orders.filter((o) => o.payment_status === "paid");
  const totalRevenue = paidOrders.reduce((s, o) => s + o.total_cents, 0);
  const totalEarnings = paidOrders.reduce((s, o) => s + (o.seller_earnings_cents ?? 0), 0);
  const avgOrderValue = paidOrders.length ? totalRevenue / paidOrders.length : 0;
  const conversionProducts = products.filter((p) => p.stock > 0).length;

  const statusCounts = orders.reduce<Record<string, number>>((acc, o) => { acc[o.status] = (acc[o.status] ?? 0) + 1; return acc; }, {});
  const categoryMap = products.reduce<Record<string, { count: number; revenue: number }>>((acc, p) => {
    const key = p.category || "uncategorized";
    acc[key] = acc[key] ?? { count: 0, revenue: 0 };
    acc[key].count += 1;
    acc[key].revenue += p.price_cents * Math.max(0, p.stock);
    return acc;
  }, {});

  const maxStatus = Math.max(1, ...Object.values(statusCounts));

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">Insights</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Analytics</h2>
        <p className="mt-1 text-sm text-zinc-500">Sales performance and catalog health for your store.</p>
      </div>

      <StatsGrid>
        <StatCard label="Gross Revenue" value={fmt(totalRevenue)} sub="Paid orders" accent />
        <StatCard label="Net Earnings" value={fmt(totalEarnings)} sub="After platform commission" />
        <StatCard label="Avg. Order Value" value={fmt(avgOrderValue)} sub={`${paidOrders.length} paid orders`} />
        <StatCard label="Sellable Products" value={conversionProducts} sub={`${products.length} total listings`} />
      </StatsGrid>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Order Status Breakdown" description="Current fulfillment distribution">
          {Object.keys(statusCounts).length === 0 ? (
            <EmptyState message="No order data yet." />
          ) : (
            <div className="space-y-4">
              {Object.entries(statusCounts).sort((a,b) => b[1]-a[1]).map(([status, count]) => (
                <div key={status} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={status} />
                      <span className="text-xs text-zinc-500">{count} order{count === 1 ? "" : "s"}</span>
                    </div>
                    <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{Math.round((count / orders.length) * 100)}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                    <div className="h-full rounded-full bg-zinc-900 dark:bg-zinc-100" style={{ width: `${(count / maxStatus) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Catalog by Category" description="Listing distribution and inventory value">
          {Object.keys(categoryMap).length === 0 ? (
            <EmptyState message="No products yet." />
          ) : (
            <div className="space-y-4">
              {Object.entries(categoryMap).sort((a,b) => b[1].count - a[1].count).map(([cat, info]) => (
                <div key={cat} className="flex items-center justify-between gap-4 border-b border-zinc-100 pb-3 last:border-0 last:pb-0 dark:border-zinc-800">
                  <div className="min-w-0">
                    <p className="text-sm font-medium capitalize text-zinc-900 dark:text-zinc-100">{cat}</p>
                    <p className="text-xs text-zinc-500">{info.count} product{info.count === 1 ? "" : "s"}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{fmt(info.revenue)}</p>
                    <p className="text-xs text-zinc-400">inventory value</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Top Listings by Price" description="Highest-value products in your catalog">
        {products.length === 0 ? (
          <EmptyState message="No products yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-100 text-zinc-500 dark:border-zinc-800">
                  <th className="pb-2 pr-4 font-semibold">Product</th>
                  <th className="pb-2 pr-4 font-semibold">Category</th>
                  <th className="pb-2 pr-4 font-semibold">Price</th>
                  <th className="pb-2 pr-4 font-semibold">Stock</th>
                  <th className="pb-2 font-semibold">Listing Value</th>
                </tr>
              </thead>
              <tbody>
                {[...products].sort((a, b) => b.price_cents - a.price_cents).slice(0, 10).map((p) => (
                  <tr key={p.id} className="border-b border-zinc-100 last:border-0 dark:border-zinc-800">
                    <td className="py-2.5 pr-4 font-medium text-zinc-900 dark:text-zinc-100">{p.name}</td>
                    <td className="py-2.5 pr-4 capitalize text-zinc-500">{p.category}</td>
                    <td className="py-2.5 pr-4 text-zinc-700 dark:text-zinc-300">{fmt(p.price_cents)}</td>
                    <td className="py-2.5 pr-4 text-zinc-500">{p.stock}</td>
                    <td className="py-2.5 font-semibold text-zinc-900 dark:text-zinc-100">{fmt(p.price_cents * Math.max(0, p.stock))}</td>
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

export default function SellerAnalyticsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />}>
      <AnalyticsContent />
    </Suspense>
  );
}

import { Suspense } from "react";
import { cookies } from "next/headers";
import { updateSuborderStatusAction } from "@/app/actions/marketplace";
import { Panel, StatusBadge, EmptyState } from "@/components/dashboard/panel";
import { StatCard, StatsGrid } from "@/components/dashboard/stat-card";

type Order = { id: string; parent_order_id?: string | null; status: string; payment_status?: string; total_cents: number; seller_earnings_cents?: number; user_id: string; created_at?: string };
const API = process.env.API_URL ?? "http://localhost:8000";

async function getOrders() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return null;
  try {
    const res = await fetch(`${API}/seller/orders`, { headers: { Cookie: `access_token=${token}` }, cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    return (data.orders ?? []) as Order[];
  } catch { return null; }
}

async function OrdersContent() {
  const orders = await getOrders();
  if (!orders) return <p className="text-sm text-zinc-500">Sign in to view orders.</p>;

  const pending = orders.filter((o) => o.status === "pending").length;
  const shipped = orders.filter((o) => o.status === "shipped").length;
  const revenue = orders.filter((o) => o.payment_status === "paid").reduce((s, o) => s + o.total_cents, 0);
  const earnings = orders.filter((o) => o.payment_status === "paid").reduce((s, o) => s + (o.seller_earnings_cents ?? 0), 0);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">Fulfillment</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Orders</h2>
        <p className="mt-1 text-sm text-zinc-500">Manage and fulfill customer suborders for your products.</p>
      </div>

      <StatsGrid>
        <StatCard label="Total Orders" value={orders.length} accent />
        <StatCard label="Pending" value={pending} sub="Need action" />
        <StatCard label="Shipped" value={shipped} />
        <StatCard label="Earnings" value={`$${(earnings / 100).toFixed(2)}`} sub={`$${(revenue / 100).toFixed(2)} gross`} />
      </StatsGrid>

      <Panel title="Order Fulfillment" description="Update status as you process and ship orders">
        {orders.length === 0 ? (
          <EmptyState message="No orders yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-100 text-zinc-500 dark:border-zinc-800">
                  <th className="pb-2 pr-4 font-semibold">Order</th>
                  <th className="pb-2 pr-4 font-semibold">Date</th>
                  <th className="pb-2 pr-4 font-semibold">Buyer</th>
                  <th className="pb-2 pr-4 font-semibold">Status</th>
                  <th className="pb-2 pr-4 font-semibold">Payment</th>
                  <th className="pb-2 pr-4 font-semibold">Earnings</th>
                  <th className="pb-2 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b border-zinc-100 align-middle last:border-0 dark:border-zinc-800">
                    <td className="py-3 pr-4 font-mono text-zinc-700 dark:text-zinc-300">{o.id.slice(0, 16)}...</td>
                    <td className="py-3 pr-4 text-zinc-500">{o.created_at ? new Date(o.created_at).toLocaleDateString() : "—"}</td>
                    <td className="py-3 pr-4 font-mono text-zinc-400">{o.user_id.slice(0, 10)}</td>
                    <td className="py-3 pr-4"><StatusBadge status={o.status} /></td>
                    <td className="py-3 pr-4"><StatusBadge status={o.payment_status ?? "unpaid"} /></td>
                    <td className="py-3 pr-4 font-semibold text-zinc-900 dark:text-zinc-100">${((o.seller_earnings_cents ?? 0) / 100).toFixed(2)}</td>
                    <td className="py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {o.status !== "shipped" && o.status !== "cancelled" && o.status !== "refunded" && (
                          <form action={async () => { "use server"; await updateSuborderStatusAction(o.parent_order_id || "", o.id, "shipped"); }}>
                            <button type="submit" className="rounded-lg bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-900">Ship</button>
                          </form>
                        )}
                        {o.status !== "cancelled" && o.status !== "refunded" && o.status !== "shipped" && (
                          <form action={async () => { "use server"; await updateSuborderStatusAction(o.parent_order_id || "", o.id, "cancelled"); }}>
                            <button type="submit" className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 dark:border-red-900/40 dark:text-red-400">Cancel</button>
                          </form>
                        )}
                        {(o.status === "shipped" || o.status === "cancelled" || o.status === "refunded") && (
                          <span className="text-zinc-300 dark:text-zinc-700">—</span>
                        )}
                      </div>
                    </td>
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

export default function SellerOrdersPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />}>
      <OrdersContent />
    </Suspense>
  );
}

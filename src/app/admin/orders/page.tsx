import { Suspense } from "react";
import { cookies } from "next/headers";
import { refundOrderAction } from "@/app/actions/marketplace";
import { Panel, StatusBadge, EmptyState } from "@/components/dashboard/panel";
import { StatCard, StatsGrid } from "@/components/dashboard/stat-card";

type SubOrder = { id: string; seller_id: string; status: string; payment_status?: string; total_cents: number };
type Order = {
  id: string; status: string; payment_status?: string; total_cents: number;
  created_at?: string; user_id?: string; suborders?: SubOrder[];
};

const API = process.env.API_URL ?? "http://localhost:8000";

async function getOrders() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return { data: null as Order[] | null, status: 401 };
  try {
    const res = await fetch(`${API}/admin/orders`, {
      headers: { Cookie: `access_token=${token}` },
      cache: "no-store",
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) return { data: null, status: res.status };
    return { data: (data?.orders ?? []) as Order[], status: 200 };
  } catch {
    return { data: null, status: 503 };
  }
}

async function OrdersContent() {
  const { data: orders, status } = await getOrders();
  if (!orders) return <p className="text-sm text-zinc-500">{status === 401 ? "Sign in as admin to view orders." : "Unable to load orders."}</p>;

  const paid = orders.filter((o) => o.payment_status === "paid").length;
  const pending = orders.filter((o) => o.status === "pending").length;
  const refunded = orders.filter((o) => o.status === "refunded").length;
  const revenue = orders.filter((o) => o.payment_status === "paid").reduce((s, o) => s + o.total_cents, 0);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">Sales</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Orders</h2>
        <p className="mt-1 text-sm text-zinc-500">Monitor marketplace orders, payment state, and refunds.</p>
      </div>

      <StatsGrid>
        <StatCard label="Total Orders" value={orders.length} accent />
        <StatCard label="Paid" value={paid} />
        <StatCard label="Pending" value={pending} />
        <StatCard label="Revenue" value={`$${(revenue / 100).toFixed(2)}`} sub={`${refunded} refunded`} />
      </StatsGrid>

      <Panel title="Order Management" description="Parent orders across all sellers and channels">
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
                  <th className="pb-2 pr-4 font-semibold">Suborders</th>
                  <th className="pb-2 pr-4 font-semibold">Total</th>
                  <th className="pb-2 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b border-zinc-100 align-middle last:border-0 dark:border-zinc-800">
                    <td className="py-3 pr-4 font-mono text-zinc-700 dark:text-zinc-300">{o.id.slice(0, 18)}{o.id.length > 18 ? "..." : ""}</td>
                    <td className="py-3 pr-4 text-zinc-500">{o.created_at ? new Date(o.created_at).toLocaleDateString() : "—"}</td>
                    <td className="py-3 pr-4 font-mono text-zinc-400">{o.user_id?.slice(0, 10) ?? "—"}</td>
                    <td className="py-3 pr-4"><StatusBadge status={o.status} /></td>
                    <td className="py-3 pr-4"><StatusBadge status={o.payment_status ?? "unpaid"} /></td>
                    <td className="py-3 pr-4 text-zinc-500">{(o.suborders ?? []).length}</td>
                    <td className="py-3 pr-4 font-semibold text-zinc-900 dark:text-zinc-100">${(o.total_cents / 100).toFixed(2)}</td>
                    <td className="py-3">
                      {o.payment_status === "paid" && o.status !== "refunded" ? (
                        <form action={async () => { "use server"; await refundOrderAction(o.id); }}>
                          <button type="submit" className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/40 dark:text-red-400">
                            Refund
                          </button>
                        </form>
                      ) : <span className="text-zinc-300 dark:text-zinc-700">—</span>}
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

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />}>
      <OrdersContent />
    </Suspense>
  );
}

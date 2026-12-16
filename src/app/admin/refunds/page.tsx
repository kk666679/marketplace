import { Suspense } from "react";
import { cookies } from "next/headers";
import { Panel, StatusBadge, EmptyState } from "@/components/dashboard/panel";
import { StatCard, StatsGrid } from "@/components/dashboard/stat-card";

type Order = { id: string; status: string; payment_status?: string; total_cents: number; suborders?: { status: string }[] };
const API = process.env.API_URL ?? "http://localhost:8000";

async function getAdminData() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return null;
  try {
    const res = await fetch(`${API}/admin/dashboard`, { headers: { Cookie: `access_token=${token}` }, cache: "no-store" });
    if (!res.ok) return null;
    return res.json();
  } catch { return null; }
}

async function RefundsContent() {
  const data = await getAdminData();
  if (!data) return <p className="text-sm text-zinc-500">Sign in as admin to view refunds.</p>;

  const refundedOrders = ((data.recent_orders ?? []) as Order[]).filter((o) => o.status === "refunded" || o.payment_status === "refunded");
  const refundTotal = data.stats?.refunds_cents ?? 0;
  const paidCount = ((data.recent_orders ?? []) as Order[]).filter((o) => o.payment_status === "paid").length;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">Finance</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Refunds</h2>
        <p className="mt-1 text-sm text-zinc-500">Refund activity and policy controls.</p>
      </div>

      <StatsGrid cols={3}>
        <StatCard label="Total Refunded" value={`$${(refundTotal / 100).toFixed(2)}`} accent />
        <StatCard label="Refunded Orders" value={refundedOrders.length} />
        <StatCard label="Paid Orders (recent)" value={paidCount} sub="From recent feed" />
      </StatsGrid>

      <Panel title="Refunded Orders" description="Orders marked as refunded in recent activity">
        {refundedOrders.length === 0 ? (
          <EmptyState message="No refunded orders in the recent feed. Refunds are initiated from the Orders page." />
        ) : (
          <div className="space-y-3">
            {refundedOrders.map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-3 last:border-0 dark:border-zinc-800">
                <div>
                  <p className="font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100">{o.id}</p>
                  <div className="mt-1.5 flex gap-1.5">
                    <StatusBadge status={o.status} />
                    {o.payment_status && <StatusBadge status={o.payment_status} />}
                  </div>
                </div>
                <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">${(o.total_cents / 100).toFixed(2)}</span>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <Panel title="Refund Policy & Flow" description="Operational guidance">
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { title: "Initiation", body: "Admins issue refunds from the Orders page for paid parent orders. The action calls the API refund endpoint." },
            { title: "Stripe", body: "When Stripe is configured and a payment intent exists, the API creates a Stripe refund before persisting state." },
            { title: "Ledger impact", body: "Refund processing records a refund entry and reverses related commission ledger entries for accurate balances." },
            { title: "Customer visibility", body: "Order and payment status updates are reflected in customer order details and timeline events." },
          ].map((item) => (
            <div key={item.title} className="rounded-xl border border-zinc-100 p-4 dark:border-zinc-800">
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{item.title}</p>
              <p className="mt-1.5 text-xs leading-5 text-zinc-500">{item.body}</p>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

export default function AdminRefundsPage() {
  return (
    <Suspense fallback={<div className="h-48 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />}>
      <RefundsContent />
    </Suspense>
  );
}

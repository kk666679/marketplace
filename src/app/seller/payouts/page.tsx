import { Suspense } from "react";
import { cookies } from "next/headers";
import { startConnectOnboardingAction } from "@/app/actions/marketplace";
import { Panel, StatusBadge, EmptyState } from "@/components/dashboard/panel";
import { StatCard, StatsGrid } from "@/components/dashboard/stat-card";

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

async function PayoutsContent() {
  const data = await getDashboard();
  if (!data) return <p className="text-sm text-zinc-500">Sign in to view payouts.</p>;

  const { stats, seller } = data;
  const orders = (data.orders ?? []) as { id: string; status: string; payment_status?: string; total_cents: number; seller_earnings_cents?: number; created_at?: string }[];
  const paid = orders.filter((o) => o.payment_status === "paid");
  const paidTotal = paid.reduce((s, o) => s + (o.seller_earnings_cents ?? 0), 0);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">Finance</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Payouts</h2>
        <p className="mt-1 text-sm text-zinc-500">Track earnings and connect your payout account.</p>
      </div>

      <StatsGrid>
        <StatCard label="Gross Revenue" value={fmt(stats.revenue_cents)} sub="Paid orders" accent />
        <StatCard label="Net Earnings" value={fmt(paidTotal)} sub="After commission" />
        <StatCard label="Pending Payout" value={fmt(stats.pending_payout_cents ?? 0)} />
        <StatCard label="Payout Status" value={seller.onboarding_status.replace(/_/g, " ")} sub="Stripe Connect" />
      </StatsGrid>

      <Panel title="Stripe Connect" description="Connect a payout account to receive transfers">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-100 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/40">
          <div>
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Payout account</p>
            <div className="mt-2 flex items-center gap-2">
              <StatusBadge status={seller.onboarding_status} />
              <span className="text-xs text-zinc-500">
                {seller.onboarding_status === "complete"
                  ? "Your account is connected and can receive payouts."
                  : "Complete onboarding to receive payouts through Stripe Connect."}
              </span>
            </div>
          </div>
          <form action={async () => { "use server"; await startConnectOnboardingAction(); }}>
            <button type="submit" className="rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
              {seller.onboarding_status === "complete" ? "Manage payout account" : "Start onboarding"}
            </button>
          </form>
        </div>
      </Panel>

      <Panel title="Earnings by Order" description="Paid suborders contributing to your balance">
        {paid.length === 0 ? (
          <EmptyState message="No paid orders yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-100 text-zinc-500 dark:border-zinc-800">
                  <th className="pb-2 pr-4 font-semibold">Order</th>
                  <th className="pb-2 pr-4 font-semibold">Date</th>
                  <th className="pb-2 pr-4 font-semibold">Status</th>
                  <th className="pb-2 pr-4 font-semibold">Gross</th>
                  <th className="pb-2 font-semibold">Your Earnings</th>
                </tr>
              </thead>
              <tbody>
                {paid.slice(0, 10).map((o) => (
                  <tr key={o.id} className="border-b border-zinc-100 last:border-0 dark:border-zinc-800">
                    <td className="py-2.5 pr-4 font-mono text-zinc-700 dark:text-zinc-300">{o.id.slice(0, 16)}...</td>
                    <td className="py-2.5 pr-4 text-zinc-500">{o.created_at ? new Date(o.created_at).toLocaleDateString() : "—"}</td>
                    <td className="py-2.5 pr-4"><StatusBadge status={o.status} /></td>
                    <td className="py-2.5 pr-4 text-zinc-700 dark:text-zinc-300">{fmt(o.total_cents)}</td>
                    <td className="py-2.5 font-semibold text-zinc-900 dark:text-zinc-100">{fmt(o.seller_earnings_cents ?? 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title="How Payouts Work" description="Commission and transfer flow">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { title: "Commission", body: "A platform commission is applied to each paid order. Your earnings are calculated net of commission." },
            { title: "Payout timing", body: "Admins can record or execute payouts. Connect Stripe for transfer-ready payout workflows." },
            { title: "Refunds", body: "Refunded orders reverse the related marketplace ledger so balances stay accurate." },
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

export default function SellerPayoutsPage() {
  return (
    <Suspense fallback={<div className="h-48 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />}>
      <PayoutsContent />
    </Suspense>
  );
}

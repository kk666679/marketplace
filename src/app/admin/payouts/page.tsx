import { Suspense } from "react";
import { cookies } from "next/headers";
import { createPayoutAction } from "@/app/actions/marketplace";
import { Panel, StatusBadge, EmptyState } from "@/components/dashboard/panel";
import { StatCard, StatsGrid } from "@/components/dashboard/stat-card";

type Payout = { id: number; seller_id: string; amount_cents: number; currency: string; status: string; reference: string; created_at?: string | null; stripe_transfer_id?: string | null; failure_reason?: string };
const API = process.env.API_URL ?? "http://localhost:8000";

async function getPayouts() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return null;
  try {
    const res = await fetch(`${API}/admin/payouts`, { headers: { Cookie: `access_token=${token}` }, cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    return (data.payouts ?? []) as Payout[];
  } catch { return null; }
}

function fmt(cents: number) { return `$${(cents / 100).toFixed(2)}`; }

async function PayoutsContent() {
  const payouts = await getPayouts();
  if (!payouts) return <p className="text-sm text-zinc-500">Sign in as admin to view payouts.</p>;

  const total = payouts.reduce((s, p) => s + p.amount_cents, 0);
  const paid = payouts.filter((p) => p.status === "paid").reduce((s, p) => s + p.amount_cents, 0);
  const pending = payouts.filter((p) => p.status === "pending").reduce((s, p) => s + p.amount_cents, 0);
  const failed = payouts.filter((p) => p.status === "failed").length;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">Finance</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Payouts</h2>
        <p className="mt-1 text-sm text-zinc-500">Track seller payout records and transfer status.</p>
      </div>

      <StatsGrid>
        <StatCard label="Total Recorded" value={fmt(total)} accent />
        <StatCard label="Paid" value={fmt(paid)} />
        <StatCard label="Pending" value={fmt(pending)} />
        <StatCard label="Failed" value={failed} sub={`${payouts.length} total records`} />
      </StatsGrid>

      <Panel title="Create Payout Record" description="Record a manual payout for a seller account">
        <form action={async (fd) => { "use server"; await createPayoutAction(fd); }} className="grid gap-3 sm:grid-cols-3">
          <label className="block text-sm">
            <span className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">Seller user ID</span>
            <input name="seller_id" placeholder="usr_..." required className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">Amount (USD)</span>
            <input name="amount" type="number" step="0.01" min="0.01" placeholder="0.00" required className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950" />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">Reference</span>
            <input name="reference" placeholder="Optional note" className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950" />
          </label>
          <div className="sm:col-span-3">
            <button type="submit" className="rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
              Create payout record
            </button>
          </div>
        </form>
      </Panel>

      <Panel title="Payout History" description="All payout records">
        {payouts.length === 0 ? (
          <EmptyState message="No payouts yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-100 text-zinc-500 dark:border-zinc-800">
                  <th className="pb-2 pr-4 font-semibold">ID</th>
                  <th className="pb-2 pr-4 font-semibold">Seller</th>
                  <th className="pb-2 pr-4 font-semibold">Amount</th>
                  <th className="pb-2 pr-4 font-semibold">Status</th>
                  <th className="pb-2 pr-4 font-semibold">Reference</th>
                  <th className="pb-2 pr-4 font-semibold">Transfer</th>
                  <th className="pb-2 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody>
                {payouts.map((p) => (
                  <tr key={p.id} className="border-b border-zinc-100 last:border-0 dark:border-zinc-800">
                    <td className="py-3 pr-4 text-zinc-400">#{p.id}</td>
                    <td className="py-3 pr-4 font-mono text-zinc-700 dark:text-zinc-300">{p.seller_id.slice(0, 14)}</td>
                    <td className="py-3 pr-4 font-semibold text-zinc-900 dark:text-zinc-100">{fmt(p.amount_cents)}</td>
                    <td className="py-3 pr-4"><StatusBadge status={p.status} /></td>
                    <td className="py-3 pr-4 text-zinc-500">{p.reference || "—"}</td>
                    <td className="py-3 pr-4 font-mono text-[11px] text-zinc-400">{p.stripe_transfer_id ? p.stripe_transfer_id.slice(0, 14) : "—"}</td>
                    <td className="py-3 text-zinc-400">{p.created_at ? new Date(p.created_at).toLocaleDateString() : "—"}</td>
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

export default function AdminPayoutsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />}>
      <PayoutsContent />
    </Suspense>
  );
}

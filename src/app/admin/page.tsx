import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { createPayoutAction, refundOrderAction } from "@/app/actions/marketplace";
import { StatCard, StatsGrid } from "@/components/dashboard/stat-card";
import { Panel, StatusBadge, EmptyState, PageHeader, DataTable } from "@/components/dashboard/panel";

type Dashboard = {
  stats: {
    users: number; sellers: number; products: number; orders: number;
    suborders?: number; revenue_cents: number; commission_cents?: number;
    seller_earnings_cents?: number; payouts_cents?: number; refunds_cents?: number;
  };
  recent_orders: {
    id: string; status: string; payment_status?: string; total_cents: number;
    suborders?: { id: string; seller_id: string; status: string; payment_status?: string; total_cents: number }[];
  }[];
  products: { id: string; name: string; price_cents: number; stock: number; category: string; seller_id?: string }[];
};
type Payout = { id: number; seller_id: string; amount_cents: number; currency: string; status: string; reference: string; created_at?: string | null };

async function authedGet<T>(path: string): Promise<{ status: number; data: T | null }> {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return { status: 401, data: null };
  try {
    const res = await fetch(`${process.env.API_URL ?? "http://localhost:8000"}${path}`, {
      headers: { Cookie: `access_token=${token}` },
      cache: "no-store",
    });
    const data = (await res.json().catch(() => null)) as T | null;
    return { status: res.status, data };
  } catch {
    return { status: 503, data: null };
  }
}

const fmt = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

async function AdminContent() {
  const [dashRes, payoutsRes] = await Promise.all([
    authedGet<Dashboard>("/admin/dashboard"),
    authedGet<{ payouts: Payout[] }>("/admin/payouts"),
  ]);
  const data = dashRes.data;
  const payouts = (payoutsRes.data?.payouts ?? []).slice(0, 8);

  if (!data) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-2xl dark:bg-red-950/30">
            <svg viewBox="0 0 20 20" fill="currentColor" className="h-7 w-7 text-red-500"><path fillRule="evenodd" d="M10 1a4.5 4.5 0 0 0-4.5 4.5V9H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-.5V5.5A4.5 4.5 0 0 0 10 1Zm3 8V5.5a3 3 0 1 0-6 0V9h6Z" clipRule="evenodd"/></svg>
          </div>
          <h1 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">Admin Access Required</h1>
          <p className="mt-2 text-sm text-zinc-500">
            {dashRes.status === 401 ? "Sign in with an admin account to continue." : "You do not have permission to view this page."}
          </p>
          <Link href="/login" className="dash-btn-primary mt-5 w-full">Sign in</Link>
        </div>
      </div>
    );
  }

  const { stats } = data;
  const net = (stats.revenue_cents ?? 0) - (stats.refunds_cents ?? 0);

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        eyebrow="Administration"
        title="Marketplace Overview"
        description="Real-time platform metrics and management"
        actions={<Link href="/admin/orders" className="dash-btn-ghost text-xs">View all orders</Link>}
      />

      <StatsGrid cols={4}>
        <StatCard label="Gross Revenue" value={fmt(stats.revenue_cents)} sub="All paid orders" variant="green" trend="up" trendValue="+12.4%" />
        <StatCard label="Net Revenue" value={fmt(net)} sub="After refunds" variant="accent" />
        <StatCard label="Commission" value={fmt(stats.commission_cents ?? 0)} sub="Platform earnings" variant="violet" />
        <StatCard label="Seller Earnings" value={fmt(stats.seller_earnings_cents ?? 0)} sub="Payable to sellers" variant="blue" />
      </StatsGrid>

      <StatsGrid cols={4}>
        <StatCard label="Total Orders" value={stats.orders} sub={`${stats.suborders ?? 0} suborders`} variant="default" />
        <StatCard label="Products" value={stats.products} sub="Active catalog" variant="default" />
        <StatCard label="Users" value={stats.users} sub={`${stats.sellers} sellers`} variant="default" />
        <StatCard label="Payouts Issued" value={fmt(stats.payouts_cents ?? 0)} sub="Recorded" variant="amber" />
      </StatsGrid>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel
          title="Recent Orders"
          description="Latest marketplace orders and payment state"
          actions={<Link href="/admin/orders" className="text-xs font-medium text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100">View all</Link>}
          noPad
        >
          {data.recent_orders.length === 0 ? (
            <div className="p-5"><EmptyState message="No orders yet." icon="📦" /></div>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {data.recent_orders.slice(0, 8).map((o) => (
                <div key={o.id} className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-zinc-50 dark:hover:bg-white/[0.02]">
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs font-medium text-zinc-700 dark:text-zinc-300">{o.id}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={o.status} />
                      {o.payment_status && <StatusBadge status={o.payment_status} />}
                      <span className="text-[11px] text-zinc-400">{(o.suborders ?? []).length} sub</span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-sm font-bold tabular-nums text-zinc-900 dark:text-zinc-100">{fmt(o.total_cents)}</span>
                    {o.payment_status === "paid" && o.status !== "refunded" && (
                      <form action={async () => { "use server"; await refundOrderAction(o.id); }}>
                        <button type="submit" className="dash-btn-danger">Refund</button>
                      </form>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel
          title="Payout Operations"
          description="Record seller payouts and review recent transfers"
          actions={<Link href="/admin/payouts" className="text-xs font-medium text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100">Manage</Link>}
        >
          <form action={async (fd) => { "use server"; await createPayoutAction(fd); }} className="mb-4 grid gap-2 sm:grid-cols-3">
            <input name="seller_id" placeholder="Seller user ID" required className="dash-input" />
            <input name="amount" type="number" step="0.01" min="0.01" placeholder="Amount (USD)" required className="dash-input" />
            <input name="reference" placeholder="Reference" className="dash-input" />
            <button type="submit" className="dash-btn-primary sm:col-span-3">Create payout record</button>
          </form>
          {payouts.length === 0 ? (
            <EmptyState message="No payouts recorded yet." icon="💸" />
          ) : (
            <div className="space-y-2">
              {payouts.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-zinc-100 px-3 py-2.5 dark:border-zinc-800">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">#{p.id} <span className="font-mono font-normal text-zinc-400">{p.seller_id.slice(0, 12)}</span></p>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <StatusBadge status={p.status} />
                      {p.reference && <span className="truncate text-[11px] text-zinc-400">{p.reference}</span>}
                    </div>
                  </div>
                  <span className="text-sm font-bold tabular-nums text-zinc-900 dark:text-zinc-100">{fmt(p.amount_cents)}</span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <Panel
        title="Catalog Snapshot"
        description="Recently listed products across sellers"
        actions={<Link href="/admin/products" className="text-xs font-medium text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100">View catalog</Link>}
        noPad
      >
        <DataTable headers={["Product", "Category", "Seller", "Stock", "Price"]} empty={data.products.length === 0}>
          {data.products.slice(0, 10).map((p) => (
            <tr key={p.id}>
              <td className="font-medium text-zinc-900 dark:text-zinc-100">{p.name}</td>
              <td className="capitalize text-zinc-500">{p.category}</td>
              <td className="font-mono text-zinc-400">{p.seller_id?.slice(0, 10) ?? ""}</td>
              <td className={`font-semibold tabular-nums ${p.stock === 0 ? "text-red-500" : p.stock < 5 ? "text-amber-600" : "text-zinc-700 dark:text-zinc-300"}`}>{p.stock}</td>
              <td className="font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">{fmt(p.price_cents)}</td>
            </tr>
          ))}
        </DataTable>
      </Panel>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => <div key={i} className="skeleton h-32 w-full" />)}
      </div>
    }>
      <AdminContent />
    </Suspense>
  );
}

import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { Panel, StatusBadge, EmptyState, PageHeader } from "@/components/dashboard/panel";
import { StatCard, StatsGrid } from "@/components/dashboard/stat-card";

type SubOrder = { id: string; seller_id: string; status: string; total_cents: number; items: { name: string; quantity: number }[] };
type Order = { id: string; status: string; payment_status?: string; total_cents: number; suborders: SubOrder[] };

async function getOrders() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return null;
  const res = await fetch(`${process.env.API_URL ?? "http://localhost:8000"}/orders`, {
    headers: { Cookie: `access_token=${token}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  return ((await res.json()).orders ?? []) as Order[];
}

async function OrdersContent() {
  const orders = await getOrders();
  if (!orders) return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <div className="text-center">
        <p className="text-sm text-zinc-500">Sign in to view your orders.</p>
        <Link href="/login" className="dash-btn-primary mt-3 inline-flex">Sign in</Link>
      </div>
    </div>
  );

  const paid = orders.filter((o) => o.payment_status === "paid");
  const totalSpent = paid.reduce((s, o) => s + o.total_cents, 0);
  const pending = orders.filter((o) => o.status === "pending").length;

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader eyebrow="Account" title="Order History" description="All your purchases" />

      <StatsGrid cols={3}>
        <StatCard label="Total Orders" value={orders.length} variant="blue" />
        <StatCard label="Total Spent" value={`$${(totalSpent / 100).toFixed(2)}`} variant="green" />
        <StatCard label="Pending" value={pending} variant="amber" />
      </StatsGrid>

      <Panel title="Orders" noPad>
        {orders.length === 0 ? (
          <div className="p-5">
            <EmptyState message="No orders yet." icon="📦" />
            <div className="mt-3 text-center">
              <Link href="/products" className="dash-btn-primary inline-flex">Start shopping</Link>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {orders.map((o) => {
              const subs = o.suborders ?? [];
              const items = subs.flatMap((s) => s.items ?? []).slice(0, 3);
              return (
                <div key={o.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 transition-colors hover:bg-zinc-50 dark:hover:bg-white/[0.02]">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-medium text-zinc-600 dark:text-zinc-400">{o.id}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={o.status} />
                      {o.payment_status && <StatusBadge status={o.payment_status} />}
                      <span className="text-xs text-zinc-400">{subs.length} seller{subs.length !== 1 ? "s" : ""}</span>
                    </div>
                    {items.length > 0 && (
                      <p className="mt-1.5 text-xs text-zinc-500">
                        {items.map((it, i) => `${i > 0 ? " · " : ""}${it.name} ×${it.quantity}`)}
                        {subs.flatMap((s) => s.items ?? []).length > 3 ? " · …" : ""}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold tabular-nums text-zinc-900 dark:text-zinc-100">${(o.total_cents / 100).toFixed(2)}</span>
                    <Link href={`/checkout/${o.id}`} className="text-xs font-medium text-zinc-400 underline underline-offset-2 hover:text-zinc-900 dark:hover:text-zinc-100">
                      Details
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Panel>
    </div>
  );
}

export default function AccountOrdersPage() {
  return (
    <Suspense fallback={<div className="skeleton h-96 w-full" />}>
      <OrdersContent />
    </Suspense>
  );
}

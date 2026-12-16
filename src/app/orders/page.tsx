import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";

type OrderItem = { name: string; quantity: number; line_total_cents: number };
type SubOrder = { id: string; seller_id: string; status: string; total_cents: number; items: OrderItem[] };
type Order = {
  id: string;
  status: string;
  payment_status?: string;
  total_cents: number;
  suborders: SubOrder[];
};

async function getOrders(): Promise<Order[] | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return null;
  const res = await fetch(`${process.env.API_URL ?? "http://localhost:8000"}/orders`, {
    headers: { Cookie: `access_token=${token}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = await res.json();
  return (data.orders ?? []) as Order[];
}

async function OrdersContent({ searchParams }: { searchParams: Promise<{ placed?: string; ok?: string }> }) {
  const sp = await searchParams;
  const orders = await getOrders();

  if (orders === null) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Orders</h1>
        <div className="mt-6 rounded-2xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-zinc-600 dark:text-zinc-400">Log in to view your orders.</p>
          <Link href="/login" className="mt-4 inline-flex rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900">Log in</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Your orders</h1>
          <p className="mt-1 text-sm text-zinc-500">Parent orders with per-seller suborders and server-validated totals.</p>
        </div>
        <Link href="/products" className="text-sm font-medium text-zinc-600 underline underline-offset-2 dark:text-zinc-400">Shop more</Link>
      </div>

      {sp.placed || sp.ok ? (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300">
          Order placed successfully. Multi-vendor carts are split into seller suborders under one parent order.
        </div>
      ) : null}

      {orders.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center dark:border-zinc-700 dark:bg-zinc-900">
          <p className="text-zinc-600 dark:text-zinc-400">No orders yet.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {orders.map((o) => {
            const subs = o.suborders ?? [];
            const sellers = Array.from(new Set(subs.map((s) => s.seller_id))).filter(Boolean);
            const itemSummary = subs.flatMap((s) => s.items ?? []).slice(0, 4);
            return (
              <div key={o.id} className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">Order <span className="font-mono text-sm">{o.id}</span></p>
                    <p className="mt-1 text-sm text-zinc-500">
                      Status: {o.status}{o.payment_status ? ` · Payment: ${o.payment_status}` : ""} · {subs.length} seller suborder{subs.length === 1 ? "" : "s"}
                      {sellers.length ? ` · ${sellers.join(", ")}` : ""}
                    </p>
                  </div>
                  <p className="font-semibold text-zinc-900 dark:text-zinc-100">${(o.total_cents / 100).toFixed(2)}</p>
                </div>
                <div className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
                  {itemSummary.map((it, i) => <span key={i}>{i > 0 ? " · " : ""}{it.name} × {it.quantity}</span>)}
                  {subs.flatMap((s) => s.items ?? []).length > itemSummary.length ? <span> · …</span> : null}
                </div>
                <Link href={`/checkout/${o.id}`} className="mt-4 inline-flex text-sm font-medium text-zinc-900 underline underline-offset-2 dark:text-zinc-100">View details</Link>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default function OrdersPage({ searchParams }: { searchParams: Promise<{ placed?: string; ok?: string }> }) {
  return <Suspense fallback={<main className="mx-auto max-w-4xl px-4 py-10"><div className="h-40 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" /></main>}><OrdersContent searchParams={searchParams} /></Suspense>;
}

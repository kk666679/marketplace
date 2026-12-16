import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { startPayment } from "@/app/actions/checkout";

type OrderItem = { product_id: string; name: string; quantity: number; unit_price_cents: number; line_total_cents: number };
type SubOrder = {
  id: string;
  seller_id: string;
  status: string;
  payment_status?: string;
  total_cents: number;
  commission_cents?: number;
  seller_earnings_cents?: number;
  items: OrderItem[];
};
type Order = {
  id: string;
  status: string;
  payment_status?: string;
  subtotal_cents?: number;
  shipping_cents?: number;
  tax_cents?: number;
  total_cents: number;
  suborders: SubOrder[];
};

const API = process.env.API_URL ?? "http://localhost:8000";

async function getOrder(orderId: string, token: string): Promise<Order | null> {
  const res = await fetch(`${API}/orders/${encodeURIComponent(orderId)}`, {
    headers: { Cookie: `access_token=${token}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  return res.json();
}

async function confirmPaymentIfNeeded(orderId: string, token: string, sessionId?: string): Promise<string | null> {
  if (!sessionId) return null;
  const res = await fetch(`${API}/orders/${encodeURIComponent(orderId)}/confirm-payment`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: `access_token=${token}` },
    body: JSON.stringify({ session_id: sessionId }),
    cache: "no-store",
  });
  if (res.ok) return null;
  const data = await res.json().catch(() => ({}));
  return typeof data?.detail === "string" ? data.detail : "Payment confirmation could not be verified";
}

function StatusBadge({ status }: { status: string }) {
  const tone =
    status.includes("paid") || status.includes("shipped")
      ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300"
      : status.includes("failed") || status.includes("cancelled") || status.includes("refunded")
        ? "border-red-200 bg-red-50 text-red-800 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300"
        : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300";
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${tone}`}>{status}</span>;
}

async function CheckoutContent({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ error?: string; paid?: string; cancel?: string; demo?: string; session_id?: string }>;
}) {
  const { orderId } = await params;
  const sp = await searchParams;
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-zinc-200 bg-white p-8 dark:border-zinc-800 dark:bg-zinc-900">
          <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">Log in required</h1>
          <p className="mt-2 text-sm text-zinc-500">Log in to view and pay for this order.</p>
          <Link href="/login" className="mt-4 inline-flex rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900">Log in</Link>
        </div>
      </main>
    );
  }

  let confirmError: string | null = null;
  if (sp.paid && sp.session_id) {
    confirmError = await confirmPaymentIfNeeded(orderId, token, sp.session_id);
  }
  const order = await getOrder(orderId, token);
  if (!order) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-zinc-200 bg-white p-8 dark:border-zinc-800 dark:bg-zinc-900">
          <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">Order not found</h1>
          <p className="mt-2 text-sm text-zinc-500">Log in and check your order ID.</p>
          <Link href="/orders" className="mt-4 inline-flex rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900">View orders</Link>
        </div>
      </main>
    );
  }

  const suborders = order.suborders ?? [];
  const paymentStatus = order.payment_status ?? "unpaid";
  const canPay = paymentStatus !== "paid" && paymentStatus !== "refunded" && order.status !== "cancelled";

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-sm font-medium text-zinc-500">Checkout</p>
        <h1 className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Order confirmation</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Order <span className="font-mono">{order.id}</span>
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <StatusBadge status={`order: ${order.status}`} />
          <StatusBadge status={`payment: ${paymentStatus}`} />
        </div>
        {sp.paid && !confirmError ? <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300">Payment return received. Status is reconciled from Stripe when possible.</p> : null}
        {confirmError ? <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300">Payment return received, but verification is pending: {confirmError}</p> : null}
        {sp.demo ? <p className="mt-4 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-800 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300">Demo checkout mode is active (Stripe not configured). No real payment was captured.</p> : null}
        {sp.cancel ? <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300">Payment was cancelled. You can try again.</p> : null}
        {sp.error ? <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300">{sp.error}</p> : null}
        {suborders.length > 1 ? (
          <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">Split into {suborders.length} seller shipments (suborders).</p>
        ) : null}
      </div>

      <div className="mt-6 space-y-4">
        {suborders.map((sub) => (
          <div key={sub.id} className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Seller {sub.seller_id}</h2>
                <p className="text-xs text-zinc-500">Suborder {sub.id} · {sub.status} · payment {sub.payment_status ?? "unpaid"}</p>
              </div>
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">${(sub.total_cents / 100).toFixed(2)}</p>
            </div>
            <div className="mt-4 divide-y divide-zinc-100 dark:divide-zinc-800">
              {sub.items.map((it) => (
                <div key={`${sub.id}-${it.product_id}-${it.name}`} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <div>
                    <p className="font-medium text-zinc-900 dark:text-zinc-100">{it.name}</p>
                    <p className="text-zinc-500">Qty {it.quantity} · ${(it.unit_price_cents / 100).toFixed(2)}</p>
                  </div>
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">${(it.line_total_cents / 100).toFixed(2)}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between"><span className="text-zinc-600 dark:text-zinc-400">Subtotal</span><span>${((order.subtotal_cents ?? order.total_cents) / 100).toFixed(2)}</span></div>
          <div className="flex items-center justify-between"><span className="text-zinc-600 dark:text-zinc-400">Shipping</span><span>${((order.shipping_cents ?? 0) / 100).toFixed(2)}</span></div>
          <div className="flex items-center justify-between"><span className="text-zinc-600 dark:text-zinc-400">Tax</span><span>${((order.tax_cents ?? 0) / 100).toFixed(2)}</span></div>
          <div className="flex items-center justify-between border-t border-zinc-100 pt-3 dark:border-zinc-800">
            <span className="font-medium text-zinc-900 dark:text-zinc-100">Total (server-validated)</span>
            <span className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">${(order.total_cents / 100).toFixed(2)}</span>
          </div>
        </div>
        <p className="mt-3 text-xs text-zinc-500">Totals are calculated server-side. Real payments are confirmed only by verified Stripe webhook or server-side Stripe session verification. Commission is calculated per seller suborder.</p>

        {canPay ? (
          <form action={async () => { "use server"; await startPayment(order.id); }} className="mt-5">
            <button type="submit" className="inline-flex w-full items-center justify-center rounded-xl bg-zinc-900 px-4 py-3 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300">
              Pay now
            </button>
          </form>
        ) : (
          <div className="mt-5 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
            {paymentStatus === "paid" ? "Payment confirmed for this order." : `This order is ${paymentStatus}.`}
          </div>
        )}
      </div>

      <div className="mt-6 flex gap-3">
        <Link href="/orders" className="rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-800 dark:border-zinc-700 dark:text-zinc-100">View orders</Link>
        <Link href="/products" className="rounded-xl border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-800 dark:border-zinc-700 dark:text-zinc-100">Continue shopping</Link>
      </div>
    </main>
  );
}

export default function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ error?: string; paid?: string; cancel?: string; demo?: string; session_id?: string }>;
}) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-3xl px-4 py-12"><div className="h-40 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" /></main>}>
      <CheckoutContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

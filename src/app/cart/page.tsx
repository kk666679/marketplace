import Link from "next/link";
import Image from "next/image";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { removeFromCart, updateCartQuantity } from "@/app/actions/cart";
import { placeOrder } from "@/app/actions/checkout";

type CartItem = {
  product_id: string;
  name: string;
  quantity: number;
  unit_price_cents: number;
  line_total_cents: number;
  image_url?: string;
  stock: number;
};

async function getCart(): Promise<{ items: CartItem[]; total_cents: number } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return null;
  const res = await fetch(`${process.env.API_URL ?? "http://localhost:8000"}/cart`, {
    headers: { Cookie: `access_token=${token}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  return res.json();
}

async function CartContent({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams;
  const cart = await getCart();

  if (!cart) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Your cart</h1>
        <div className="mt-6 rounded-2xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-zinc-600 dark:text-zinc-400">Log in to view and manage your cart.</p>
          <Link href="/login" className="mt-4 inline-flex rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900">
            Log in
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Your cart</h1>
          <p className="mt-1 text-sm text-zinc-500">{cart.items.length} item{cart.items.length === 1 ? "" : "s"}</p>
        </div>
        <Link href="/products" className="text-sm font-medium text-zinc-600 underline underline-offset-2 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100">
          Continue shopping
        </Link>
      </div>

      {sp.error ? (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300">
          {sp.error}
        </div>
      ) : null}

      {cart.items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center dark:border-zinc-700 dark:bg-zinc-900">
          <p className="text-zinc-600 dark:text-zinc-400">Your cart is empty.</p>
          <Link href="/products" className="mt-4 inline-flex rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900">
            Shop products
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-3">
            {cart.items.map((item) => (
              <div key={item.product_id} className="flex gap-4 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800">
                  {item.image_url ? <Image src={item.image_url} alt={item.name} fill sizes="96px" className="object-cover" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link href={`/products/${item.product_id}`} className="font-medium text-zinc-900 hover:underline dark:text-zinc-100">
                        {item.name}
                      </Link>
                      <p className="mt-1 text-sm text-zinc-500">${(item.unit_price_cents / 100).toFixed(2)} each</p>
                    </div>
                    <p className="font-semibold text-zinc-900 dark:text-zinc-100">${(item.line_total_cents / 100).toFixed(2)}</p>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <form action={async () => { "use server"; await updateCartQuantity(item.product_id, Math.max(1, item.quantity - 1)); }}>
                        <button type="submit" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 text-sm dark:border-zinc-700">−</button>
                      </form>
                      <span className="min-w-8 text-center text-sm text-zinc-700 dark:text-zinc-300">{item.quantity}</span>
                      <form action={async () => { "use server"; await updateCartQuantity(item.product_id, item.quantity + 1); }}>
                        <button type="submit" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 text-sm dark:border-zinc-700">+</button>
                      </form>
                      <span className="text-xs text-zinc-500">of {item.stock}</span>
                    </div>
                    <form action={async () => { "use server"; await removeFromCart(item.product_id); }}>
                      <button type="submit" className="text-sm font-medium text-red-600 hover:text-red-700">Remove</button>
                    </form>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <aside className="h-fit rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Order summary</h2>
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="text-zinc-600 dark:text-zinc-400">Subtotal</span>
              <span className="font-medium text-zinc-900 dark:text-zinc-100">${(cart.total_cents / 100).toFixed(2)}</span>
            </div>
            <p className="mt-3 text-xs text-zinc-500">Shipping/taxes calculated at checkout. Totals are validated server-side; stock is checked before order creation. The default saved address is attached to the order.</p>
            <form action={placeOrder} className="mt-5">
              <button type="submit" className="inline-flex w-full items-center justify-center rounded-xl bg-zinc-900 px-4 py-3 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300">
                Place order
              </button>
            </form>
            <Link href="/account" className="mt-3 inline-flex w-full items-center justify-center rounded-xl border border-zinc-300 px-4 py-3 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800">
              Manage addresses
            </Link>
          </aside>
        </div>
      )}
    </main>
  );
}

function CartSkeleton() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="h-8 w-40 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
      <div className="mt-6 space-y-3">
        <div className="h-32 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />
        <div className="h-32 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />
      </div>
    </main>
  );
}

export default function CartPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return (
    <Suspense fallback={<CartSkeleton />}>
      <CartContent searchParams={searchParams} />
    </Suspense>
  );
}

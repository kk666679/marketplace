import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Panel, StatusBadge, PageHeader } from "@/components/dashboard/panel";
import { StatCard, StatsGrid } from "@/components/dashboard/stat-card";

const API = process.env.API_URL ?? "http://localhost:8000";
type Me = { id: string; email: string; role: string };

async function authedFetch(path: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return null;
  const res = await fetch(`${API}${path}`, { headers: { Cookie: `access_token=${token}` }, cache: "no-store" });
  if (!res.ok) return null;
  return res.json();
}

async function logoutAction() {
  "use server";
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  await fetch(`${API}/auth/logout`, { method: "POST", headers: token ? { Cookie: `access_token=${token}` } : {}, cache: "no-store" });
  cookieStore.delete("access_token");
  redirect("/");
}

async function AccountContent() {
  const me = (await authedFetch("/me")) as Me | null;

  if (!me) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-2xl dark:bg-blue-950/30">👤</div>
          <h1 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">My Account</h1>
          <p className="mt-2 text-sm text-zinc-500">Sign in to manage your orders, addresses, wishlist, and notifications.</p>
          <Link href="/login" className="dash-btn-primary mt-5 w-full">Sign in</Link>
        </div>
      </div>
    );
  }

  const [ordersData, wishData, notifData, addrData] = await Promise.all([
    authedFetch("/orders"),
    authedFetch("/me/wishlist"),
    authedFetch("/me/notifications"),
    authedFetch("/me/addresses"),
  ]);

  const orders = (ordersData?.orders ?? []) as { id: string; status: string; total_cents: number }[];
  const wishlist = (wishData?.items ?? []) as unknown[];
  const notifications = (notifData?.notifications ?? []) as { read: boolean }[];
  const unread = notifications.filter((n) => !n.read).length;
  const addresses = (addrData?.addresses ?? []) as unknown[];
  const totalSpent = orders.filter((o: { status: string; total_cents: number }) => o.status !== "cancelled").reduce((s, o: { total_cents: number }) => s + o.total_cents, 0);

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        eyebrow="Account"
        title="My Account"
        actions={
          <form action={logoutAction}>
            <button type="submit" className="dash-btn-ghost text-xs">Sign out</button>
          </form>
        }
      />

      {/* Profile card */}
      <Panel>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 text-2xl dark:from-blue-950/40 dark:to-indigo-950/40">
            👤
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-zinc-900 dark:text-zinc-100">{me.email}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <StatusBadge status={me.role} />
              <span className="font-mono text-xs text-zinc-400">{me.id.slice(0, 20)}</span>
            </div>
          </div>
        </div>
        {(me.role === "seller" || me.role === "admin") && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            {(me.role === "seller" || me.role === "admin") && (
              <Link href="/seller" className="inline-flex items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 transition-colors hover:bg-violet-100 dark:border-violet-900/40 dark:bg-violet-950/20 dark:text-violet-300">
                🏪 Seller Portal →
              </Link>
            )}
            {me.role === "admin" && (
              <Link href="/admin" className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300">
                🔐 Admin Panel →
              </Link>
            )}
          </div>
        )}
      </Panel>

      {/* Stats */}
      <StatsGrid cols={4}>
        <StatCard label="Orders" value={orders.length} variant="blue" />
        <StatCard label="Total Spent" value={`$${(totalSpent / 100).toFixed(2)}`} variant="green" />
        <StatCard label="Wishlist" value={wishlist.length} variant="violet" />
        <StatCard label="Unread" value={unread} variant={unread > 0 ? "amber" : "default"} />
      </StatsGrid>

      {/* Quick nav tiles */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { href: "/account/orders", icon: "📦", label: "Orders", desc: `${orders.length} total orders`, color: "blue" },
          { href: "/account/addresses", icon: "📍", label: "Addresses", desc: `${addresses.length} saved`, color: "emerald" },
          { href: "/account/wishlist", icon: "❤️", label: "Wishlist", desc: `${wishlist.length} items`, color: "rose" },
          { href: "/account/notifications", icon: "🔔", label: "Notifications", desc: `${unread} unread`, color: "amber" },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm transition-all hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-50 text-xl transition-transform group-hover:scale-110 dark:bg-zinc-800">
              {item.icon}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{item.label}</p>
              <p className="truncate text-xs text-zinc-500">{item.desc}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="skeleton h-32 w-full" />)}</div>}>
      <AccountContent />
    </Suspense>
  );
}

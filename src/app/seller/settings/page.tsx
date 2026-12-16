import { Suspense } from "react";
import { cookies } from "next/headers";
import { Panel, StatusBadge } from "@/components/dashboard/panel";

const API = process.env.API_URL ?? "http://localhost:8000";

async function getSellerInfo() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return null;
  try {
    const res = await fetch(`${API}/seller/dashboard`, { headers: { Cookie: `access_token=${token}` }, cache: "no-store" });
    if (!res.ok) return null;
    const data = await res.json();
    return data.seller as { id: string; email: string; display_name: string; onboarding_status: string };
  } catch { return null; }
}

async function SettingsContent() {
  const seller = await getSellerInfo();
  if (!seller) return <p className="text-sm text-zinc-500">Sign in to view settings.</p>;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">Store</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Settings</h2>
        <p className="mt-1 text-sm text-zinc-500">Store profile and seller integration details.</p>
      </div>

      <Panel title="Store Profile" description="Account details used for your seller workspace">
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { label: "Display name", value: seller.display_name },
            { label: "Email", value: seller.email },
            { label: "Seller ID", value: seller.id, mono: true },
            { label: "Payout onboarding", value: seller.onboarding_status.replace(/_/g, " ") },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-950/40">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{item.label}</p>
              <p className={`mt-2 text-sm font-medium text-zinc-900 dark:text-zinc-100 ${item.mono ? "font-mono text-xs break-all" : ""}`}>{item.value}</p>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <StatusBadge status={seller.onboarding_status} />
        </div>
      </Panel>

      <Panel title="Seller API Reference" description="Endpoints used by seller workflows">
        <div className="space-y-2 text-xs">
          {[
            { method: "GET", path: "/seller/dashboard", desc: "Dashboard stats, products, and recent orders" },
            { method: "GET", path: "/seller/orders", desc: "List seller suborders" },
            { method: "POST", path: "/seller/products", desc: "Create a product listing" },
            { method: "PATCH", path: "/seller/products/{id}", desc: "Update a product listing" },
            { method: "POST", path: "/orders/{parent_id}/suborders/{id}/status", desc: "Update fulfillment status" },
            { method: "POST", path: "/connect/onboard", desc: "Start Stripe Connect onboarding" },
          ].map((ep) => (
            <div key={ep.method + ep.path} className="flex flex-wrap items-start gap-2 border-b border-zinc-100 py-2 last:border-0 dark:border-zinc-800">
              <span className={`shrink-0 rounded px-1.5 py-0.5 font-mono font-bold ${ep.method === "GET" ? "bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300" : ep.method === "PATCH" ? "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"}`}>
                {ep.method}
              </span>
              <code className="font-mono text-zinc-700 dark:text-zinc-300">{ep.path}</code>
              <span className="text-zinc-500">{ep.desc}</span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

export default function SellerSettingsPage() {
  return (
    <Suspense fallback={<div className="h-48 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />}>
      <SettingsContent />
    </Suspense>
  );
}

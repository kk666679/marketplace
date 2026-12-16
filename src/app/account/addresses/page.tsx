import { Suspense } from "react";
import { cookies } from "next/headers";
import { deleteAddress, saveAddress } from "@/app/actions/account";
import { Panel, EmptyState, PageHeader } from "@/components/dashboard/panel";

type Address = { id: number; name: string; line1: string; line2: string; city: string; state: string; postal_code: string; country: string; is_default: boolean };

async function getAddresses() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return null;
  const res = await fetch(`${process.env.API_URL ?? "http://localhost:8000"}/me/addresses`, {
    headers: { Cookie: `access_token=${token}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  return ((await res.json()).addresses ?? []) as Address[];
}

async function AddressesContent() {
  const addresses = await getAddresses();
  if (!addresses) return <p className="text-sm text-zinc-500">Sign in to manage addresses.</p>;

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader eyebrow="Account" title="Shipping Addresses" description={`${addresses.length} saved address${addresses.length !== 1 ? "es" : ""}`} />

      {addresses.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {addresses.map((a) => (
            <div key={a.id} className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 text-sm">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-zinc-900 dark:text-zinc-100">{a.name}</p>
                    {a.is_default && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-zinc-500">{a.line1}{a.line2 ? `, ${a.line2}` : ""}</p>
                  <p className="text-zinc-500">{a.city}{a.state ? `, ${a.state}` : ""} {a.postal_code}</p>
                  <p className="text-zinc-400">{a.country}</p>
                </div>
                <form action={async () => { "use server"; await deleteAddress(a.id); }}>
                  <button type="submit" className="shrink-0 text-xs font-medium text-red-500 hover:text-red-700">Remove</button>
                </form>
              </div>
            </div>
          ))}
        </div>
      )}

      {addresses.length === 0 && (
        <Panel><EmptyState message="No addresses saved yet." icon="📍" /></Panel>
      )}

      <Panel title="Add New Address" description="Default address is used at checkout">
        <form action={async (fd) => { "use server"; await saveAddress(fd); }} className="grid gap-3 sm:grid-cols-2">
          <input name="name" placeholder="Full name *" required className="dash-input sm:col-span-2" />
          <input name="line1" placeholder="Address line 1 *" required className="dash-input sm:col-span-2" />
          <input name="line2" placeholder="Address line 2 (optional)" className="dash-input sm:col-span-2" />
          <input name="city" placeholder="City *" required className="dash-input" />
          <input name="state" placeholder="State / Province" className="dash-input" />
          <input name="postal_code" placeholder="Postal code *" required className="dash-input" />
          <input name="country" placeholder="Country" defaultValue="US" className="dash-input" />
          <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300 sm:col-span-2">
            <input type="checkbox" name="is_default" defaultChecked className="rounded" />
            Set as default address
          </label>
          <button type="submit" className="dash-btn-primary sm:col-span-2">Save address</button>
        </form>
      </Panel>
    </div>
  );
}

export default function AccountAddressesPage() {
  return (
    <Suspense fallback={<div className="skeleton h-64 w-full" />}>
      <AddressesContent />
    </Suspense>
  );
}

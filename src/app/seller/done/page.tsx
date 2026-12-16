import Link from "next/link";

export default function SellerDonePage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Stripe onboarding submitted</h1>
        <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">Return to the seller dashboard to check onboarding status. Stripe may take a moment to update account capabilities.</p>
        <Link href="/seller" className="mt-6 inline-flex rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900">Go to seller dashboard</Link>
      </div>
    </main>
  );
}

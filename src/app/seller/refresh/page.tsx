import Link from "next/link";

export default function SellerRefreshPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">Continue Stripe onboarding</h1>
        <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">The onboarding link expired or needs to be restarted. Go back to the seller dashboard and try again.</p>
        <Link href="/seller" className="mt-6 inline-flex rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white dark:bg-zinc-100 dark:text-zinc-900">Back to seller dashboard</Link>
      </div>
    </main>
  );
}

import Link from "next/link";

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-white px-4 pb-16 pt-14 dark:bg-zinc-950 sm:px-6 sm:pt-20">
      {/* Ambient gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% -10%, rgba(99,102,241,.10) 0%, transparent 70%)",
        }}
      />

      <div className="mx-auto max-w-3xl text-center">
        {/* Eyebrow */}
        <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-600 dark:border-zinc-700/60 dark:bg-zinc-900 dark:text-zinc-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Free shipping on orders over $50
        </span>

        <h1 className="mt-2 text-[2rem] font-semibold leading-tight tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-5xl">
          Tech gear, found in{" "}
          <span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent dark:from-blue-400 dark:to-violet-400">
            seconds
          </span>
        </h1>

        <p className="mx-auto mt-4 max-w-xl text-base text-zinc-500 dark:text-zinc-400 sm:text-lg">
          Audio, peripherals, and accessories from independent sellers—curated by AI, bought by you.
        </p>

        {/* Primary CTA — singular, above the fold */}
        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/products"
            className="w-full rounded-xl bg-zinc-900 px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-zinc-700 sm:w-auto dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            Shop all products
          </Link>
          <Link
            href="/#assistant"
            className="w-full rounded-xl border border-zinc-200 bg-white px-8 py-3 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 sm:w-auto dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Ask the AI assistant ↓
          </Link>
        </div>
      </div>
    </section>
  );
}

import Link from "next/link";
import { CartIndicator } from "./cart-indicator";
import { HeaderRoleLinks } from "./header-role-links";

const NAV = [
  { href: "/products", label: "All products" },
  { href: "/categories/office", label: "Office" },
  { href: "/categories/wearables", label: "Wearables" },
  { href: "/categories/peripherals", label: "Peripherals" },
  { href: "/categories/photography", label: "Photography" },
  { href: "/categories/smart_home", label: "Smart home" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/70 bg-white/95 backdrop-blur-xl dark:border-white/[0.08] dark:bg-zinc-950/95">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
        <div className="flex min-h-[68px] items-center gap-4 sm:gap-8">
          {/* Logo */}
          <Link href="/" className="flex shrink-0 items-center gap-2.5 font-semibold" aria-label="AI Marketplace home">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-950 text-xs font-bold tracking-tight text-lime-300 dark:bg-lime-300 dark:text-zinc-950">
              AI
            </span>
            <span className="text-[15px] tracking-[-.03em] text-zinc-950 dark:text-white sm:text-base">
              Market<span className="font-normal text-zinc-500 dark:text-zinc-400">place</span>
            </span>
          </Link>

          {/* Search — desktop */}
          <form action="/search" className="hidden min-w-0 flex-1 md:block">
            <label className="flex h-11 max-w-2xl items-center gap-3 rounded-full border border-zinc-200 bg-zinc-50 px-4 transition-colors focus-within:border-zinc-400 focus-within:bg-white dark:border-zinc-700 dark:bg-zinc-900 dark:focus-within:border-zinc-500">
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-zinc-400" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <circle cx="11" cy="11" r="6.5" />
                <path strokeLinecap="round" d="m16.25 16.25 4 4" />
              </svg>
              <input
                type="search"
                name="q"
                placeholder="Search products, makers and more"
                aria-label="Search products"
                className="min-w-0 flex-1 bg-transparent text-sm text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-white"
              />
              <button type="submit" className="text-xs font-semibold text-zinc-500 transition-colors hover:text-zinc-950 dark:hover:text-white">
                Search
              </button>
            </label>
          </form>

          {/* Right actions */}
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            <Link
              href="/orders"
              className="hidden rounded-full px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white lg:inline-flex"
            >
              Orders
            </Link>

            {/* Role-aware links rendered client-side to avoid blocking prerender */}
            <HeaderRoleLinks />

            <Link
              href="/account"
              aria-label="Account"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <circle cx="12" cy="8" r="3.25" />
                <path strokeLinecap="round" d="M5.5 20a6.5 6.5 0 0 1 13 0" />
              </svg>
            </Link>

            <CartIndicator />
          </div>
        </div>

        {/* Category nav + sell CTA */}
        <div className="flex items-center justify-between gap-5 border-t border-zinc-100 py-2.5 dark:border-zinc-800 md:gap-8">
          <nav aria-label="Shop categories" className="-mx-1 flex min-w-0 items-center gap-1 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none]">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="shrink-0 rounded-full px-3 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white sm:text-sm"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <Link
            href="/seller"
            className="hidden shrink-0 text-xs font-semibold text-zinc-600 transition-colors hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white sm:inline"
          >
            Sell with us <span aria-hidden="true">↗</span>
          </Link>
        </div>

        {/* Search — mobile */}
        <form action="/search" className="pb-3 md:hidden">
          <label className="flex h-10 items-center gap-2.5 rounded-full border border-zinc-200 bg-zinc-50 px-3.5 dark:border-zinc-700 dark:bg-zinc-900">
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-zinc-400" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="11" cy="11" r="6.5" />
              <path strokeLinecap="round" d="m16.25 16.25 4 4" />
            </svg>
            <input
              type="search"
              name="q"
              placeholder="Search the marketplace"
              aria-label="Search products"
              className="min-w-0 flex-1 bg-transparent text-sm text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-white"
            />
            <button type="submit" className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">Go</button>
          </label>
        </form>
      </div>
    </header>
  );
}

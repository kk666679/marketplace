import Link from "next/link";

const FOOTER_LINKS = [
  {
    title: "Discover",
    links: [
      { href: "/products", label: "All products" },
      { href: "/categories/office", label: "Office" },
      { href: "/categories/wearables", label: "Wearables" },
      { href: "/categories/photography", label: "Photography" },
    ],
  },
  {
    title: "Your marketplace",
    links: [
      { href: "/account", label: "Your account" },
      { href: "/orders", label: "Order history" },
      { href: "/cart", label: "Shopping cart" },
      { href: "/seller", label: "Sell with us" },
    ],
  },
  {
    title: "Need a hand?",
    links: [
      { href: "/search", label: "Search the catalog" },
      { href: "/assistant", label: "AI shopping assistant" },
      { href: "/categories/peripherals", label: "Shop peripherals" },
      { href: "/categories/smart_home", label: "Shop smart home" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="bg-zinc-950 px-4 pb-24 pt-12 text-white dark:bg-black md:pb-10 sm:px-6 sm:pt-16">
      <div className="mx-auto max-w-[1400px]">
        <div className="grid gap-10 border-b border-white/10 pb-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:gap-8">
          <div className="max-w-sm">
            <Link href="/" className="inline-flex items-center gap-2.5" aria-label="AI Marketplace home">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-lime-300 text-xs font-bold tracking-tight text-zinc-950">
                AI
              </span>
              <span className="text-base font-semibold tracking-tight">
                Market<span className="font-normal text-white/55">place</span>
              </span>
            </Link>
            <p className="mt-4 text-sm leading-6 text-white/55">
              Thoughtful tech from independent sellers, with a little help finding the right fit.
            </p>
          </div>

          {FOOTER_LINKS.map((group) => (
            <div key={group.title}>
              <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-white/85">
                {group.title}
              </h2>
              <ul className="mt-4 space-y-3">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-white/55 transition-colors hover:text-lime-300"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2 pt-5 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 AI Marketplace. Made for better finds.</p>
          <p>Shop thoughtfully. Buy confidently.</p>
        </div>
      </div>
    </footer>
  );
}

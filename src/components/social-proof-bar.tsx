const BENEFITS = [
  {
    title: "Secure checkout",
    detail: "Protected payment flow",
    icon: "M12 3 5 6v5c0 4.7 3 8 7 10 4-2 7-5.3 7-10V6l-7-3Z M9 12l2 2 4-4",
  },
  {
    title: "Independent sellers",
    detail: "More character, less clutter",
    icon: "M3 10h18l-1.5 10h-15L3 10Z M5 10l2-6h10l2 6 M9 14h6",
  },
  {
    title: "AI shopping help",
    detail: "Compare around what matters",
    icon: "M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2.1 2.1 M16.3 16.3l2.1 2.1 M18.4 5.6l-2.1 2.1 M7.7 16.3l-2.1 2.1 M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  },
  {
    title: "Order visibility",
    detail: "Keep your purchases in view",
    icon: "M7 3h10v18l-5-3-5 3V3Z M9.5 8h5 M9.5 11h5",
  },
];

export function SocialProofBar() {
  return (
    <section
      aria-label="Marketplace benefits"
      className="border-y border-zinc-200/80 bg-white px-4 py-6 dark:border-white/[0.08] dark:bg-zinc-900 sm:px-6 sm:py-7"
    >
      <div className="mx-auto grid max-w-[1400px] grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 sm:gap-6">
        {BENEFITS.map((benefit) => (
          <div key={benefit.title} className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f0f2eb] text-zinc-800 dark:bg-zinc-800 dark:text-lime-300">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={benefit.icon} />
              </svg>
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-zinc-900 dark:text-zinc-100 sm:text-sm">
                {benefit.title}
              </span>
              <span className="mt-0.5 block text-[11px] text-zinc-500 dark:text-zinc-400 sm:text-xs">
                {benefit.detail}
              </span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

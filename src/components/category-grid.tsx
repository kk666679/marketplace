import Image from "next/image";
import Link from "next/link";

const CATEGORIES = [
  {
    handle: "office",
    label: "Office",
    detail: "Make the everyday work",
    image: "photo-1498050108023-c5249f4df085",
    alt: "Laptop and desk in a light-filled workspace",
  },
  {
    handle: "wearables",
    label: "Wearables",
    detail: "Tech that moves with you",
    image: "photo-1523275335684-37898b6baf30",
    alt: "Minimalist wristwatch",
  },
  {
    handle: "peripherals",
    label: "Peripherals",
    detail: "The details make the desk",
    image: "photo-1587829741301-dc798b83add3",
    alt: "Mechanical keyboard",
  },
  {
    handle: "photography",
    label: "Photography",
    detail: "Bring a new point of view",
    image: "photo-1516035069371-29a1b244cc32",
    alt: "Camera for creative projects",
  },
  {
    handle: "smart_home",
    label: "Smart home",
    detail: "A little more in sync",
    image: "photo-1558008258-3256797b43f3",
    alt: "Modern smart home device",
  },
];

export function CategoryGrid() {
  return (
    <section id="categories" className="bg-[#f5f3ee] px-4 pb-14 pt-5 dark:bg-zinc-950 sm:px-6 sm:pb-20">
      <div className="mx-auto max-w-[1400px]">
        <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500 dark:text-zinc-400">
              Find your next favorite
            </p>
            <h2 className="mt-2 text-2xl font-medium tracking-tight text-zinc-950 dark:text-white sm:text-3xl">
              Shop the edit
            </h2>
          </div>
          <Link
            href="/products"
            className="mb-1 shrink-0 text-sm font-medium text-zinc-700 underline decoration-zinc-300 underline-offset-4 transition-colors hover:text-zinc-950 dark:text-zinc-300 dark:decoration-zinc-600 dark:hover:text-white"
          >
            View all products <span aria-hidden="true">↗</span>
          </Link>
        </div>

        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-5">
          {CATEGORIES.map((category) => (
            <Link
              key={category.handle}
              href={`/categories/${category.handle}`}
              className="group relative isolate aspect-[1.05/1] min-w-[72vw] snap-start overflow-hidden rounded-2xl bg-zinc-300 shadow-sm transition-transform duration-300 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-900 sm:min-w-0 sm:rounded-3xl"
            >
              <Image
                src={`https://images.unsplash.com/${category.image}?auto=format&fit=crop&w=720&q=80`}
                alt={category.alt}
                fill
                sizes="(max-width: 640px) 72vw, (max-width: 1024px) 33vw, 20vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent"
              />
              <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 text-white sm:p-5">
                <span>
                  <span className="block text-lg font-medium tracking-tight sm:text-xl">
                    {category.label}
                  </span>
                  <span className="mt-1 block text-xs text-white/75 sm:text-sm">
                    {category.detail}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="mb-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/45 bg-white/10 text-lg backdrop-blur transition-colors group-hover:bg-white group-hover:text-zinc-950"
                >
                  ↗
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

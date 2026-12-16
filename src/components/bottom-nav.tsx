"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/", label: "Home", match: (p: string) => p === "/", icon: (<svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M3 10.5 12 3l9 7.5" /><path strokeLinecap="round" strokeLinejoin="round" d="M5.25 9.75V21h13.5V9.75" /></svg>) },
  { href: "/products", label: "Shop", match: (p: string) => p.startsWith("/products") || p.startsWith("/categories"), icon: (<svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M3 6h18l-1.5 9.75a1.5 1.5 0 0 1-1.485 1.25H7.985A1.5 1.5 0 0 1 6.5 15.75L5.25 4.5 3 3" /><path strokeLinecap="round" strokeLinejoin="round" d="M9 20.25a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm8.25 0a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Z" /></svg>) },
  { href: "/cart", label: "Cart", match: (p: string) => p.startsWith("/cart"), icon: (<svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25h9.548a1.5 1.5 0 0 0 1.463-1.154l1.264-5.127A.75.75 0 0 0 19.046 7H5.106m2.394 7.25L5.106 5.272M7.5 14.25 5.106 5.272M7.5 14.25l-.83 2.49m0 0a1.125 1.125 0 1 0 0 2.25 1.125 1.125 0 0 0 0-2.25Zm10.5 0a1.125 1.125 0 1 0 0 2.25 1.125 1.125 0 0 0 0-2.25Z" /></svg>) },
  { href: "/orders", label: "Orders", match: (p: string) => p.startsWith("/orders") || p.startsWith("/checkout"), icon: (<svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6M7.5 3.75h9A2.25 2.25 0 0 1 18.75 6v14.25l-2.25-1.5-2.25 1.5-2.25-1.5-2.25 1.5L7.5 20.25 5.25 21.75V6A2.25 2.25 0 0 1 7.5 3.75Z" /></svg>) },
  { href: "/account", label: "Account", match: (p: string) => p.startsWith("/login") || p.startsWith("/seller") || p.startsWith("/account") || p.startsWith("/admin"), icon: (<svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 7.5a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 20.25a7.5 7.5 0 0 1 15 0" /></svg>) },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Bottom navigation" className="fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(env(safe-area-inset-bottom),12px)] pt-2 md:hidden">
      <div className="mx-auto flex w-full max-w-md items-center justify-between gap-1 rounded-2xl border border-zinc-200/80 bg-white/92 px-2 py-1.5 shadow-lg shadow-black/10 backdrop-blur-xl dark:border-white/[0.08] dark:bg-zinc-900/92 dark:shadow-black/40">
        {items.map((item) => {
          const active = item.match(pathname);
          return (
            <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1.5 py-2 text-[10px] font-medium transition-all duration-200 sm:px-3 ${active ? "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400" : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-500 dark:hover:text-zinc-300"}`}>
              {item.icon}
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

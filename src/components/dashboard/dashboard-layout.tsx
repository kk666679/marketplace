"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode, useState } from "react";

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  exact?: boolean;
}

interface Props {
  children: ReactNode;
  nav: NavItem[];
  title: string;
  subtitle?: string;
  badge?: string;
  badgeVariant?: "admin" | "seller" | "buyer";
  actions?: ReactNode;
}

const badgeStyles = {
  admin: "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300",
  seller: "bg-violet-100 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300",
  buyer: "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
};

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact || href.split("/").length <= 2) return pathname === href;
  return pathname === href || pathname.startsWith(href + "/");
}

export function DashboardLayout({ children, nav, title, subtitle, badge, badgeVariant = "buyer", actions }: Props) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLink = (item: NavItem, mobile = false) => {
    const active = isActive(pathname, item.href, item.exact);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setMobileOpen(false)}
        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
          active
            ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
            : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100"
        } ${mobile ? "" : ""}`}
        aria-current={active ? "page" : undefined}
      >
        <span className="w-5 text-center text-base leading-none">{item.icon}</span>
        <span className="truncate">{item.label}</span>
      </Link>
    );
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 sm:px-6">
      <div className="flex gap-6 lg:gap-8">
        {/* Desktop sidebar */}
        <aside className="hidden w-60 shrink-0 py-8 lg:block xl:w-64">
          <div className="sticky top-24 rounded-2xl border border-zinc-200/80 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900/70">
            <div className="mb-4 border-b border-zinc-100 px-2 pb-4 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">{title}</span>
                {badge && (
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${badgeStyles[badgeVariant]}`}>
                    {badge}
                  </span>
                )}
              </div>
              {subtitle && <p className="mt-1 text-xs text-zinc-500">{subtitle}</p>}
            </div>
            <nav className="space-y-1">{nav.map((item) => navLink(item))}</nav>
          </div>
        </aside>

        {/* Main */}
        <div className="min-w-0 flex-1 py-6 sm:py-8">
          {/* Mobile header */}
          <div className="mb-5 lg:hidden">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="truncate text-base font-semibold text-zinc-900 dark:text-zinc-100">{title}</h1>
                  {badge && (
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${badgeStyles[badgeVariant]}`}>
                      {badge}
                    </span>
                  )}
                </div>
                {subtitle && <p className="text-xs text-zinc-500">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen((v) => !v)}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-200 text-zinc-700 dark:border-zinc-700 dark:text-zinc-300"
                aria-label="Toggle navigation"
                aria-expanded={mobileOpen}
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
                  {mobileOpen ? <path strokeLinecap="round" d="M6 6l12 12M18 6 6 18" /> : <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />}
                </svg>
              </button>
            </div>
            {mobileOpen && (
              <nav className="mt-3 space-y-1 rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
                {nav.map((item) => navLink(item, true))}
              </nav>
            )}
            {!mobileOpen && (
              <nav className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {nav.map((item) => {
                  const active = isActive(pathname, item.href, item.exact);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                          : "border-zinc-200 text-zinc-600 dark:border-zinc-700 dark:text-zinc-400"
                      }`}
                    >
                      <span>{item.icon}</span>
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>

          {/* Desktop actions */}
          {actions && (
            <div className="mb-5 hidden items-center justify-between gap-4 lg:flex">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">{badge ?? "Dashboard"}</p>
                <p className="mt-1 text-sm text-zinc-500">{subtitle ?? title}</p>
              </div>
              <div className="flex items-center gap-2">{actions}</div>
            </div>
          )}

          {children}
        </div>
      </div>
    </div>
  );
}

import { ReactNode } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import Link from "next/link";

const NAV = [
  { href: "/account", label: "Overview", icon: "◈", exact: true },
  { href: "/account/profile", label: "Profile", icon: "◉" },
  { href: "/account/orders", label: "Orders", icon: "▣" },
  { href: "/account/addresses", label: "Addresses", icon: "⌖" },
  { href: "/account/wishlist", label: "Wishlist", icon: "♡" },
  { href: "/account/notifications", label: "Notifications", icon: "◔" },
];

export default function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardLayout
      nav={NAV}
      title="My Account"
      badge="Buyer"
      badgeVariant="buyer"
      subtitle="Profile, orders & preferences"
      actions={
        <Link
          href="/products"
          className="inline-flex items-center rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
        >
          Continue shopping
        </Link>
      }
    >
      {children}
    </DashboardLayout>
  );
}

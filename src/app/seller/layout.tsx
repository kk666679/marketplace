import { ReactNode } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import Link from "next/link";

const NAV = [
  { href: "/seller", label: "Overview", icon: "◈", exact: true },
  { href: "/seller/products", label: "Products", icon: "◧" },
  { href: "/seller/orders", label: "Orders", icon: "▣" },
  { href: "/seller/analytics", label: "Analytics", icon: "◔" },
  { href: "/seller/payouts", label: "Payouts", icon: "⇄" },
  { href: "/seller/settings", label: "Settings", icon: "⚙" },
];

export default function SellerLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardLayout
      nav={NAV}
      title="Seller Center"
      badge="Seller"
      badgeVariant="seller"
      subtitle="Catalog, orders & payouts"
      actions={
        <Link
          href="/products"
          className="inline-flex items-center rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
        >
          View storefront
        </Link>
      }
    >
      {children}
    </DashboardLayout>
  );
}

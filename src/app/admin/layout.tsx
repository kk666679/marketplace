import { ReactNode } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import Link from "next/link";

const NAV = [
  { href: "/admin", label: "Overview", icon: "◈", exact: true },
  { href: "/admin/orders", label: "Orders", icon: "▣" },
  { href: "/admin/products", label: "Products", icon: "◧" },
  { href: "/admin/users", label: "Customers", icon: "◉" },
  { href: "/admin/payouts", label: "Payouts", icon: "⇄" },
  { href: "/admin/refunds", label: "Refunds", icon: "↩" },
  { href: "/admin/settings", label: "Settings", icon: "⚙" },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardLayout
      nav={NAV}
      title="Admin Console"
      badge="Admin"
      badgeVariant="admin"
      subtitle="Marketplace operations & controls"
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

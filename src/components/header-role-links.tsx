"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function HeaderRoleLinks() {
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setRole(d?.role ?? null))
      .catch(() => setRole(null));
  }, []);

  if (!role || role === "buyer") return null;

  return (
    <>
      {(role === "seller" || role === "admin") && (
        <Link
          href="/seller"
          className="hidden rounded-full px-3 py-2 text-sm font-medium text-violet-600 transition-colors hover:bg-violet-50 hover:text-violet-900 dark:text-violet-400 dark:hover:bg-violet-950/30 dark:hover:text-violet-200 lg:inline-flex"
        >
          Seller
        </Link>
      )}
      {role === "admin" && (
        <Link
          href="/admin"
          className="hidden rounded-full px-3 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 hover:text-red-900 dark:text-red-400 dark:hover:bg-red-950/30 dark:hover:text-red-200 lg:inline-flex"
        >
          Admin
        </Link>
      )}
    </>
  );
}

import { ReactNode } from "react";

type Variant = "default" | "accent" | "green" | "amber" | "red" | "blue" | "violet";

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  variant?: Variant;
  trend?: "up" | "down" | "neutral";
  trendValue?: string;
  icon?: ReactNode;
  /** @deprecated use variant instead */
  accent?: boolean;
}

const variantCls: Record<Variant, { card: string; value: string; icon: string }> = {
  default: {
    card: "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900",
    value: "text-zinc-900 dark:text-zinc-100",
    icon: "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400",
  },
  accent: {
    card: "border-indigo-200/60 bg-gradient-to-br from-indigo-50 to-white dark:border-indigo-900/30 dark:from-indigo-950/20 dark:to-zinc-900",
    value: "text-indigo-700 dark:text-indigo-300",
    icon: "bg-indigo-100 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400",
  },
  green: {
    card: "border-emerald-200/60 bg-gradient-to-br from-emerald-50 to-white dark:border-emerald-900/30 dark:from-emerald-950/20 dark:to-zinc-900",
    value: "text-emerald-700 dark:text-emerald-300",
    icon: "bg-emerald-100 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400",
  },
  amber: {
    card: "border-amber-200/60 bg-gradient-to-br from-amber-50 to-white dark:border-amber-900/30 dark:from-amber-950/20 dark:to-zinc-900",
    value: "text-amber-700 dark:text-amber-300",
    icon: "bg-amber-100 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400",
  },
  red: {
    card: "border-red-200/60 bg-gradient-to-br from-red-50 to-white dark:border-red-900/30 dark:from-red-950/20 dark:to-zinc-900",
    value: "text-red-700 dark:text-red-300",
    icon: "bg-red-100 text-red-600 dark:bg-red-950/40 dark:text-red-400",
  },
  blue: {
    card: "border-blue-200/60 bg-gradient-to-br from-blue-50 to-white dark:border-blue-900/30 dark:from-blue-950/20 dark:to-zinc-900",
    value: "text-blue-700 dark:text-blue-300",
    icon: "bg-blue-100 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400",
  },
  violet: {
    card: "border-violet-200/60 bg-gradient-to-br from-violet-50 to-white dark:border-violet-900/30 dark:from-violet-950/20 dark:to-zinc-900",
    value: "text-violet-700 dark:text-violet-300",
    icon: "bg-violet-100 text-violet-600 dark:bg-violet-950/40 dark:text-violet-400",
  },
};

export function StatCard({ label, value, sub, variant = "default", trend, trendValue, icon, accent }: StatCardProps) {
  const resolved: Variant = accent ? "accent" : variant;
  const cls = variantCls[resolved];
  return (
    <div className={`rounded-2xl border p-5 shadow-sm transition-shadow hover:shadow-md ${cls.card}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{label}</p>
        {icon && (
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm ${cls.icon}`}>
            {icon}
          </div>
        )}
      </div>
      <p className={`mt-2 text-2xl font-bold tracking-tight tabular-nums ${cls.value}`}>{value}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        {trend === "up" && trendValue && (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400">
            ▲ {trendValue}
          </span>
        )}
        {trend === "down" && trendValue && (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-red-50 px-1.5 py-0.5 text-[11px] font-semibold text-red-600 dark:bg-red-950/30 dark:text-red-400">
            ▼ {trendValue}
          </span>
        )}
        {trend === "neutral" && trendValue && (
          <span className="rounded-full bg-zinc-100 px-1.5 py-0.5 text-[11px] font-semibold text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
            {trendValue}
          </span>
        )}
        {sub && <p className="text-xs text-zinc-400">{sub}</p>}
      </div>
    </div>
  );
}

export function StatsGrid({ children, cols = 4 }: { children: React.ReactNode; cols?: 2 | 3 | 4 | 5 }) {
  const colCls: Record<number, string> = {
    2: "grid gap-4 sm:grid-cols-2",
    3: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
    4: "grid gap-4 sm:grid-cols-2 lg:grid-cols-4",
    5: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5",
  };
  return <div className={colCls[cols] ?? colCls[4]}>{children}</div>;
}

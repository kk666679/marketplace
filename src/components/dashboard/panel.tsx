import { ReactNode } from "react";

interface PanelProps {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  noPad?: boolean;
}

export function Panel({ title, description, actions, children, className = "", noPad }: PanelProps) {
  return (
    <div className={`rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900 ${className}`}>
      {(title || actions) && (
        <div className="flex items-start justify-between gap-4 border-b border-zinc-100 px-5 py-4 dark:border-zinc-800">
          <div>
            {title && <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-zinc-500">{description}</p>}
          </div>
          {actions && <div className="shrink-0">{actions}</div>}
        </div>
      )}
      <div className={noPad ? "" : "p-5"}>{children}</div>
    </div>
  );
}

const STATUS_MAP: Record<string, string> = {
  paid: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/60 dark:bg-emerald-950/30 dark:text-emerald-300 dark:ring-emerald-900/40",
  shipped: "bg-blue-50 text-blue-700 ring-1 ring-blue-200/60 dark:bg-blue-950/30 dark:text-blue-300 dark:ring-blue-900/40",
  pending: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/60 dark:bg-amber-950/30 dark:text-amber-300 dark:ring-amber-900/40",
  cancelled: "bg-zinc-100 text-zinc-500 ring-1 ring-zinc-200/60 dark:bg-zinc-800 dark:text-zinc-400 dark:ring-zinc-700/40",
  refunded: "bg-red-50 text-red-600 ring-1 ring-red-200/60 dark:bg-red-950/30 dark:text-red-300 dark:ring-red-900/40",
  failed: "bg-red-50 text-red-600 ring-1 ring-red-200/60 dark:bg-red-950/30 dark:text-red-300 dark:ring-red-900/40",
  unpaid: "bg-zinc-100 text-zinc-500 ring-1 ring-zinc-200/60 dark:bg-zinc-800 dark:text-zinc-400 dark:ring-zinc-700/40",
  active: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/60 dark:bg-emerald-950/30 dark:text-emerald-300 dark:ring-emerald-900/40",
  inactive: "bg-zinc-100 text-zinc-500 ring-1 ring-zinc-200/60 dark:bg-zinc-800 dark:text-zinc-400 dark:ring-zinc-700/40",
  not_started: "bg-zinc-100 text-zinc-500 ring-1 ring-zinc-200/60 dark:bg-zinc-800 dark:text-zinc-400 dark:ring-zinc-700/40",
  complete: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/60 dark:bg-emerald-950/30 dark:text-emerald-300 dark:ring-emerald-900/40",
  admin: "bg-red-50 text-red-700 ring-1 ring-red-200/60 dark:bg-red-950/30 dark:text-red-300 dark:ring-red-900/40",
  seller: "bg-violet-50 text-violet-700 ring-1 ring-violet-200/60 dark:bg-violet-950/30 dark:text-violet-300 dark:ring-violet-900/40",
  buyer: "bg-blue-50 text-blue-700 ring-1 ring-blue-200/60 dark:bg-blue-950/30 dark:text-blue-300 dark:ring-blue-900/40",
  in_stock: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/60 dark:bg-emerald-950/30 dark:text-emerald-300 dark:ring-emerald-900/40",
  out_of_stock: "bg-red-50 text-red-600 ring-1 ring-red-200/60 dark:bg-red-950/30 dark:text-red-300 dark:ring-red-900/40",
};

export function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_MAP[status] ?? "bg-zinc-100 text-zinc-600 ring-1 ring-zinc-200/60 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700/40";
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize leading-none ${cls}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
}

export function EmptyState({ message, icon }: { message: string; icon?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      {icon && <span className="mb-3 text-3xl opacity-40">{icon}</span>}
      <p className="text-sm text-zinc-400">{message}</p>
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, actions }: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">{eyebrow}</p>}
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">{title}</h1>
        {description && <p className="mt-1 text-sm text-zinc-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function DataTable({
  headers,
  children,
  empty,
  emptyMessage = "No data available.",
}: {
  headers: string[];
  children: ReactNode;
  empty?: boolean;
  emptyMessage?: string;
}) {
  if (empty) {
    return <div className="p-5"><EmptyState message={emptyMessage} /></div>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-left text-xs">
        <thead>
          <tr className="border-b border-zinc-100 text-zinc-500 dark:border-zinc-800">
            {headers.map((header) => (
              <th key={header} className="px-5 py-3 font-semibold first:pl-5 last:pr-5">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 [&_td]:px-5 [&_td]:py-3 [&_tr]:transition-colors [&_tr:hover]:bg-zinc-50 dark:[&_tr:hover]:bg-white/[0.02]">
          {children}
        </tbody>
      </table>
    </div>
  );
}

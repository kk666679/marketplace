import { Suspense } from "react";
import { cookies } from "next/headers";
import { markNotificationRead } from "@/app/actions/account";
import { Panel, EmptyState, PageHeader } from "@/components/dashboard/panel";
import { StatCard, StatsGrid } from "@/components/dashboard/stat-card";

type Notification = { id: number; kind: string; title: string; body: string; read: boolean; created_at?: string | null };

async function getNotifications() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return null;
  const res = await fetch(`${process.env.API_URL ?? "http://localhost:8000"}/me/notifications`, {
    headers: { Cookie: `access_token=${token}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  return ((await res.json()).notifications ?? []) as Notification[];
}

const KIND_ICON: Record<string, string> = {
  order: "📦",
  payment: "💳",
  refund: "↩️",
  shipping: "🚚",
  info: "ℹ️",
};

async function NotificationsContent() {
  const notifications = await getNotifications();
  if (!notifications) return <p className="text-sm text-zinc-500">Sign in to view notifications.</p>;

  const unread = notifications.filter((n) => !n.read);
  const read = notifications.filter((n) => n.read);

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader eyebrow="Account" title="Notifications" description="Order, payment, and shipping updates" />

      <StatsGrid cols={3}>
        <StatCard label="Total" value={notifications.length} variant="default" />
        <StatCard label="Unread" value={unread.length} variant={unread.length > 0 ? "amber" : "default"} />
        <StatCard label="Read" value={read.length} variant="default" />
      </StatsGrid>

      {unread.length > 0 && (
        <Panel title="Unread" description={`${unread.length} new notification${unread.length !== 1 ? "s" : ""}`} noPad>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {unread.map((n) => (
              <div key={n.id} className="flex items-start justify-between gap-3 bg-amber-50/40 px-5 py-4 dark:bg-amber-950/5">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 text-lg">{KIND_ICON[n.kind] ?? "🔔"}</span>
                  <div>
                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{n.title}</p>
                    {n.body && <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">{n.body}</p>}
                    <p className="mt-1 text-xs text-zinc-400">
                      {n.kind}{n.created_at ? ` · ${new Date(n.created_at).toLocaleString()}` : ""}
                    </p>
                  </div>
                </div>
                <form action={async () => { "use server"; await markNotificationRead(n.id); }}>
                  <button type="submit" className="shrink-0 rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-xs font-semibold text-amber-700 transition-colors hover:bg-amber-50 dark:border-amber-900/40 dark:bg-zinc-900 dark:text-amber-300">
                    Mark read
                  </button>
                </form>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <Panel title={unread.length > 0 ? "Read" : "All Notifications"} noPad>
        {notifications.length === 0 ? (
          <div className="p-5"><EmptyState message="No notifications yet." icon="🔔" /></div>
        ) : (read.length === 0 && unread.length > 0) ? (
          <div className="p-5"><EmptyState message="No read notifications." icon="✅" /></div>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {(unread.length > 0 ? read : notifications).map((n) => (
              <div key={n.id} className="flex items-start gap-3 px-5 py-4 transition-colors hover:bg-zinc-50 dark:hover:bg-white/[0.02]">
                <span className="mt-0.5 text-base opacity-50">{KIND_ICON[n.kind] ?? "🔔"}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{n.title}</p>
                  {n.body && <p className="mt-0.5 text-xs text-zinc-500">{n.body}</p>}
                  <p className="mt-1 text-xs text-zinc-400">
                    {n.kind}{n.created_at ? ` · ${new Date(n.created_at).toLocaleString()}` : ""}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

export default function AccountNotificationsPage() {
  return (
    <Suspense fallback={<div className="skeleton h-64 w-full" />}>
      <NotificationsContent />
    </Suspense>
  );
}

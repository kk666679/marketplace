import { Suspense } from "react";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { Panel, StatusBadge, EmptyState } from "@/components/dashboard/panel";
import { StatCard, StatsGrid } from "@/components/dashboard/stat-card";

type UserRow = { id: string; email: string; role: string; has_seller_profile: boolean; order_count: number };
const API = process.env.API_URL ?? "http://localhost:8000";

async function getUsers() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return { users: null as UserRow[] | null, status: 401 };
  try {
    const res = await fetch(`${API}/admin/users`, { headers: { Cookie: `access_token=${token}` }, cache: "no-store" });
    const data = await res.json().catch(() => null);
    if (!res.ok) return { users: null, status: res.status };
    return { users: (data?.users ?? []) as UserRow[], status: 200 };
  } catch { return { users: null, status: 503 }; }
}

async function updateRoleAction(formData: FormData) {
  "use server";
  const userId = String(formData.get("user_id") || "");
  const role = String(formData.get("role") || "");
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token || !userId) return;
  await fetch(`${API}/admin/users/${encodeURIComponent(userId)}/role`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: `access_token=${token}` },
    body: JSON.stringify({ role }),
    cache: "no-store",
  });
  revalidatePath("/admin/users");
}

async function UsersContent() {
  const { users, status } = await getUsers();
  if (!users) return <p className="text-sm text-zinc-500">{status === 401 ? "Sign in as admin to view users." : "Unable to load users. Make sure the API is running with the latest routes."}</p>;

  const sellers = users.filter((u) => u.role === "seller" || u.has_seller_profile).length;
  const admins = users.filter((u) => u.role === "admin").length;
  const buyers = users.filter((u) => u.role === "buyer").length;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">Customers</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Users & Roles</h2>
        <p className="mt-1 text-sm text-zinc-500">Manage customer accounts, sellers, and admin access.</p>
      </div>

      <StatsGrid>
        <StatCard label="Total Users" value={users.length} accent />
        <StatCard label="Buyers" value={buyers} />
        <StatCard label="Sellers" value={sellers} />
        <StatCard label="Admins" value={admins} />
      </StatsGrid>

      <Panel title="User Directory" description="Role changes apply immediately. Admins cannot demote their own account.">
        {users.length === 0 ? (
          <EmptyState message="No users found." />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-100 text-zinc-500 dark:border-zinc-800">
                  <th className="pb-2 pr-4 font-semibold">User</th>
                  <th className="pb-2 pr-4 font-semibold">Role</th>
                  <th className="pb-2 pr-4 font-semibold">Orders</th>
                  <th className="pb-2 pr-4 font-semibold">Seller Profile</th>
                  <th className="pb-2 font-semibold">Change Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-zinc-100 align-middle last:border-0 dark:border-zinc-800">
                    <td className="py-3 pr-4">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">{u.email}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-zinc-400">{u.id}</p>
                    </td>
                    <td className="py-3 pr-4"><StatusBadge status={u.role} /></td>
                    <td className="py-3 pr-4 text-zinc-500">{u.order_count}</td>
                    <td className="py-3 pr-4 text-zinc-500">{u.has_seller_profile ? "Yes" : "No"}</td>
                    <td className="py-3">
                      <form action={updateRoleAction} className="flex items-center gap-2">
                        <input type="hidden" name="user_id" value={u.id} />
                        <select name="role" defaultValue={u.role} className="rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-950">
                          <option value="buyer">buyer</option>
                          <option value="seller">seller</option>
                          <option value="admin">admin</option>
                        </select>
                        <button type="submit" className="rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800">
                          Save
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-zinc-100 dark:bg-zinc-800" />}>
      <UsersContent />
    </Suspense>
  );
}

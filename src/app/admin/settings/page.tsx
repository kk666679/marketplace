import { Panel } from "@/components/dashboard/panel";

const CONFIG_ITEMS = [
  { key: "APP_ENV", desc: "Application environment (development / production)", required: true },
  { key: "FRONTEND_ORIGIN", desc: "Web app origin for CORS and magic-link URLs", required: true },
  { key: "DATABASE_URL", desc: "SQLAlchemy database URL (SQLite default, PostgreSQL for production)", required: true },
  { key: "JWT_SECRET", desc: "Secret used to sign authentication cookies", required: true },
  { key: "RESEND_API_KEY", desc: "Resend API key for magic-link email delivery", required: false },
  { key: "MAGIC_LINK_FROM", desc: "Verified sender address for magic-link emails", required: false },
  { key: "OPENAI_API_KEY", desc: "OpenAI API key for the AI shopping assistant", required: false },
  { key: "STRIPE_SECRET_KEY", desc: "Stripe secret key for checkout and Connect", required: false },
  { key: "STRIPE_WEBHOOK_SECRET", desc: "Signing secret for /webhooks/stripe", required: false },
  { key: "STRIPE_CONNECT_CLIENT_ID", desc: "Stripe Connect application identifier", required: false },
  { key: "ALLOW_DEMO_PAYMENTS", desc: "Enable demo checkout when Stripe is not configured", required: false },
  { key: "PLATFORM_COMMISSION_RATE", desc: "Marketplace commission fraction (default 0.10)", required: false },
];

export default function AdminSettingsPage() {
  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">System</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Settings</h2>
        <p className="mt-1 text-sm text-zinc-500">Configuration reference for the marketplace API and web app.</p>
      </div>

      <Panel title="Environment Configuration" description="Set values in apps/api/.env (local) or your deployment environment.">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-100 text-zinc-500 dark:border-zinc-800">
                <th className="pb-2 pr-4 font-semibold">Variable</th>
                <th className="pb-2 pr-4 font-semibold">Required</th>
                <th className="pb-2 font-semibold">Description</th>
              </tr>
            </thead>
            <tbody>
              {CONFIG_ITEMS.map((item) => (
                <tr key={item.key} className="border-b border-zinc-100 align-top last:border-0 dark:border-zinc-800">
                  <td className="py-3 pr-4">
                    <code className="rounded bg-zinc-100 px-2 py-0.5 font-semibold text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">{item.key}</code>
                  </td>
                  <td className="py-3 pr-4">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${item.required ? "bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300" : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"}`}>
                      {item.required ? "Required" : "Optional"}
                    </span>
                  </td>
                  <td className="py-3 text-zinc-500">{item.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Production Checklist" description="Minimum hardening before go-live">
          <ul className="space-y-2.5 text-sm text-zinc-600 dark:text-zinc-400">
            {[
              "Set APP_ENV=production and a strong unique JWT_SECRET.",
              "Use managed PostgreSQL via DATABASE_URL.",
              "Set FRONTEND_ORIGIN to the canonical HTTPS domain.",
              "Configure Stripe keys + webhook secret; disable demo payments.",
              "Configure Resend for magic-link delivery and verify sender.",
              "Run DB migrations before deploy and verify /health.",
            ].map((item) => (
              <li key={item} className="flex gap-2">
                <span className="mt-0.5 text-emerald-600">✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Operational Endpoints" description="Key API routes for operations">
          <div className="space-y-2 text-xs">
            {[
              { method: "GET", path: "/health", desc: "Service health check" },
              { method: "POST", path: "/webhooks/stripe", desc: "Stripe webhook receiver" },
              { method: "GET", path: "/admin/dashboard", desc: "Admin metrics and recent data" },
              { method: "GET", path: "/admin/users", desc: "User directory" },
              { method: "GET", path: "/admin/payouts", desc: "Payout records" },
              { method: "POST", path: "/admin/sellers/{id}/payouts", desc: "Create payout record" },
            ].map((ep) => (
              <div key={ep.method + ep.path} className="flex flex-wrap items-start gap-2 border-b border-zinc-100 py-2 last:border-0 dark:border-zinc-800">
                <span className={`shrink-0 rounded px-1.5 py-0.5 font-mono font-bold ${ep.method === "GET" ? "bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"}`}>{ep.method}</span>
                <code className="font-mono text-zinc-700 dark:text-zinc-300">{ep.path}</code>
                <span className="text-zinc-500">{ep.desc}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

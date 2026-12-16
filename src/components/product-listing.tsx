import { ProductCard } from "./product-card";
import { ProductFilters } from "./product-filters";
import { Pagination } from "./pagination";
import { fetchProducts } from "@/lib/products";

interface Props {
  title: string;
  params: {
    category?: string;
    q?: string;
    sort?: string;
    page?: number;
    minPrice?: number;
    maxPrice?: number;
  };
}

function errorMessage(e: unknown) {
  if (e instanceof Error) return e.message;
  return String(e);
}

function isConnectionError(e: unknown) {
  const msg = errorMessage(e).toLowerCase();
  if (msg.includes("cannot reach marketplace api")) return true;
  if (msg.includes("fetch failed")) return true;
  if (msg.includes("econnrefused")) return true;
  if (e && typeof e === "object") {
    const name = "name" in e ? String((e as { name?: unknown }).name) : "";
    if (name === "ApiUnavailableError") return true;
    const cause = (e as { cause?: unknown }).cause;
    if (cause && typeof cause === "object") {
      const code = "code" in cause ? String((cause as { code?: unknown }).code) : "";
      if (code === "ECONNREFUSED") return true;
      const errors = (cause as { errors?: unknown[] }).errors;
      if (Array.isArray(errors) && errors.some((x) => x && typeof x === "object" && "code" in x && (x as { code?: unknown }).code === "ECONNREFUSED")) {
        return true;
      }
    }
  }
  return false;
}

export async function ProductListing({ title, params }: Props) {
  let data: Awaited<ReturnType<typeof fetchProducts>>;
  try {
    data = await fetchProducts({
      category: params.category,
      q: params.q,
      sort: params.sort,
      page: params.page ?? 1,
      min_price: params.minPrice,
      max_price: params.maxPrice,
    });
  } catch (e) {
    const api = process.env.API_URL ?? "http://localhost:8000";
    if (isConnectionError(e)) {
      return (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <h2 className="font-semibold">Backend not reachable</h2>
          <p className="mt-2 text-sm">Cannot reach the marketplace API at <code className="rounded bg-amber-100 px-1 py-0.5 dark:bg-amber-900/40">{api}</code>.</p>
          <p className="mt-2 text-sm">
            Start it with: <code className="rounded bg-amber-100 px-1 py-0.5 dark:bg-amber-900/40">cd marketplace/apps/api &amp;&amp; /home/codespace/.python/current/bin/python -m uvicorn app.main:app --reload --port 8000</code>
          </p>
        </div>
      );
    }
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
        <h2 className="font-semibold">Could not load products</h2>
        <p className="mt-2 text-sm">{errorMessage(e)}</p>
      </div>
    );
  }

  const { products, totalPages, page, total } = data;

    return (
      <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
        <ProductFilters params={params as Record<string, unknown>} />
        <div className="min-w-0 flex-1">
          <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 sm:text-3xl">{title}</h1>
              <p className="mt-1 text-sm text-zinc-500">{total} product{total === 1 ? "" : "s"}</p>
            </div>
          </div>

          {products.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white/60 p-10 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900/40">
              No products found. Try a different search or clear filters.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}

          {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} />}
        </div>
      </div>
    );
}

export function ListingSkeleton() {
  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
      <div className="skeleton h-56 w-full shrink-0 rounded-2xl lg:h-72 lg:w-60" />
      <div className="flex-1">
        <div className="skeleton mb-4 h-8 w-48 rounded-xl" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800">
              <div className="skeleton aspect-square" />
              <div className="space-y-2 p-4">
                <div className="skeleton h-4 w-2/3 rounded-lg" />
                <div className="skeleton h-4 w-1/3 rounded-lg" />
                <div className="skeleton h-9 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

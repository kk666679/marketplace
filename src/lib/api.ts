import { cookies } from "next/headers";

export const API = process.env.API_URL ?? "http://localhost:8000";

type ApiResult<T> = { data: T | null; status: number; error?: string };

async function authHeaders(): Promise<Record<string, string>> {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  return token ? { Cookie: `access_token=${token}` } : {};
}

async function parseResponse<T>(res: Response): Promise<ApiResult<T>> {
  const data = (await res.json().catch(() => null)) as T | null;
  if (!res.ok) {
    const msg =
      data && typeof data === "object" && "detail" in (data as Record<string, unknown>)
        ? String((data as Record<string, unknown>).detail)
        : `Request failed (${res.status})`;
    return { data: null, status: res.status, error: msg };
  }
  return { data, status: res.status };
}

export async function apiGet<T>(path: string): Promise<ApiResult<T>> {
  const headers = await authHeaders();
  if (!headers.Cookie) return { data: null, status: 401, error: "Not authenticated" };
  try {
    const res = await fetch(`${API}${path}`, { headers, cache: "no-store" });
    return parseResponse<T>(res);
  } catch {
    return { data: null, status: 503, error: "API unavailable" };
  }
}

export async function apiPost<T>(path: string, body?: unknown): Promise<ApiResult<T>> {
  const headers = await authHeaders();
  if (!headers.Cookie) return { data: null, status: 401, error: "Not authenticated" };
  try {
    const res = await fetch(`${API}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    return parseResponse<T>(res);
  } catch {
    return { data: null, status: 503, error: "API unavailable" };
  }
}

export async function apiPatch<T>(path: string, body?: unknown): Promise<ApiResult<T>> {
  const headers = await authHeaders();
  if (!headers.Cookie) return { data: null, status: 401, error: "Not authenticated" };
  try {
    const res = await fetch(`${API}${path}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...headers },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    return parseResponse<T>(res);
  } catch {
    return { data: null, status: 503, error: "API unavailable" };
  }
}

export async function apiDelete<T>(path: string): Promise<ApiResult<T>> {
  const headers = await authHeaders();
  if (!headers.Cookie) return { data: null, status: 401, error: "Not authenticated" };
  try {
    const res = await fetch(`${API}${path}`, { method: "DELETE", headers, cache: "no-store" });
    return parseResponse<T>(res);
  } catch {
    return { data: null, status: 503, error: "API unavailable" };
  }
}

// Proxy helper for Next.js route handlers
export async function proxyToApi(req: Request, path: string, init?: RequestInit) {
  const { NextResponse } = await import("next/server");
  const url = `${API}${path}`;
  const upstream = await fetch(url, {
    ...init,
    headers: {
      cookie: req.headers.get("cookie") ?? "",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });
  const text = await upstream.text();
  return new NextResponse(text, {
    status: upstream.status,
    headers: { "Content-Type": upstream.headers.get("content-type") ?? "application/json" },
  });
}

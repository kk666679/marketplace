import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

const API = process.env.API_URL ?? "http://localhost:8000";

async function tokenCookie() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  return token ? `access_token=${token}` : null;
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ productId: string }> }) {
  const cookie = await tokenCookie();
  if (!cookie) return NextResponse.json({ detail: "Not authenticated" }, { status: 401 });
  const { productId } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  const res = await fetch(`${API}/cart/${encodeURIComponent(productId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ productId: string }> }) {
  const cookie = await tokenCookie();
  if (!cookie) return NextResponse.json({ detail: "Not authenticated" }, { status: 401 });
  const { productId } = await ctx.params;
  const res = await fetch(`${API}/cart/${encodeURIComponent(productId)}`, {
    method: "DELETE",
    headers: { Cookie: cookie },
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}

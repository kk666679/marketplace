import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

const API = process.env.API_URL ?? "http://localhost:8000";

async function tokenCookie() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  return token ? `access_token=${token}` : null;
}

export async function GET() {
  const cookie = await tokenCookie();
  if (!cookie) return NextResponse.json({ detail: "Not authenticated" }, { status: 401 });
  const res = await fetch(`${API}/cart`, { headers: { Cookie: cookie }, cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}

export async function POST(req: NextRequest) {
  const cookie = await tokenCookie();
  if (!cookie) return NextResponse.json({ error: "Log in to add to cart" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const res = await fetch(`${API}/cart`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  return NextResponse.json(data, { status: res.status });
}

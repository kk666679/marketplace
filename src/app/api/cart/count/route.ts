import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const API = process.env.API_URL ?? "http://localhost:8000";

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) return NextResponse.json({ count: 0 });

  try {
    const response = await fetch(`${API}/cart`, {
      headers: { Cookie: `access_token=${token}` },
      cache: "no-store",
    });
    if (!response.ok) {
      return NextResponse.json({ error: "Could not load cart count" }, { status: 502 });
    }

    const cart = (await response.json()) as { items?: Array<{ quantity?: number }> };
    const count =
      cart.items?.reduce(
        (total, item) =>
          total + (Number.isFinite(item.quantity) ? item.quantity ?? 0 : 0),
        0,
      ) ?? 0;
    return NextResponse.json({ count });
  } catch {
    return NextResponse.json({ error: "Could not load cart count" }, { status: 502 });
  }
}

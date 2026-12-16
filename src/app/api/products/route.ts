import { NextRequest, NextResponse } from "next/server";

const API = process.env.API_URL ?? "http://localhost:8000";

export async function GET(req: NextRequest) {
  const search = req.nextUrl.searchParams.toString();
  try {
    const res = await fetch(`${API}/products?${search}`, { next: { revalidate: 60 } });
    if (!res.ok) return NextResponse.json({ products: [] }, { status: res.status });
    const data = await res.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ products: [] }, { status: 503 });
  }
}

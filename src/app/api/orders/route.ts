import { NextResponse } from "next/server";

const API = process.env.API_URL ?? "http://localhost:8000";

export async function GET(req: Request) {
  const upstream = await fetch(`${API}/orders`, {
    headers: { cookie: req.headers.get("cookie") ?? "" },
    cache: "no-store",
  });
  const text = await upstream.text();
  return new NextResponse(text, {
    status: upstream.status,
    headers: { "Content-Type": upstream.headers.get("content-type") ?? "application/json" },
  });
}

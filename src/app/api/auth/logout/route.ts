import { NextResponse } from "next/server";
export async function POST(req: Request) {
  const body = await req.text();
  const upstream = await fetch(`${process.env.API_URL ?? "http://localhost:8000"}/auth/logout`, {
    method: "POST",
    headers: { "Content-Type": req.headers.get("content-type") ?? "application/json", cookie: req.headers.get("cookie") ?? "" },
    body,
  });
  const res = new NextResponse(upstream.body, { status: upstream.status });
  upstream.headers.forEach((v, k) => { if (k.toLowerCase() !== "set-cookie") res.headers.set(k, v); });
  upstream.headers.getSetCookie?.().forEach((c) => res.headers.append("set-cookie", c));
  return res;
}

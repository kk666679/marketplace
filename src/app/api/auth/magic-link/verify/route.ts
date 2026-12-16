import { NextResponse } from "next/server";

const API = process.env.API_URL ?? "http://localhost:8000";

export async function POST(request: Request) {
  try {
    const upstream = await fetch(`${API}/auth/magic-link/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: await request.text(),
      cache: "no-store",
    });
    const response = new NextResponse(upstream.body, { status: upstream.status });
    upstream.headers.forEach((value, key) => {
      if (key.toLowerCase() !== "set-cookie") response.headers.set(key, value);
    });
    upstream.headers.getSetCookie?.().forEach((cookie) => {
      response.headers.append("set-cookie", cookie);
    });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    return NextResponse.json(
      { detail: "The sign-in service is unavailable. Please try again." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}

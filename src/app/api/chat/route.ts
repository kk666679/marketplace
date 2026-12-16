export async function POST(req: Request) {
  const body = await req.text();
  try {
    const upstream = await fetch(`${process.env.API_URL ?? "http://localhost:8000"}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: req.headers.get("cookie") ?? "" },
      body,
    });
    return new Response(upstream.body, {
      status: upstream.status,
      headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
    });
  } catch {
    return new Response(`data: ${JSON.stringify({ type: "text-delta", delta: "API unavailable — is the backend running on port 8000?" })}\n\ndata: [DONE]\n\n`, {
      headers: { "Content-Type": "text/event-stream" },
    });
  }
}

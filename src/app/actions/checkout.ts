"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const API = process.env.API_URL ?? "http://localhost:8000";

export async function placeOrder() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) redirect("/login");

  const res = await fetch(`${API}/orders/checkout`, {
    method: "POST",
    headers: { Cookie: `access_token=${token}` },
    cache: "no-store",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = typeof data?.detail === "string" ? data.detail : "Checkout failed";
    redirect(`/cart?error=${encodeURIComponent(msg)}`);
  }

  const checkoutUrl = typeof data?.checkout_url === "string" ? data.checkout_url : null;
  if (checkoutUrl && /^https?:\/\//.test(checkoutUrl)) {
    redirect(checkoutUrl);
  }
  if (checkoutUrl && checkoutUrl.startsWith("/")) {
    redirect(checkoutUrl);
  }
  const parentId = typeof data?.parent_order_id === "string" ? data.parent_order_id : null;
  if (parentId) redirect(`/checkout/${parentId}`);
  redirect("/orders?placed=1");
}

export async function startPayment(parentOrderId: string) {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  if (!token) redirect("/login");

  const res = await fetch(`${API}/orders/${encodeURIComponent(parentOrderId)}/payment-session`, {
    method: "POST",
    headers: { Cookie: `access_token=${token}` },
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.ok === false) {
    const msg = typeof data?.detail === "string" ? data.detail : typeof data?.error === "string" ? data.error : "Payment could not be started";
    redirect(`/checkout/${encodeURIComponent(parentOrderId)}?error=${encodeURIComponent(msg)}`);
  }
  const checkoutUrl = typeof data?.checkout_url === "string" ? data.checkout_url : null;
  if (data?.mode === "demo") {
    redirect(`/checkout/${encodeURIComponent(parentOrderId)}?demo=1`);
  }
  if (checkoutUrl && /^https?:\/\//.test(checkoutUrl)) redirect(checkoutUrl);
  if (checkoutUrl && checkoutUrl.startsWith("/")) redirect(checkoutUrl);
  redirect(`/checkout/${encodeURIComponent(parentOrderId)}`);
}

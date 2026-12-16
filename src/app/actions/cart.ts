"use server";

import { cookies } from "next/headers";
import { revalidateTag } from "next/cache";

const API = process.env.API_URL ?? "http://localhost:8000";

async function authCookie() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  return token ? `access_token=${token}` : null;
}

export async function addToCart(productId: string) {
  const cookie = await authCookie();
  if (!cookie) return { error: "Log in to add to cart" };

  const res = await fetch(`${API}/cart`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ product_id: productId, quantity: 1 }),
    cache: "no-store",
  });

  if (!res.ok) {
    let detail = "Failed to add item";
    try {
      const j = await res.json();
      if (j?.detail) detail = typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail);
      else if (j?.error) detail = j.error;
    } catch {}
    return { error: detail };
  }

  revalidateTag("products", "max");
  return { success: true };
}

export async function updateCartQuantity(productId: string, quantity: number) {
  const cookie = await authCookie();
  if (!cookie) return { error: "Log in to manage cart" };
  const res = await fetch(`${API}/cart/${encodeURIComponent(productId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ quantity }),
    cache: "no-store",
  });
  if (!res.ok) {
    let detail = "Failed to update cart";
    try {
      const j = await res.json();
      if (j?.detail) detail = typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail);
    } catch {}
    return { error: detail };
  }
  revalidateTag("products", "max");
  return { success: true };
}

export async function removeFromCart(productId: string) {
  const cookie = await authCookie();
  if (!cookie) return { error: "Log in to manage cart" };
  const res = await fetch(`${API}/cart/${encodeURIComponent(productId)}`, {
    method: "DELETE",
    headers: { Cookie: cookie },
    cache: "no-store",
  });
  if (!res.ok) return { error: "Failed to remove item" };
  revalidateTag("products", "max");
  return { success: true };
}

"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

const API = process.env.API_URL ?? "http://localhost:8000";

async function authCookie() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  return token ? `access_token=${token}` : null;
}

export async function addToWishlist(productId: string) {
  const cookie = await authCookie();
  if (!cookie) return { error: "Log in to save items" };
  const res = await fetch(`${API}/me/wishlist/${encodeURIComponent(productId)}`, {
    method: "POST",
    headers: { Cookie: cookie },
    cache: "no-store",
  });
  if (!res.ok) return { error: "Could not save item" };
  revalidatePath("/account");
  return { success: true };
}

export async function removeFromWishlist(productId: string) {
  const cookie = await authCookie();
  if (!cookie) return { error: "Log in first" };
  const res = await fetch(`${API}/me/wishlist/${encodeURIComponent(productId)}`, {
    method: "DELETE",
    headers: { Cookie: cookie },
    cache: "no-store",
  });
  if (!res.ok) return { error: "Could not remove item" };
  revalidatePath("/account");
  return { success: true };
}

export async function submitReview(productId: string, formData: FormData) {
  const cookie = await authCookie();
  if (!cookie) return { error: "Log in to review" };
  const rating = Number(formData.get("rating") || 5);
  const body = String(formData.get("body") || "").slice(0, 2000);
  const res = await fetch(`${API}/products/${encodeURIComponent(productId)}/reviews`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ rating, body }),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { error: data?.detail || "Could not submit review" };
  revalidatePath(`/products/${productId}`);
  return { success: true };
}

export async function saveAddress(formData: FormData) {
  const cookie = await authCookie();
  if (!cookie) return { error: "Log in first" };
  const payload = {
    name: String(formData.get("name") || ""),
    line1: String(formData.get("line1") || ""),
    line2: String(formData.get("line2") || ""),
    city: String(formData.get("city") || ""),
    state: String(formData.get("state") || ""),
    postal_code: String(formData.get("postal_code") || ""),
    country: String(formData.get("country") || "US"),
    is_default: formData.get("is_default") === "on",
  };
  const res = await fetch(`${API}/me/addresses`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify(payload),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { error: data?.detail || "Could not save address" };
  revalidatePath("/account");
  return { success: true };
}

export async function deleteAddress(addressId: number) {
  const cookie = await authCookie();
  if (!cookie) return { error: "Log in first" };
  const res = await fetch(`${API}/me/addresses/${addressId}`, {
    method: "DELETE",
    headers: { Cookie: cookie },
    cache: "no-store",
  });
  if (!res.ok) return { error: "Could not delete address" };
  revalidatePath("/account");
  return { success: true };
}

export async function markNotificationRead(id: number) {
  const cookie = await authCookie();
  if (!cookie) return { error: "Log in first" };
  await fetch(`${API}/me/notifications/${id}/read`, {
    method: "POST",
    headers: { Cookie: cookie },
    cache: "no-store",
  });
  revalidatePath("/account");
  return { success: true };
}

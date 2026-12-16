"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const API = process.env.API_URL ?? "http://localhost:8000";

async function authCookie() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;
  return token ? `access_token=${token}` : null;
}

async function post(path: string, body?: unknown) {
  const cookie = await authCookie();
  if (!cookie) return { ok: false, status: 401, error: "Log in first" };
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = typeof data?.detail === "string" ? data.detail : typeof data?.error === "string" ? data.error : "Request failed";
    return { ok: false, status: res.status, error: msg, data };
  }
  return { ok: true, status: res.status, data };
}

export async function cancelOrderAction(parentOrderId: string) {
  const result = await post(`/orders/${encodeURIComponent(parentOrderId)}/cancel`);
  if (!result.ok) return { error: result.error };
  revalidatePath("/orders");
  revalidatePath(`/checkout/${parentOrderId}`);
  return { success: true };
}

export async function updateSuborderStatusAction(parentOrderId: string, orderId: string, status: string) {
  const result = await post(`/orders/${encodeURIComponent(parentOrderId)}/suborders/${encodeURIComponent(orderId)}/status`, { status });
  if (!result.ok) return { error: result.error };
  revalidatePath("/seller");
  revalidatePath("/admin");
  revalidatePath("/orders");
  revalidatePath(`/checkout/${parentOrderId}`);
  return { success: true };
}

export async function refundOrderAction(parentOrderId: string) {
  const result = await post(`/orders/${encodeURIComponent(parentOrderId)}/refund`, { reason: "Refunded by admin" });
  if (!result.ok) return { error: result.error };
  revalidatePath("/admin");
  revalidatePath("/orders");
  revalidatePath(`/checkout/${parentOrderId}`);
  return { success: true };
}

export async function createPayoutAction(formData: FormData) {
  const sellerId = String(formData.get("seller_id") || "").trim();
  const amountCents = Math.round(Number(formData.get("amount") || 0) * 100);
  const reference = String(formData.get("reference") || "").trim();
  if (!sellerId || amountCents < 1) return { error: "Seller and valid amount required" };
  const result = await post(`/admin/sellers/${encodeURIComponent(sellerId)}/payouts`, { amount_cents: amountCents, reference });
  if (!result.ok) return { error: result.error };
  revalidatePath("/admin");
  return { success: true };
}

export async function createProductAction(formData: FormData) {
  const payload = {
    name: String(formData.get("name") || "").trim(),
    description: String(formData.get("description") || "").trim(),
    price_cents: Math.round(Number(formData.get("price") || 0) * 100),
    stock: Math.max(0, Math.floor(Number(formData.get("stock") || 0))),
    image_url: String(formData.get("image_url") || "").trim(),
    category: String(formData.get("category") || "general").trim() || "general",
    active: true,
  };
  if (!payload.name || payload.price_cents < 0) return { error: "Name and valid price required" };
  const result = await post("/seller/products", payload);
  if (!result.ok) return { error: result.error };
  revalidatePath("/seller");
  revalidatePath("/products");
  return { success: true };
}

export async function startConnectOnboardingAction() {
  const result = await post("/connect/onboard", { display_name: "My Shop" });
  if (!result.ok) return { error: result.error };
  const url = result.data?.onboarding_url;
  if (typeof url === "string" && /^https?:\/\//.test(url)) redirect(url);
  return { error: "Onboarding URL unavailable" };
}

import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-url";

const API = process.env.API_URL ?? "http://localhost:8000";
const BASE = getSiteUrl();

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE}/`, changeFrequency: "daily", priority: 1 },
    { url: `${BASE}/products`, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/search`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${BASE}/categories/audio`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${BASE}/categories/peripherals`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${BASE}/categories/accessories`, changeFrequency: "weekly", priority: 0.7 },
  ];
  try {
    const res = await fetch(`${API}/products?limit=100`);
    if (!res.ok) return staticRoutes;
    const data = await res.json();
    const items = (data.products ?? []).map((p: { id: string }) => ({
      url: `${BASE}/products/${p.id}`,
      changeFrequency: "daily" as const,
      priority: 0.8,
    }));
    return [...staticRoutes, ...items];
  } catch {
    return staticRoutes;
  }
}

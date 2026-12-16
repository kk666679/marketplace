export type ProductImage = { id: number; url: string; position: number };
export type ProductVariant = { id: number; name: string; sku: string; price_cents: number; stock: number };

export type Product = {
  id: string;
  name: string;
  description: string;
  price_cents: number;
  stock: number;
  image_url: string;
  availability: string;
  category?: string | null;
  seller_id?: string;
  active?: boolean;
  images?: ProductImage[];
  variants?: ProductVariant[];
};

export type Review = {
  id: number;
  rating: number;
  body: string;
  created_at?: string | null;
  user_id: string;
  author: string;
};

const API = process.env.API_URL ?? "http://localhost:8000";

export class ApiUnavailableError extends Error {
  constructor() {
    super(`Cannot reach marketplace API at ${API}. Start the FastAPI backend on port 8000.`);
    this.name = "ApiUnavailableError";
  }
}

export async function fetchProducts(params: Record<string, string | number | undefined | null>) {
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") search.set(k, String(v));
  }
  let res: Response;
  try {
    res = await fetch(`${API}/products?${search.toString()}`, { next: { tags: ["products"] } });
  } catch {
    throw new ApiUnavailableError();
  }
  if (!res.ok) throw new Error("Failed to fetch products");
  return res.json() as Promise<{ products: Product[]; total: number; page: number; totalPages: number }>;
}

export async function fetchProduct(id: string) {
  let res: Response;
  try {
    res = await fetch(`${API}/products/${id}`, { next: { tags: ["products"] } });
  } catch {
    return null;
  }
  if (!res.ok) return null;
  return res.json() as Promise<Product>;
}

export async function fetchProductReviews(id: string) {
  try {
    const res = await fetch(`${API}/products/${id}/reviews`, { cache: "no-store" });
    if (!res.ok) return { reviews: [] as Review[], average_rating: 0, count: 0 };
    return res.json() as Promise<{ reviews: Review[]; average_rating: number; count: number }>;
  } catch {
    return { reviews: [] as Review[], average_rating: 0, count: 0 };
  }
}

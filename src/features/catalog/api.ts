import { apiClient } from "@/lib/api-client";

export interface CatalogProviderRef { id: string; businessId: string; name: string; logoUrl: string | null; city: string | null; verified: boolean }
export interface CatalogItem {
  id: string; title: string; excerpt: string; price: number; availability: boolean; duration: number | null; isFeatured: boolean;
  ratingAvg: number; ratingCount: number; ordersCount: number; image: string | null;
  category: { id: string; name: string; slug: string } | null; subCategory: { id: string; name: string } | null;
  provider: CatalogProviderRef; createdAt: string;
}
export interface CatalogDetail extends CatalogItem {
  description: string;
  images: { id: string; url: string; sortOrder: number }[];
  highlights: { id: string; type: "INCLUDED" | "EXCLUDED" | "FEATURE"; text: string }[];
  providerCard: {
    id: string; businessId: string; name: string; description: string; logoUrl: string | null; coverUrl: string | null; city: string | null;
    serviceAreas: string[]; experienceYears: number | null; employees: number | null; isAcceptingOrders: boolean; verified: boolean;
    verifiedAt: string | null; memberSince: string; servicesCount: number;
  };
  related: CatalogItem[];
}
export interface CatalogMeta { page: number; limit: number; total: number; totalPages: number; categoryCounts?: Record<string, number> }
export interface CatalogPage { items: CatalogItem[]; meta: CatalogMeta }

export type CatalogSort = "popular" | "price_asc" | "price_desc" | "newest" | "rating";
export interface CatalogQuery {
  page?: number; limit?: number; search?: string; categoryId?: string; category?: string; subCategoryId?: string; area?: string[];
  providerId?: string; minPrice?: number; maxPrice?: number; rating?: number; duration?: "quick" | "standard" | "long";
  available?: boolean; verified?: boolean; sort?: CatalogSort;
}

const BASE_URL = (process.env.NEXT_PUBLIC_BACKEND_API_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");
export class NotFoundError extends Error {}

export const toSearchParams = (q: CatalogQuery) => {
  const p = new URLSearchParams();
  Object.entries(q).forEach(([k, v]) => {
    if (v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0)) return;
    p.set(k, Array.isArray(v) ? v.join(",") : String(v));
  });
  return p.toString();
};

type Envelope<T> = { data?: T; meta?: CatalogMeta; message?: string } | null;

export const catalogApi = {
  /** Public endpoint — plain fetch, no token. */
  async list(q: CatalogQuery, signal?: AbortSignal): Promise<CatalogPage> {
    const res = await fetch(`${BASE_URL}/services?${toSearchParams(q)}`, { signal });
    const json = (await res.json().catch(() => null)) as Envelope<CatalogItem[]>;
    if (!res.ok || !json?.data) throw new Error(json?.message || "Could not load services");
    return { items: json.data, meta: json.meta ?? { page: 1, limit: json.data.length, total: json.data.length, totalPages: 1 } };
  },
  async get(id: string): Promise<CatalogDetail> {
    const res = await fetch(`${BASE_URL}/services/${encodeURIComponent(id)}`);
    const json = (await res.json().catch(() => null)) as Envelope<CatalogDetail>;
    if (res.status === 404 || res.status === 400) throw new NotFoundError(json?.message || "Service not found");
    if (!res.ok || !json?.data) throw new Error(json?.message || "Could not load this service");
    return json.data;
  },
  favoriteIds: () => apiClient<string[]>("/me/favorites/ids"),
  /** apiClient drops `meta`, so callers detect the last page by a short result. */
  favorites: (page: number, limit: number) => apiClient<(CatalogItem & { favoritedAt: string })[]>(`/me/favorites?page=${page}&limit=${limit}`),
  addFavorite: (id: string) => apiClient<{ serviceId: string; favorited: true }>(`/me/favorites/${id}`, { method: "POST" }),
  removeFavorite: (id: string) => apiClient<{ serviceId: string; favorited: false }>(`/me/favorites/${id}`, { method: "DELETE" }),
};

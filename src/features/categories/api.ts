import { apiClient } from "@/lib/api-client";

export interface ApiCategory {
  id: string; name: string; slug: string; description: string; image: string | null; status: "ACTIVE" | "INACTIVE";
  commissionRate: number | null; sortOrder: number; servicesCount: number; subCategories: { id: string; name: string }[];
}
export interface ProviderCategory extends ApiCategory { enabled: boolean }
export interface MyCategoryRequest { id: string; name: string; reason: string; status: "PENDING" | "APPROVED" | "REJECTED"; reviewNote: string | null; createdAt: string }

const BASE_URL = (process.env.NEXT_PUBLIC_BACKEND_API_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");

export const categoriesApi = {
  /** Public endpoint — plain fetch, no token needed (works for signed-out visitors). */
  async listPublic(): Promise<ApiCategory[]> {
    const res = await fetch(`${BASE_URL}/categories`);
    const json = (await res.json().catch(() => null)) as { data?: ApiCategory[]; message?: string } | null;
    if (!res.ok || !json?.data) throw new Error(json?.message || "Could not load categories");
    return json.data;
  },
  listMine: () => apiClient<ProviderCategory[]>("/provider/categories"),
  toggle: (id: string, enabled: boolean) => apiClient<{ id: string; name: string; enabled: boolean }>(`/provider/categories/${id}/toggle`, { method: "PATCH", data: { enabled } }),
  listRequests: () => apiClient<MyCategoryRequest[]>("/provider/category-requests"),
  createRequest: (data: { name: string; reason: string }) => apiClient<MyCategoryRequest>("/provider/category-requests", { method: "POST", data }),
};

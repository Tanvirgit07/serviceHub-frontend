import { getSession } from "next-auth/react";
import { apiClient, apiClientEnvelope } from "@/lib/api-client";

const BASE_URL = (process.env.NEXT_PUBLIC_BACKEND_API_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");

export type ServiceStatus = "DRAFT" | "PENDING_APPROVAL" | "PUBLISHED" | "SUSPENDED";
export type FlagType = "REJECTED" | "CHANGES_REQUESTED" | "SUSPENDED" | "UNPUBLISHED";
export type HighlightType = "INCLUDED" | "EXCLUDED" | "FEATURE";

export interface ServiceImage { id: string; url: string; sortOrder: number }
export interface ServiceHighlight { id?: string; type: HighlightType; text: string }
export interface ServiceCategoryRef { id: string; name: string; slug?: string }

/** Owner DTO returned by every /provider/services endpoint. */
export interface OwnerService {
  id: string; title: string; description: string; price: number; staffCommissionPercent?: number; availability: boolean; duration: number | null;
  providerId: string; categoryId: string | null; subCategoryId: string | null;
  category: ServiceCategoryRef | null; subCategory: { id: string; name: string } | null;
  status: ServiceStatus; flagReason: string | null; flagType: FlagType | null; isFeatured: boolean;
  ratingAvg: number; ratingCount: number; ordersCount: number;
  images: ServiceImage[]; highlights: ServiceHighlight[];
  submittedAt: string | null; createAt: string; updatedAt: string;
}

export type StatusCounts = Partial<Record<ServiceStatus, number>>;
export interface ProviderServicesPage {
  items: OwnerService[];
  meta: { page: number; limit: number; total: number; totalPages: number; counts: StatusCounts };
}
export interface ProviderServicesQuery {
  page?: number; limit?: number; search?: string; status?: ServiceStatus; categoryId?: string;
  sortBy?: "createAt" | "title" | "price" | "status"; sortOrder?: "asc" | "desc";
}
export interface ServiceInput {
  title: string; description: string; price: number; staffCommissionPercent?: number; categoryId: string; subCategoryId?: string | null;
  duration?: number; availability?: boolean; highlights?: { type: HighlightType; text: string }[]; draft?: boolean;
}
export type ServiceUpdate = Partial<Omit<ServiceInput, "draft">>;

/** Multipart upload — `apiClient` only sends JSON, so uploads use fetch with the session token (same as accountApi.uploadAvatar). */
async function uploadImages(id: string, files: File[]): Promise<OwnerService> {
  const form = new FormData();
  files.forEach((f) => form.append("images", f));
  const session = await getSession();
  const token = (session?.user as { accessToken?: string } | undefined)?.accessToken;
  const res = await fetch(`${BASE_URL}/provider/services/${id}/images`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.success === false) {
    if (res.status === 401) throw new Error("Your sign-in expired. Please reload the page and try again.");
    throw new Error(json?.message || "Could not upload the photos");
  }
  return json.data as OwnerService;
}

export const providerServicesApi = {
  async list(q: ProviderServicesQuery): Promise<ProviderServicesPage> {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== "") p.set(k, String(v));
    const r = await apiClientEnvelope<OwnerService[], ProviderServicesPage["meta"]>(`/provider/services${p.size ? `?${p}` : ""}`);
    const items = r.data ?? [];
    return { items, meta: { page: 1, limit: items.length, total: items.length, totalPages: 1, counts: {}, ...r.meta } };
  },
  get: (id: string) => apiClient<OwnerService>(`/provider/services/${id}`),
  create: (data: ServiceInput) => apiClient<OwnerService>("/provider/services", { method: "POST", data }),
  update: (id: string, data: ServiceUpdate) => apiClient<OwnerService>(`/provider/services/${id}`, { method: "PATCH", data }),
  setAvailability: (id: string, availability: boolean) => apiClient<OwnerService>(`/provider/services/${id}/availability`, { method: "PATCH", data: { availability } }),
  submit: (id: string) => apiClient<OwnerService>(`/provider/services/${id}/submit`, { method: "POST" }),
  remove: (id: string) => apiClient<null>(`/provider/services/${id}`, { method: "DELETE" }),
  uploadImages,
  reorderImages: (id: string, imageIds: string[]) => apiClient<OwnerService>(`/provider/services/${id}/images/order`, { method: "PUT", data: { imageIds } }),
  removeImage: (id: string, imageId: string) => apiClient<OwnerService>(`/provider/services/${id}/images/${imageId}`, { method: "DELETE" }),
};

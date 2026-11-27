import { apiClient, apiClientEnvelope } from "@/lib/api-client";

export interface PageMeta { page: number; limit: number; total: number; totalPages: number }
export interface Reply { text: string; createdAt: string; updatedAt: string }
export type Distribution = Record<"1" | "2" | "3" | "4" | "5", number>;
export interface RatingSummary { ratingAvg: number; ratingCount: number; distribution: Distribution }

/* ---------------------------------------------- public (service / provider page) ---------------------------------------------- */
export interface PublicReview {
  id: string; rating: number; text: string; createdAt: string; editedAt: string | null;
  customer: { name: string; avatarUrl: string | null }; service: { id: string; title: string }; reply: Reply | null;
}
export type PublicSort = "newest" | "highest" | "lowest";
export interface PublicQuery { page?: number; limit?: number; rating?: number; sort?: PublicSort }
export interface PublicPage { items: PublicReview[]; meta: PageMeta & { summary: RatingSummary } }

/* ------------------------------------------------------- customer ------------------------------------------------------- */
export type ReviewStatus = "VISIBLE" | "HIDDEN" | "FLAGGED";
export interface MyReview {
  id: string; rating: number; text: string; status: ReviewStatus; createdAt: string; editedAt: string | null;
  canEdit: boolean; editableUntil: string; order: { id: string; number: string };
  service: { id: string; title: string; image: string | null };
  provider: { id: string; businessId: string | null; name: string }; reply: Reply | null;
}
export interface PendingReview {
  orderId: string; number: string; completedAt: string | null;
  service: { id: string; title: string; image: string | null }; provider: { id: string; businessId: string | null; name: string };
}
export interface MyReviewsPage { items: MyReview[]; meta: PageMeta & { editWindowDays: number } }
export interface PendingPage { items: PendingReview[]; meta: PageMeta }

/* ------------------------------------------------------- provider ------------------------------------------------------- */
export interface ProviderReview {
  id: string; rating: number; text: string; status: "VISIBLE" | "HIDDEN"; createdAt: string; editedAt: string | null;
  customer: { name: string; avatarUrl: string | null }; service: { id: string; title: string }; order: { id: string; number: string };
  reply: Reply | null; report: { id: string; status: "OPEN" | "DISMISSED" | "ACTIONED"; reason: string; createdAt: string } | null;
}
export interface ProviderQuery { page?: number; limit?: number; search?: string; status?: string; rating?: number; replied?: boolean; serviceId?: string }
export interface ProviderSummary extends RatingSummary { responseRate: number; positivePercent: number }
export interface ProviderCounts { visible: number; hidden: number; replied: number; unreplied: number; openReports: number }
export interface ProviderPage { items: ProviderReview[]; meta: PageMeta & { summary: ProviderSummary; counts: ProviderCounts } }

const qs = (q: object) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  return p.size ? `?${p}` : "";
};
const meta = (m: Partial<PageMeta> | undefined, n: number): PageMeta => ({ page: 1, limit: n, total: n, totalPages: 1, ...m });
const emptySummary: RatingSummary = { ratingAvg: 0, ratingCount: 0, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } };

export const reviewsApi = {
  async forService(id: string, q: PublicQuery): Promise<PublicPage> {
    const r = await apiClientEnvelope<PublicReview[], Partial<PublicPage["meta"]>>(`/services/${id}/reviews${qs(q)}`);
    const items = r.data ?? [];
    return { items, meta: { ...meta(r.meta, items.length), summary: r.meta?.summary ?? emptySummary } };
  },
  async forProvider(id: string, q: PublicQuery): Promise<PublicPage> {
    const r = await apiClientEnvelope<PublicReview[], Partial<PublicPage["meta"]>>(`/providers/${id}/reviews${qs(q)}`);
    const items = r.data ?? [];
    return { items, meta: { ...meta(r.meta, items.length), summary: r.meta?.summary ?? emptySummary } };
  },

  async mine(page = 1): Promise<MyReviewsPage> {
    const r = await apiClientEnvelope<MyReview[], Partial<MyReviewsPage["meta"]>>(`/me/reviews${qs({ page, limit: 50 })}`);
    const items = r.data ?? [];
    return { items, meta: { ...meta(r.meta, items.length), editWindowDays: r.meta?.editWindowDays ?? 0 } };
  },
  async pending(page = 1): Promise<PendingPage> {
    const r = await apiClientEnvelope<PendingReview[], Partial<PageMeta>>(`/me/reviews/pending${qs({ page, limit: 50 })}`);
    const items = r.data ?? [];
    return { items, meta: meta(r.meta, items.length) };
  },
  create: (orderId: string, data: { rating: number; text: string }) => apiClient<MyReview>(`/orders/${orderId}/review`, { method: "POST", data }),
  update: (id: string, data: { rating?: number; text?: string }) => apiClient<MyReview>(`/reviews/${id}`, { method: "PATCH", data }),
  remove: (id: string) => apiClient<null>(`/reviews/${id}`, { method: "DELETE" }),

  async providerList(q: ProviderQuery): Promise<ProviderPage> {
    const r = await apiClientEnvelope<ProviderReview[], Partial<ProviderPage["meta"]>>(`/provider/reviews${qs(q)}`);
    const items = r.data ?? [];
    const m = r.meta;
    return {
      items,
      meta: {
        ...meta(m, items.length),
        summary: { ...emptySummary, responseRate: 0, positivePercent: 0, ...(m?.summary ?? {}) },
        counts: { visible: 0, hidden: 0, replied: 0, unreplied: 0, openReports: 0, ...(m?.counts ?? {}) },
      },
    };
  },
  reply: (id: string, text: string) => apiClient<Reply>(`/reviews/${id}/reply`, { method: "POST", data: { text } }),
  removeReply: (id: string) => apiClient<null>(`/reviews/${id}/reply`, { method: "DELETE" }),
  report: (id: string, reason: string) => apiClient<unknown>(`/reviews/${id}/report`, { method: "POST", data: { reason } }),
};

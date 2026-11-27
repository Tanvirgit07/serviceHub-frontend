import { apiClient, apiClientEnvelope } from "@/lib/api-client";

export type Segment = "VIP" | "REGULAR" | "NEW" | "AT_RISK" | "LAPSED";
export const SEGMENT_LABEL: Record<Segment, string> = { VIP: "VIP", REGULAR: "Regular", NEW: "New", AT_RISK: "At risk", LAPSED: "Lapsed" };
export interface PageMeta { page: number; limit: number; total: number; totalPages: number }
export interface Customer {
  id: string; name: string; email: string; phone: string | null; avatarUrl: string | null; memberSince: string;
  orders: number; completed: number; lifetimeValue: number; averageOrder: number; firstOrderAt: string; lastOrderAt: string; segment: Segment; tags: string[];
}
export interface CustomerPage { items: Customer[]; meta: PageMeta & { counts: Record<Segment, number>; totals: { customers: number; revenue: number; orders: number; averageValue: number } } }
export interface CustomerQuery { page?: number; limit?: number; search?: string; segment?: Segment; tag?: string; sort?: "recent" | "oldest" | "value" | "orders" | "name" }
export interface Note { id: string; text: string; createdAt: string; updatedAt: string }
export interface FollowUp { id: string; customerId: string; dueAt: string; note: string; status: "OPEN" | "DONE"; doneAt: string | null; createdAt: string; overdue: boolean; customerName?: string }
export interface CustomerDetail extends Customer {
  orderList: { id: string; number: string; status: string; total: number; scheduledAt: string | null; createdAt: string; paymentStatus: string; service: { id: string; title: string } }[];
  notes: Note[]; followUps: FollowUp[];
}
export interface SegmentInfo { segment: Segment; label: string; rule: string; customers: number; lifetimeValue: number }

export type Range = "7d" | "30d" | "90d" | "12m";
export interface Analytics {
  range: Range; label: string; currency: string; timezone: string; unit: "day" | "week" | "month";
  kpis: { views: number; inquiries: number; bookings: number; completed: number; revenue: number; conversion: number; repeat: number; aov: number; viewsDelta: number; conversionDelta: number; repeatDelta: number; aovDelta: number; revenueDelta: number; bookingsDelta: number };
  trend: { key: string; label: string; views: number; inquiries: number; bookings: number }[];
  funnel: { stage: string; value: number }[]; weekday: { label: string; bookings: number }[]; hour: { label: string; bookings: number }[];
  topServices: { id: string; title: string; views: number; bookings: number; conversion: number; revenue: number }[]; geography: { area: string; count: number; pct: number }[];
}

const qs = (q: object) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  return p.size ? `?${p}` : "";
};
const meta = (m: Partial<PageMeta> | undefined, n: number): PageMeta => ({ page: 1, limit: n, total: n, totalPages: 1, ...m });
const emptyCounts = { VIP: 0, REGULAR: 0, NEW: 0, AT_RISK: 0, LAPSED: 0 };

export const crmApi = {
  async customers(q: CustomerQuery): Promise<CustomerPage> {
    const r = await apiClientEnvelope<Customer[], Partial<CustomerPage["meta"]>>(`/provider/customers${qs(q)}`);
    const items = r.data ?? [];
    return { items, meta: { ...meta(r.meta, items.length), counts: { ...emptyCounts, ...(r.meta?.counts ?? {}) }, totals: { customers: 0, revenue: 0, orders: 0, averageValue: 0, ...(r.meta?.totals ?? {}) } } };
  },
  customer: (id: string) => apiClient<CustomerDetail>(`/provider/customers/${id}`),
  segments: () => apiClient<SegmentInfo[]>("/provider/crm/segments"),
  addNote: (id: string, text: string) => apiClient<Note>(`/provider/crm/${id}/notes`, { method: "POST", data: { text } }),
  deleteNote: (id: string) => apiClient<null>(`/provider/crm/notes/${id}`, { method: "DELETE" }),
  addFollowUp: (id: string, data: { dueAt: string; note: string }) => apiClient<FollowUp>(`/provider/crm/${id}/follow-ups`, { method: "POST", data }),
  updateFollowUp: (id: string, data: { done?: boolean; dueAt?: string; note?: string }) => apiClient<FollowUp>(`/provider/crm/follow-ups/${id}`, { method: "PATCH", data }),
  deleteFollowUp: (id: string) => apiClient<null>(`/provider/crm/follow-ups/${id}`, { method: "DELETE" }),
  async dueFollowUps(): Promise<{ items: FollowUp[]; overdue: number }> {
    const r = await apiClientEnvelope<FollowUp[], { overdue?: number }>("/provider/crm/follow-ups?limit=50");
    return { items: r.data ?? [], overdue: r.meta?.overdue ?? 0 };
  },
  setTags: (id: string, tags: string[]) => apiClient<{ tags: string[] }>(`/provider/crm/${id}/tags`, { method: "PUT", data: { tags } }),
  analytics: (range: Range) => apiClient<Analytics>(`/provider/analytics?range=${range}`),
};

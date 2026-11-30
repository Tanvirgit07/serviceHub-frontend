import { apiClient, apiClientEnvelope } from "@/lib/api-client";

/** Error from the API carrying the HTTP status (set by `apiClient`). */
export type ApiStatusError = Error & { status?: number };
/** Machine-readable reason the API attaches to some errors (e.g. "DUPLICATE_BOOKING"). */
export const codeOf = (e: unknown): string | undefined => (e as { code?: string } | undefined)?.code;
export const statusOf = (e: unknown): number | undefined => (e as ApiStatusError | undefined)?.status;

export type ApiOrderStatus = "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
export type ApiPaymentMethod = "CARD" | "BKASH" | "NAGAD" | "CASH";

export interface ApiReschedule {
  id: string; status: "PENDING" | "APPROVED" | "REJECTED"; newScheduledAt: string; newEndsAt: string | null; newSlot: string | null;
  note: string | null; decidedAt: string | null; decisionNote: string | null; createdAt: string;
}
export interface ApiOrderEvent {
  id: string; type: string; title: string; note: string | null; actor: { id: string; name: string; role: string } | null;
  fromStatus: ApiOrderStatus | null; toStatus: ApiOrderStatus | null; internal: boolean; createdAt: string;
}
export interface ApiOrder {
  id: string; number: string; status: ApiOrderStatus;
  paymentStatus: "UNPAID" | "PENDING" | "PAID" | "FAILED" | "REFUNDED"; paymentMethod: ApiPaymentMethod | null; /** how the customer actually paid, as the gateway reports it (display only) */ paymentChannel?: string | null;
  scheduledAt: string | null; endsAt: string | null; date: string | null; slot: string | null; durationMinutes: number | null;
  service: { id: string; title: string; image: string | null; category: { id: string; name: string } | null };
  provider: { id: string; businessId: string; businessType?: "INDIVIDUAL" | "COMPANY"; name: string; logoUrl: string | null; phone: string | null; city: string | null };
  customer: { id: string; name: string; email: string; phone: string | null };
  address: { label: string; line1: string; area: string | null; city: string } | null;
  notes: string | null;
  amount: number; platformFee: number; tax: number; travelFee: number; total: number;
  assignedStaff: { id: string; name: string; role: string | null; phone?: string | null; avatarUrl?: string | null } | null;
  startedAt: string | null; completedAt: string | null; cancelledAt: string | null;
  cancelledBy: "CUSTOMER" | "PROVIDER" | "ADMIN" | "SYSTEM" | null; cancelReason: string | null; lateCancellation: boolean;
  pendingReschedule: ApiReschedule | null; createdAt: string; updatedAt: string;
}
export interface ApiOrderDetail extends ApiOrder { events: ApiOrderEvent[]; reschedules: ApiReschedule[]; /** cash job: read this out to the provider once the work is done and the cash is handed over (only the customer ever gets it) */ completionCode?: string | null }

export type SlotReason = "min_notice" | "too_far" | "blocked" | "day_full" | "booked";
export interface ApiSlot { start: string; end: string; label: string; available: boolean; reason?: SlotReason }

export type OrderSort = "newest" | "oldest" | "scheduled_asc" | "scheduled_desc" | "total_desc" | "total_asc";
export interface OrderQuery { page?: number; limit?: number; search?: string; status?: string; sort?: OrderSort; from?: string; to?: string }
export interface OrderCounts { PENDING: number; CONFIRMED: number; IN_PROGRESS: number; COMPLETED: number; CANCELLED: number; NO_SHOW: number }
export interface OrderListMeta { page: number; limit: number; total: number; totalPages: number; counts: OrderCounts }
export interface OrderPage { items: ApiOrder[]; meta: OrderListMeta }

export interface CreateOrderInput { serviceId: string; scheduledAt: string; addressId: string; notes?: string; paymentMethod?: ApiPaymentMethod; confirmDuplicate?: boolean }

const BASE_URL = (process.env.NEXT_PUBLIC_BACKEND_API_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");
const EMPTY_COUNTS: OrderCounts = { PENDING: 0, CONFIRMED: 0, IN_PROGRESS: 0, COMPLETED: 0, CANCELLED: 0, NO_SHOW: 0 };

const qs = (q: OrderQuery) => {
  const p = new URLSearchParams();
  Object.entries(q).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== "") p.set(k, String(v)); });
  const s = p.toString();
  return s ? `?${s}` : "";
};

export const ordersApi = {
  /** Public endpoint — plain fetch; keeps the HTTP status on the error. */
  async slots(serviceId: string, date: string, signal?: AbortSignal): Promise<ApiSlot[]> {
    const res = await fetch(`${BASE_URL}/services/${encodeURIComponent(serviceId)}/slots?date=${encodeURIComponent(date)}`, { signal });
    const json = (await res.json().catch(() => null)) as { data?: ApiSlot[]; message?: string } | null;
    if (!res.ok || !json?.data) {
      const err: ApiStatusError = new Error(json?.message || "Could not load time slots");
      err.status = res.status;
      throw err;
    }
    return json.data;
  },
  create: (data: CreateOrderInput) => apiClient<ApiOrderDetail>("/orders", { method: "POST", data }),
  async list(q: OrderQuery): Promise<OrderPage> {
    const r = await apiClientEnvelope<ApiOrder[], OrderListMeta>(`/me/orders${qs(q)}`);
    const meta = r.meta;
    return {
      items: r.data ?? [],
      meta: { page: meta?.page ?? 1, limit: meta?.limit ?? 10, total: meta?.total ?? 0, totalPages: meta?.totalPages ?? 1, counts: { ...EMPTY_COUNTS, ...(meta?.counts ?? {}) } },
    };
  },
  get: (id: string) => apiClient<ApiOrderDetail>(`/me/orders/${encodeURIComponent(id)}`),
  cancel: (id: string, reason?: string) => apiClient<ApiOrderDetail>(`/orders/${encodeURIComponent(id)}/cancel`, { method: "POST", data: reason ? { reason } : {} }),
  reschedule: (id: string, data: { scheduledAt: string; note?: string }) => apiClient<ApiOrderDetail>(`/orders/${encodeURIComponent(id)}/reschedule`, { method: "POST", data }),
};

import { apiClient, apiClientEnvelope } from "@/lib/api-client";

export type ApiOrderStatus = "PENDING" | "CONFIRMED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "NO_SHOW";
export type ApiPaymentStatus = "UNPAID" | "PENDING" | "PAID" | "FAILED" | "REFUNDED";
export type OrderCounts = Record<ApiOrderStatus, number>;

export interface Reschedule {
  id: string; status: "PENDING" | "APPROVED" | "REJECTED"; newScheduledAt: string; newEndsAt: string | null; newSlot: string | null;
  note: string | null; decidedAt: string | null; decisionNote: string | null; createdAt: string;
}
export interface ApiOrder {
  id: string; number: string; status: ApiOrderStatus; paymentStatus: ApiPaymentStatus; paymentMethod: "CARD" | "BKASH" | "NAGAD" | "CASH" | null;
  scheduledAt: string | null; endsAt: string | null; date: string | null; slot: string | null; durationMinutes: number | null;
  service: { id: string; title: string; staffCommissionPercent?: number; image: string | null; category: { id: string; name: string } | null };
  provider: { id: string; businessId: string; businessType?: "INDIVIDUAL" | "COMPANY"; name: string; logoUrl: string | null; phone: string | null; city: string | null };
  customer: { id: string; name: string; email: string | null; phone: string | null };
  address: { label: string | null; line1: string; area: string | null; city: string | null } | null;
  notes: string | null; amount: number; platformFee: number; tax: number; travelFee: number; total: number;
  assignedStaff: { id: string; name: string; role: string; phone?: string | null; avatarUrl?: string | null } | null;
  assignedTeam?: { id: string; name: string; role: string; phone?: string | null; avatarUrl?: string | null; isLead: boolean }[];
  startedAt: string | null; completedAt: string | null; cancelledAt: string | null;
  cancelledBy: "CUSTOMER" | "PROVIDER" | "ADMIN" | "SYSTEM" | null; cancelReason: string | null; lateCancellation: boolean;
  pendingReschedule: Reschedule | null; createdAt: string; updatedAt: string;
  /** cash job: the provider must enter the customer's 4-digit code to complete it */
  completionCodeRequired?: boolean;
}
export interface OrderEvent {
  id: string; type: string; title: string; note: string | null; actor: { id: string; name: string; role: string } | null;
  fromStatus: ApiOrderStatus | null; toStatus: ApiOrderStatus | null; internal: boolean; createdAt: string;
}
export interface StaffPayoutLine {
  id: string; staffId: string; staffName: string; staffRole: string;
  amount: number; status: "UNPAID" | "PAID"; note: string; paidAt: string | null;
}
export interface ApiOrderDetail extends ApiOrder { events: OrderEvent[]; reschedules: Reschedule[]; staffPayouts?: StaffPayoutLine[] }

export type OrderSort = "newest" | "oldest" | "scheduled_asc" | "scheduled_desc" | "total_desc" | "total_asc";
export interface OrdersQuery {
  page?: number; limit?: number; search?: string; status?: string; sort?: OrderSort; from?: string; to?: string; paymentStatus?: ApiPaymentStatus | "";
}
export interface OrdersPage {
  items: ApiOrder[];
  meta: { page: number; limit: number; total: number; totalPages: number; counts: OrderCounts };
}
const ZERO: OrderCounts = { PENDING: 0, CONFIRMED: 0, IN_PROGRESS: 0, COMPLETED: 0, CANCELLED: 0, NO_SHOW: 0 };

export interface BlockedDate { id: string; date: string; reason: string | null; createdAt: string }
export type Weekday = "Saturday" | "Sunday" | "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday";
export interface DayHours { open: boolean; from: string; to: string }
export interface Availability {
  timezone: string; hours: Record<Weekday, DayHours>; override: Partial<Record<Weekday, DayHours>>; blockedDates: BlockedDate[];
}
export interface CalendarData { from: string; to: string; timezone: string; orders: ApiOrder[]; blockedDates: BlockedDate[] }

const qs = (q: object) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  return p.size ? `?${p}` : "";
};
const post = <T,>(path: string, data?: unknown) => apiClient<T>(path, { method: "POST", ...(data !== undefined ? { data } : {}) });

export const providerOrdersApi = {
  async list(q: OrdersQuery): Promise<OrdersPage> {
    const r = await apiClientEnvelope<ApiOrder[], OrdersPage["meta"]>(`/provider/orders${qs(q)}`);
    const items = r.data ?? [];
    const m = r.meta;
    return { items, meta: { page: 1, limit: items.length, total: items.length, totalPages: 1, ...m, counts: { ...ZERO, ...(m?.counts ?? {}) } } };
  },
  get: (id: string) => apiClient<ApiOrderDetail>(`/provider/orders/${id}`),
  accept: (id: string, staffId?: string | null, staffIds?: string[]) =>
    post<ApiOrderDetail>(`/orders/${id}/accept`, staffIds?.length ? { staffId, staffIds } : staffId ? { staffId } : undefined),
  start: (id: string) => post<ApiOrderDetail>(`/orders/${id}/start`),
  complete: (id: string, code?: string) => post<ApiOrderDetail>(`/orders/${id}/complete`, code ? { code } : undefined),
  noShow: (id: string) => post<ApiOrderDetail>(`/orders/${id}/no-show`),
  decline: (id: string, reason: string) => post<ApiOrderDetail>(`/orders/${id}/decline`, { reason }),
  cancel: (id: string, reason: string) => post<ApiOrderDetail>(`/orders/${id}/cancel`, { reason }),
  assignStaff: (id: string, staffId: string | null) => post<ApiOrderDetail>(`/provider/orders/${id}/assign-staff`, { staffId }),
  decideReschedule: (id: string, decision: "approve" | "reject", note?: string) =>
    post<ApiOrderDetail>(`/provider/reschedules/${id}/${decision}`, note ? { note } : {}),
  calendar: (from: string, to: string) => apiClient<CalendarData>(`/provider/calendar${qs({ from, to })}`),
  availability: () => apiClient<Availability>("/provider/calendar/availability"),
  saveAvailability: (data: { override?: Availability["override"]; blockedDates?: { date: string; reason?: string }[] }) =>
    apiClient<Availability>("/provider/calendar/availability", { method: "PUT", data }),
  addBlockedDate: (date: string, reason?: string) => post<BlockedDate>("/provider/calendar/blocked-dates", { date, ...(reason ? { reason } : {}) }),
  removeBlockedDate: (id: string) => apiClient<null>(`/provider/calendar/blocked-dates/${id}`, { method: "DELETE" }),
};

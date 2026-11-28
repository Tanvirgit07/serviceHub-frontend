import { apiClient, apiClientEnvelope, apiClientText } from "@/lib/api-client";
import type { ApiOrderStatus, ApiPaymentMethod } from "@/features/orders/api";

export { statusOf } from "@/features/orders/api";

export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "PARTIALLY_REFUNDED" | "REFUNDED";
export type RefundStatus = "REQUESTED" | "APPROVED" | "REJECTED" | "PROCESSED";

export interface ApiRefund {
  id: string; number: string; paymentId: string; orderId: string; amount: number; reason: string; status: RefundStatus;
  requestedByRole: "CUSTOMER" | "PROVIDER" | "ADMIN" | "SYSTEM"; decidedAt: string | null; decisionNote: string | null;
  processedAt: string | null; createdAt: string;
}
export interface ApiPayment {
  id: string; number: string; receiptNo: string | null; status: PaymentStatus; method: ApiPaymentMethod; /** how the customer actually paid ("bKash", "Visa card ••••1111", "Bangla QR"); null for older payments / cash */ channel?: string | null;
  amount: number; currency: string; refundedAmount: number; refundable: number; gateway: string; gatewayRef: string | null;
  failureReason: string | null; paidAt: string | null; failedAt: string | null; createdAt: string;
  order: { id: string; number: string; status: ApiOrderStatus; scheduledAt: string | null; slot: string | null };
  service: { id: string; title: string }; provider: { id: string; name: string };
}
export interface ApiPaymentDetail extends ApiPayment { refunds: ApiRefund[] }

export interface CheckoutResult {
  payment: ApiPayment; next: "redirect" | "cash_on_service";
  session: { id: string; provider: string; checkoutUrl: string; expiresAt: string } | null;
}
export interface SandboxResult { outcome: "success" | "failed" | "pending"; payment: ApiPaymentDetail }

export type PaymentSort = "newest" | "oldest" | "amount_desc" | "amount_asc";
export interface PaymentQuery { page?: number; limit?: number; search?: string; status?: string; method?: string; from?: string; to?: string; sort?: PaymentSort }
export interface PaymentListMeta {
  page: number; limit: number; total: number; totalPages: number;
  counts: Record<PaymentStatus, number>; totals: { collected: number; refunded: number };
}
export interface PaymentPage { items: ApiPayment[]; meta: PaymentListMeta }
export interface RefundPage { items: ApiRefund[]; meta: { page: number; limit: number; total: number; totalPages: number } }

const EMPTY_COUNTS: Record<PaymentStatus, number> = { PENDING: 0, PAID: 0, FAILED: 0, PARTIALLY_REFUNDED: 0, REFUNDED: 0 };

const qs = (q: object) => {
  const p = new URLSearchParams();
  Object.entries(q).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== "") p.set(k, String(v)); });
  const s = p.toString();
  return s ? `?${s}` : "";
};
const id = encodeURIComponent;

export const paymentsApi = {
  checkout: (data: { orderId: string; method: ApiPaymentMethod; gateway?: string }) => apiClient<CheckoutResult>("/payments/checkout", { method: "POST", data }),
  sandboxComplete: (data: { paymentId: string; cardNumber?: string }) => apiClient<SandboxResult>("/payments/sandbox/complete", { method: "POST", data }),
  async list(q: PaymentQuery): Promise<PaymentPage> {
    const r = await apiClientEnvelope<ApiPayment[], Partial<PaymentListMeta>>(`/me/payments${qs(q)}`);
    const m = r.meta ?? {};
    return {
      items: r.data ?? [],
      meta: {
        page: m.page ?? 1, limit: m.limit ?? 10, total: m.total ?? 0, totalPages: m.totalPages ?? 1,
        counts: { ...EMPTY_COUNTS, ...(m.counts ?? {}) }, totals: { collected: m.totals?.collected ?? 0, refunded: m.totals?.refunded ?? 0 },
      },
    };
  },
  get: (paymentId: string) => apiClient<ApiPaymentDetail>(`/me/payments/${id(paymentId)}`),
  /** The printable receipt as a self-contained HTML page (needs the Bearer token, so it can't be a plain link). */
  receiptHtml: (paymentId: string) => apiClientText(`/payments/${id(paymentId)}/receipt`),
  requestRefund: (orderId: string, data: { reason: string; amount?: number }) =>
    apiClient<ApiRefund>(`/orders/${id(orderId)}/refund-request`, { method: "POST", data }),
  async refunds(page: number, limit = 10): Promise<RefundPage> {
    const r = await apiClientEnvelope<ApiRefund[], Partial<RefundPage["meta"]>>(`/me/refunds${qs({ page, limit })}`);
    const m = r.meta ?? {};
    return { items: r.data ?? [], meta: { page: m.page ?? 1, limit: m.limit ?? limit, total: m.total ?? 0, totalPages: m.totalPages ?? 1 } };
  },
};

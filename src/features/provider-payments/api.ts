import { apiClient, apiClientEnvelope } from "@/lib/api-client";

export interface Earnings {
  currency: string; timezone: string;
  balance: { available: number; pending: number; reserved: number; owed: number; ledger: number };
  /** cash jobs: what the provider owes from them, and the amount at which new cash bookings pause (0 = no limit) */
  cash?: { owed: number; limit: number; paused: boolean };
  lifetime: { earned: number; commission: number; gross: number; orders: number; paidOut: number };
  byService: { serviceId: string; title: string; orders: number; earned: number }[];
  monthly: { month: string; orders: number; earned: number }[];
}

export type TxnType = "earning" | "release" | "cash_commission" | "refund" | "payout";
export interface ProviderTxn {
  id: string; transactionId: string; type: TxnType; kind: string; bucket: "pending" | "available"; direction: "CREDIT" | "DEBIT";
  amount: number; currency: string; description: string; order: { id: string; number: string; service: string | null } | null;
  payoutNumber: string | null; createdAt: string;
}
export interface TxnQuery { page?: number; limit?: number; kind?: string; bucket?: string; direction?: string; search?: string; from?: string; to?: string; sort?: string }
export interface PageMeta { page: number; limit: number; total: number; totalPages: number }
export interface TxnPage { items: ProviderTxn[]; meta: PageMeta }

export type MethodType = "BANK" | "BKASH" | "NAGAD";
export interface PayoutMethod { id: string; type: MethodType; label: string; last4: string; masked: string; isDefault: boolean; createdAt: string }
export interface MethodInput {
  type?: MethodType; label?: string; accountName?: string; accountNumber?: string; bankName?: string; branch?: string; isDefault?: boolean;
}

export type PayoutStatus = "REQUESTED" | "APPROVED" | "REJECTED" | "PROCESSING" | "PAID";
export interface Payout {
  id: string; number: string; amount: number; currency: string; status: PayoutStatus; method: PayoutMethod | null; reference: string | null;
  requestedAt: string; decidedAt: string | null; decisionNote: string | null; processedAt: string | null;
}
export interface PayoutQuery { page?: number; limit?: number; status?: string; search?: string; from?: string; to?: string; sort?: string }
export interface PayoutsPage {
  items: Payout[];
  meta: PageMeta & { counts: Partial<Record<PayoutStatus, number>>; totals: { open: number; paid: number } };
}

const qs = (q: object) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  return p.size ? `?${p}` : "";
};
const pageMeta = (m: Partial<PageMeta> | undefined, n: number): PageMeta => ({ page: 1, limit: n, total: n, totalPages: 1, ...m });

export interface StripeConnectStatus {
  configured: boolean;
  connected: boolean;
  onboarded: boolean;
  stripeAccountId: string | null;
  payoutsEnabled: boolean;
  chargesEnabled: boolean;
}

export const providerPaymentsApi = {
  earnings: () => apiClient<Earnings>("/provider/earnings"),
  async transactions(q: TxnQuery): Promise<TxnPage> {
    const r = await apiClientEnvelope<ProviderTxn[], Partial<PageMeta>>(`/provider/transactions${qs(q)}`);
    const items = r.data ?? [];
    return { items, meta: pageMeta(r.meta, items.length) };
  },
  async payouts(q: PayoutQuery): Promise<PayoutsPage> {
    const r = await apiClientEnvelope<Payout[], Partial<PayoutsPage["meta"]>>(`/provider/payouts${qs(q)}`);
    const items = r.data ?? [];
    const m = r.meta;
    return { items, meta: { ...pageMeta(m, items.length), counts: m?.counts ?? {}, totals: { open: 0, paid: 0, ...(m?.totals ?? {}) } } };
  },
  requestPayout: (data: { amount: number; methodId: string }) => apiClient<Payout>("/provider/payouts", { method: "POST", data }),
  methods: () => apiClient<PayoutMethod[]>("/provider/payout-methods"),
  createMethod: (data: MethodInput) => apiClient<PayoutMethod>("/provider/payout-methods", { method: "POST", data }),
  updateMethod: (id: string, data: MethodInput) => apiClient<PayoutMethod>(`/provider/payout-methods/${id}`, { method: "PATCH", data }),
  deleteMethod: (id: string) => apiClient<null>(`/provider/payout-methods/${id}`, { method: "DELETE" }),
  stripeStatus: () => apiClient<StripeConnectStatus>("/provider/payout-methods/stripe/status"),
  stripeConnect: () => apiClient<{ url: string; stripeAccountId: string }>("/provider/payout-methods/stripe/connect", { method: "POST" }),
  stripeDashboard: () => apiClient<{ url: string }>("/provider/payout-methods/stripe/dashboard", { method: "POST" }),
<<<<<<< HEAD
  payDue: (data?: { amount?: number; gateway?: "stripe" | "sandbox" }) =>
    apiClient<{ mode: "redirect" | "settled"; amount: number; currency: string; url: string | null }>("/provider/earnings/pay-due", { method: "POST", data: data ?? {} }),
  confirmPayDue: (sessionId: string) =>
    apiClient<{ alreadySettled: boolean; amount: number; currency: string }>("/provider/earnings/pay-due/confirm", { method: "POST", data: { sessionId } }),
=======
>>>>>>> 0a89c6d572274d841583bb5ae991eb5db7834737
};

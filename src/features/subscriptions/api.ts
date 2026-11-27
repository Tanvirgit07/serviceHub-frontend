import { apiClient, apiClientEnvelope } from "@/lib/api-client";

export type Interval = "MONTHLY" | "YEARLY";
export interface Plan {
  id: string; key: string; name: string; description: string; monthlyPrice: number; yearlyPrice: number; commissionDiscount: number; maxServices: number; maxStaff: number;
  features: string[]; trialDays: number; isActive: boolean; isPopular: boolean; isDefault: boolean;
}
export interface Invoice {
  id: string; number: string; planName: string; interval: Interval; amount: number; credit: number; currency: string; status: "PAID" | "PENDING" | "FAILED" | "VOID";
  periodStart: string; periodEnd: string; paidAt: string | null; reference: string | null; createdAt: string;
}
export interface MySubscription {
  plan: Plan; isFree: boolean; billingMode: "sandbox" | "manual"; trialAvailable: boolean;
  subscription: {
    id: string; number: string; status: "TRIALING" | "ACTIVE" | "EXPIRED" | "CANCELLED"; interval: Interval; startedAt: string; currentPeriodStart: string; currentPeriodEnd: string; trialEndsAt: string | null;
    cancelAtPeriodEnd: boolean; pendingPlan: { id: string; name: string; interval: Interval } | null;
  } | null;
  pendingInvoice: Invoice | null;
  usage: { services: { used: number; max: number }; staff: { used: number; max: number } };
  invoices: Invoice[];
}
export interface InvoicePage { items: Invoice[]; meta: { page: number; limit: number; total: number; totalPages: number } }

export const subscriptionsApi = {
  plans: () => apiClient<Plan[]>("/plans"),
  mine: () => apiClient<MySubscription>("/provider/subscription"),
  subscribe: (data: { planId: string; interval: Interval }) => apiClient<MySubscription>("/provider/subscription", { method: "POST", data }),
  cancel: (reason?: string) => apiClient<MySubscription>("/provider/subscription/cancel", { method: "POST", data: reason ? { reason } : {} }),
  resume: () => apiClient<MySubscription>("/provider/subscription/resume", { method: "POST", data: {} }),
  voidInvoice: (id: string) => apiClient<MySubscription>(`/provider/subscription/invoices/${id}`, { method: "DELETE" }),
  async invoices(page = 1): Promise<InvoicePage> {
    const r = await apiClientEnvelope<Invoice[], Partial<InvoicePage["meta"]>>(`/provider/subscription/invoices?page=${page}&limit=10`);
    const items = r.data ?? [];
    return { items, meta: { page: 1, limit: 10, total: items.length, totalPages: 1, ...(r.meta ?? {}) } };
  },
};

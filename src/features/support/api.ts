import { API_BASE_URL, apiClient, apiClientEnvelope, getAccessToken } from "@/lib/api-client";

export type TicketStatus = "OPEN" | "IN_REVIEW" | "RESOLVED" | "CLOSED";
export interface PageMeta { page: number; limit: number; total: number; totalPages: number }
export interface Attachment { url: string; name: string }
export interface Ticket {
  id: string; number: string; subject: string; category: string; status: TicketStatus; priority: string;
  order: { id: string; number: string } | null; messageCount: number; awaitingStaff: boolean;
  createdAt: string; updatedAt: string; lastMessageAt: string; resolvedAt: string | null; closedAt: string | null; csat: number | null;
}
export interface TicketMessage { id: string; authorId: string | null; authorRole: "CUSTOMER" | "PROVIDER" | "ADMIN"; authorName: string; body: string; attachments: Attachment[]; createdAt: string }
export interface TicketDetail extends Ticket { messages: TicketMessage[] }
export interface TicketPage { items: Ticket[]; meta: PageMeta & { counts: Record<TicketStatus, number> } }
export interface TicketQuery { page?: number; limit?: number; status?: TicketStatus; search?: string }
export interface NewTicket { category: string; subject: string; message: string; orderId?: string; attachments?: Attachment[] }

export type DisputeStatus = "OPEN" | "UNDER_REVIEW" | "ESCALATED" | "RESOLVED";
export type DisputeReason = "LATE_ARRIVAL" | "POOR_QUALITY" | "NO_SHOW" | "OVERCHARGE" | "DAMAGE" | "OTHER";
export const DISPUTE_REASONS: { value: DisputeReason; label: string }[] = [
  { value: "LATE_ARRIVAL", label: "Late arrival" }, { value: "POOR_QUALITY", label: "Poor quality" }, { value: "NO_SHOW", label: "No-show" },
  { value: "OVERCHARGE", label: "Overcharge" }, { value: "DAMAGE", label: "Damage" }, { value: "OTHER", label: "Something else" },
];
export interface Dispute {
  id: string; number: string; status: DisputeStatus; reason: DisputeReason; reasonLabel: string; description: string; amount: number; raisedByRole: "CUSTOMER" | "PROVIDER";
  order: { id: string; number: string; status: string; total: number; service: string }; customer: { id: string; name: string }; provider: { id: string; name: string };
  resolution: "REFUND" | "PARTIAL_REFUND" | "DISMISS" | null; resolutionAmount: number | null; resolutionNote: string | null; resolvedAt: string | null; createdAt: string; updatedAt: string;
}
export interface DisputeMessage { id: string; authorId: string | null; authorRole: "CUSTOMER" | "PROVIDER" | "ADMIN"; authorName: string; body: string; createdAt: string }
export interface Evidence { id: string; uploaderRole: string; url: string; fileName: string; mimeType: string | null; size: number; createdAt: string }
export interface DisputeDetail extends Dispute { messages: DisputeMessage[]; evidence: Evidence[]; timeline: { id: string; label: string; createdAt: string }[] }

const qs = (q: object) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  return p.size ? `?${p}` : "";
};
const meta = (m: Partial<PageMeta> | undefined, n: number): PageMeta => ({ page: 1, limit: n, total: n, totalPages: 1, ...m });

/** multipart upload with the same token handling as the JSON client */
async function upload<T>(path: string, file: File): Promise<T> {
  const send = async (token: string | null) => {
    const form = new FormData(); form.append("file", file);
    return fetch(`${API_BASE_URL}${path}`, { method: "POST", headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form });
  };
  let res = await send(await getAccessToken());
  if (res.status === 401) res = await send(await getAccessToken(true));
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.success === false) throw new Error(json?.message || "Upload failed");
  return json.data as T;
}

export const supportApi = {
  async tickets(q: TicketQuery): Promise<TicketPage> {
    const r = await apiClientEnvelope<Ticket[], Partial<TicketPage["meta"]>>(`/me/tickets${qs(q)}`);
    const items = r.data ?? [];
    return { items, meta: { ...meta(r.meta, items.length), counts: { OPEN: 0, IN_REVIEW: 0, RESOLVED: 0, CLOSED: 0, ...(r.meta?.counts ?? {}) } } };
  },
  ticket: (ref: string) => apiClient<TicketDetail>(`/tickets/${encodeURIComponent(ref)}`),
  create: (data: NewTicket) => apiClient<Ticket>("/tickets", { method: "POST", data }),
  reply: (ref: string, data: { body: string; attachments?: Attachment[] }) => apiClient<TicketDetail>(`/tickets/${encodeURIComponent(ref)}/messages`, { method: "POST", data }),
  close: (ref: string, csat?: number) => apiClient<TicketDetail>(`/tickets/${encodeURIComponent(ref)}/close`, { method: "POST", data: csat ? { csat } : {} }),
  attach: (file: File) => upload<Attachment>("/tickets/attachments", file),

  async disputes(page = 1): Promise<{ items: Dispute[]; meta: PageMeta }> {
    const r = await apiClientEnvelope<Dispute[], Partial<PageMeta>>(`/me/disputes${qs({ page, limit: 20 })}`);
    const items = r.data ?? [];
    return { items, meta: meta(r.meta, items.length) };
  },
  dispute: (ref: string) => apiClient<DisputeDetail>(`/disputes/${encodeURIComponent(ref)}`),
  openDispute: (orderId: string, data: { reason: DisputeReason; description: string }) => apiClient<DisputeDetail>(`/orders/${orderId}/dispute`, { method: "POST", data }),
  disputeMessage: (ref: string, body: string) => apiClient<DisputeDetail>(`/disputes/${encodeURIComponent(ref)}/messages`, { method: "POST", data: { body } }),
  evidence: (ref: string, file: File) => upload<Evidence>(`/disputes/${encodeURIComponent(ref)}/evidence`, file),
};

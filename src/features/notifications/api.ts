import { apiClient, apiClientEnvelope, API_BASE_URL, getAccessToken } from "@/lib/api-client";

export type NotificationType = "BOOKING" | "PAYMENT" | "MESSAGE" | "REVIEW" | "REFUND" | "SYSTEM";
export interface AppNotification {
  id: string; type: NotificationType; title: string; body: string; href: string | null; event: string;
  read: boolean; readAt: string | null; createdAt: string;
}
export interface PageMeta { page: number; limit: number; total: number; totalPages: number }
export interface NotificationPage { items: AppNotification[]; meta: PageMeta & { unread: number } }
export interface NotificationQuery { page?: number; limit?: number; type?: NotificationType; unread?: boolean }
export interface UnreadCounts { notifications: number; messages: number }

export interface ChatParty { id: string; businessId: string | null; name: string; avatarUrl: string | null; role: "CUSTOMER" | "PROVIDER" }
export interface Conversation {
  id: string; orderId: string | null; with: ChatParty; createdAt: string;
  lastMessage: { preview: string; at: string; mine: boolean } | null; unread: number;
}
export interface ChatMessage { id: string; conversationId: string; senderId: string; body: string; read: boolean; readAt: string | null; createdAt: string }
export interface ConversationPage { items: Conversation[]; meta: PageMeta & { unread: number } }
export interface MessagePage { items: ChatMessage[]; meta: { limit: number; hasMore: boolean } }

const qs = (q: object) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  return p.size ? `?${p}` : "";
};
const meta = (m: Partial<PageMeta> | undefined, n: number): PageMeta => ({ page: 1, limit: n, total: n, totalPages: 1, ...m });

export const notificationsApi = {
  async list(q: NotificationQuery): Promise<NotificationPage> {
    const r = await apiClientEnvelope<AppNotification[], Partial<NotificationPage["meta"]>>(`/me/notifications${qs(q)}`);
    const items = r.data ?? [];
    return { items, meta: { ...meta(r.meta, items.length), unread: r.meta?.unread ?? 0 } };
  },
  unread: () => apiClient<UnreadCounts>("/me/notifications/unread-count"),
  read: (id: string) => apiClient<{ unread: number }>(`/me/notifications/${id}/read`, { method: "PATCH", data: {} }),
  readAll: () => apiClient<{ updated: number; unread: number }>("/me/notifications/read-all", { method: "PATCH", data: {} }),
  remove: (id: string) => apiClient<null>(`/me/notifications/${id}`, { method: "DELETE" }),

  async conversations(page = 1): Promise<ConversationPage> {
    const r = await apiClientEnvelope<Conversation[], Partial<ConversationPage["meta"]>>(`/conversations${qs({ page, limit: 50 })}`);
    const items = r.data ?? [];
    return { items, meta: { ...meta(r.meta, items.length), unread: r.meta?.unread ?? 0 } };
  },
  start: (data: { participantId: string; orderId?: string; message?: string }) => apiClient<Conversation>("/conversations", { method: "POST", data }),
  async messages(id: string, before?: string): Promise<MessagePage> {
    const r = await apiClientEnvelope<ChatMessage[], MessagePage["meta"]>(`/conversations/${id}/messages${qs({ before, limit: 30 })}`);
    return { items: r.data ?? [], meta: { limit: 30, hasMore: false, ...(r.meta ?? {}) } };
  },
  send: (id: string, body: string) => apiClient<ChatMessage>(`/conversations/${id}/messages`, { method: "POST", data: { body } }),
  markRead: (id: string) => apiClient<{ unread: number }>(`/conversations/${id}/read`, { method: "PATCH", data: {} }),
  async uploadChatMedia(file: File): Promise<{ url: string; name: string; mimeType: string; size: number }> {
    const token = await getAccessToken();
    const body = new FormData();
    body.append("file", file);
    const res = await fetch(`${API_BASE_URL}/conversations/upload`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body,
    });
    const json = (await res.json().catch(() => null)) as { data?: { url: string; name: string; mimeType: string; size: number }; message?: string } | null;
    if (!res.ok || !json?.data) throw new Error(json?.message || "Could not upload attachment");
    return json.data;
  },
};

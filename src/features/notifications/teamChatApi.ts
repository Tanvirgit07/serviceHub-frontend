"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient, apiClientEnvelope, API_BASE_URL, getAccessToken } from "@/lib/api-client";
import { USE_BACKEND_NOTIFICATIONS } from "@/lib/flags";

export interface TeamMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  read: boolean;
  readAt: string | null;
  createdAt: string;
  staffMemberId?: string;
}

export interface TeamThreadItem {
  staffMemberId: string;
  conversationId: string | null;
  accountId: string | null;
  name: string;
  role: string;
  avatarUrl: string | null;
  status: string;
  invitePending: boolean;
  lastMessage: { preview: string; at: string; mine: boolean } | null;
  unread: number;
}

export interface StaffTeamThread {
  conversationId: string;
  staffMemberId: string;
  business: {
    id: string;
    accountId: string;
    name: string;
    logoUrl: string | null;
  };
  unread: number;
  lastMessage: { preview: string; at: string; mine: boolean } | null;
}

export interface TeamMessagePage {
  items: TeamMessage[];
  meta: { limit: number; hasMore: boolean; conversationId?: string };
}

export interface ProviderTeamListResponse {
  items: TeamThreadItem[];
  meta: { unread: number; total: number };
}

export const teamChatApi = {
  async providerList(): Promise<ProviderTeamListResponse> {
    const r = await apiClientEnvelope<TeamThreadItem[], { unread?: number; total?: number }>("/provider/team-chat");
    const items = r.data ?? [];
    return {
      items,
      meta: {
        unread: r.meta?.unread ?? items.reduce((s, x) => s + x.unread, 0),
        total: r.meta?.total ?? items.length,
      },
    };
  },
  async providerMessages(staffId: string, before?: string): Promise<TeamMessagePage> {
    const q = before ? `?before=${encodeURIComponent(before)}&limit=30` : "?limit=30";
    const r = await apiClientEnvelope<TeamMessage[], TeamMessagePage["meta"]>(`/provider/team-chat/${staffId}/messages${q}`);
    return { items: r.data ?? [], meta: { limit: 30, hasMore: false, ...(r.meta ?? {}) } };
  },
  providerSend: (staffId: string, body: string) =>
    apiClient<TeamMessage>(`/provider/team-chat/${staffId}/messages`, { method: "POST", data: { body } }),
  providerMarkRead: (staffId: string) =>
    apiClient<{ readAt: string; unread: number }>(`/provider/team-chat/${staffId}/read`, { method: "PATCH", data: {} }),

  staffThread: () => apiClient<StaffTeamThread>("/staff/team-chat"),
  async staffMessages(before?: string): Promise<TeamMessagePage> {
    const q = before ? `?before=${encodeURIComponent(before)}&limit=30` : "?limit=30";
    const r = await apiClientEnvelope<TeamMessage[], TeamMessagePage["meta"]>(`/staff/team-chat/messages${q}`);
    return { items: r.data ?? [], meta: { limit: 30, hasMore: false, ...(r.meta ?? {}) } };
  },
  staffSend: (body: string) => apiClient<TeamMessage>("/staff/team-chat/messages", { method: "POST", data: { body } }),
  staffMarkRead: () => apiClient<{ readAt: string; unread: number }>("/staff/team-chat/read", { method: "PATCH", data: {} }),

  async uploadMedia(file: File): Promise<{ url: string; name: string; mimeType: string; size: number }> {
    const token = await getAccessToken();
    const body = new FormData();
    body.append("file", file);
    const res = await fetch(`${API_BASE_URL}/team-chat/upload`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body,
    });
    const json = (await res.json().catch(() => null)) as {
      data?: { url: string; name: string; mimeType: string; size: number };
      message?: string;
    } | null;
    if (!res.ok || !json?.data) throw new Error(json?.message || "Could not upload attachment");
    return json.data;
  },
};

export const teamChatKeys = {
  all: ["team-chat"] as const,
  providerList: ["team-chat", "provider-list"] as const,
  providerMessages: (staffId: string) => ["team-chat", "provider-messages", staffId] as const,
  staffThread: ["team-chat", "staff-thread"] as const,
  staffMessages: ["team-chat", "staff-messages"] as const,
};

export function useProviderTeamThreads(enabled = true) {
  return useQuery({
    queryKey: teamChatKeys.providerList,
    queryFn: teamChatApi.providerList,
    enabled: USE_BACKEND_NOTIFICATIONS && enabled,
    staleTime: 10_000,
    refetchInterval: 30_000,
  });
}

export function useProviderTeamMessages(staffId: string | null) {
  return useQuery({
    queryKey: teamChatKeys.providerMessages(staffId ?? "_"),
    queryFn: () => teamChatApi.providerMessages(staffId!),
    enabled: USE_BACKEND_NOTIFICATIONS && Boolean(staffId),
    staleTime: 5_000,
  });
}

export function useProviderTeamMutations() {
  const qc = useQueryClient();
  const send = useMutation({
    mutationFn: ({ staffId, body }: { staffId: string; body: string }) => teamChatApi.providerSend(staffId, body),
    onSuccess: (_, { staffId }) => {
      qc.invalidateQueries({ queryKey: teamChatKeys.providerMessages(staffId) });
      qc.invalidateQueries({ queryKey: teamChatKeys.providerList });
    },
  });
  const markRead = useMutation({
    mutationFn: (staffId: string) => teamChatApi.providerMarkRead(staffId),
    onSuccess: (_, staffId) => {
      qc.invalidateQueries({ queryKey: teamChatKeys.providerList });
      qc.invalidateQueries({ queryKey: teamChatKeys.providerMessages(staffId) });
    },
  });
  return { send, markRead };
}

export function useStaffTeamThread(enabled = true) {
  return useQuery({
    queryKey: teamChatKeys.staffThread,
    queryFn: teamChatApi.staffThread,
    enabled: USE_BACKEND_NOTIFICATIONS && enabled,
    staleTime: 10_000,
    refetchInterval: 30_000,
  });
}

export function useStaffTeamMessages(enabled = true) {
  return useQuery({
    queryKey: teamChatKeys.staffMessages,
    queryFn: () => teamChatApi.staffMessages(),
    enabled: USE_BACKEND_NOTIFICATIONS && enabled,
    staleTime: 5_000,
  });
}

export function useStaffTeamMutations() {
  const qc = useQueryClient();
  const send = useMutation({
    mutationFn: (body: string) => teamChatApi.staffSend(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: teamChatKeys.staffMessages });
      qc.invalidateQueries({ queryKey: teamChatKeys.staffThread });
    },
  });
  const markRead = useMutation({
    mutationFn: () => teamChatApi.staffMarkRead(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: teamChatKeys.staffThread });
      qc.invalidateQueries({ queryKey: teamChatKeys.staffMessages });
    },
  });
  return { send, markRead };
}

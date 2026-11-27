"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { USE_BACKEND_NOTIFICATIONS } from "@/lib/flags";
import { notificationsApi, type NotificationQuery, type UnreadCounts } from "./api";

export const notifKeys = {
  all: ["notif-live"] as const,
  list: (q: NotificationQuery) => ["notif-live", "list", q] as const,
  unread: ["notif-live", "unread"] as const,
  conversations: ["notif-live", "conversations"] as const,
  messages: (id: string) => ["notif-live", "messages", id] as const,
};
const onError = (e: Error) => toast.error(e.message || "Something went wrong");

export const useNotifications = (q: NotificationQuery, enabled = true) =>
  useQuery({ queryKey: notifKeys.list(q), queryFn: () => notificationsApi.list(q), enabled: USE_BACKEND_NOTIFICATIONS && enabled, placeholderData: keepPreviousData, staleTime: 10_000, retry: 1 });

/** Bell + sidebar badges. The realtime stream keeps it fresh; the interval is only a safety net if the stream is blocked. */
export const useUnreadCounts = () =>
  useQuery<UnreadCounts>({ queryKey: notifKeys.unread, queryFn: notificationsApi.unread, enabled: USE_BACKEND_NOTIFICATIONS, staleTime: 30_000, refetchInterval: 120_000, retry: 1 });

export function useNotificationMutations() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: notifKeys.all });
  return {
    read: useMutation({ mutationFn: (id: string) => notificationsApi.read(id), onSettled: refresh }),
    readAll: useMutation({ mutationFn: notificationsApi.readAll, onSuccess: () => toast.success("All caught up"), onError, onSettled: refresh }),
    remove: useMutation({ mutationFn: (id: string) => notificationsApi.remove(id), onError, onSettled: refresh }),
  };
}

export const useConversations = () =>
  useQuery({ queryKey: notifKeys.conversations, queryFn: () => notificationsApi.conversations(), enabled: USE_BACKEND_NOTIFICATIONS, staleTime: 10_000, retry: 1 });

export const useThread = (id: string | null) =>
  useQuery({ queryKey: notifKeys.messages(id ?? ""), queryFn: () => notificationsApi.messages(id as string), enabled: USE_BACKEND_NOTIFICATIONS && !!id, staleTime: 0, retry: 1 });

export function useChatMutations() {
  const qc = useQueryClient();
  const refresh = (id?: string) => { qc.invalidateQueries({ queryKey: notifKeys.conversations }); if (id) qc.invalidateQueries({ queryKey: notifKeys.messages(id) }); qc.invalidateQueries({ queryKey: notifKeys.unread }); };
  return {
    send: useMutation({ mutationFn: (v: { id: string; body: string }) => notificationsApi.send(v.id, v.body), onError, onSettled: (_d, _e, v) => refresh(v.id) }),
    start: useMutation({ mutationFn: notificationsApi.start, onError, onSettled: () => refresh() }),
    markRead: useMutation({ mutationFn: (id: string) => notificationsApi.markRead(id), onSettled: (_d, _e, id) => refresh(id) }),
  };
}

"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { getAccessToken } from "@/lib/api-client";
import { USE_BACKEND_NOTIFICATIONS } from "@/lib/flags";
import { connectSocket, disconnectSocket } from "@/lib/socket";
import { notifKeys } from "./hooks";
import { teamChatKeys } from "./teamChatApi";
import type { AppNotification, UnreadCounts } from "./api";

/**
 * Keeps one Socket.IO connection open while the user is signed in and feeds events into React Query:
 * notifications, unread counters, live chat, orders, service requests, and disputes update automatically.
 */
export default function RealtimeProvider({ children }: { children?: React.ReactNode }) {
  const qc = useQueryClient();
  const { status } = useSession();

  useEffect(() => {
    if (!USE_BACKEND_NOTIFICATIONS || status !== "authenticated") {
      disconnectSocket();
      return;
    }

    let cancelled = false;
    let cleanupListeners: (() => void) | undefined;

    (async () => {
      const token = await getAccessToken();
      if (cancelled || !token) return;
      const socket = connectSocket(token);

      const onNotification = (n: AppNotification) => {
        toast(n.title, { description: n.body || undefined });
        qc.invalidateQueries({ queryKey: [...notifKeys.all, "list"] });
      };

      const onUnread = (d: Partial<UnreadCounts>) => {
        qc.setQueryData<UnreadCounts>(notifKeys.unread, (old) => ({
          notifications: d.notifications ?? old?.notifications ?? 0,
          messages: d.messages ?? old?.messages ?? 0,
        }));
        qc.invalidateQueries({ queryKey: [...notifKeys.all, "list"] });
      };

      const onMessage = (m: { conversationId: string }) => {
        qc.invalidateQueries({ queryKey: notifKeys.messages(m.conversationId) });
        qc.invalidateQueries({ queryKey: notifKeys.conversations });
      };

      const onRead = (m: { conversationId: string }) => {
        qc.invalidateQueries({ queryKey: notifKeys.messages(m.conversationId) });
      };

      const onTeamMessage = (m: {
        id?: string;
        conversationId?: string;
        senderId?: string;
        body?: string;
        read?: boolean;
        readAt?: string | null;
        createdAt?: string;
        staffMemberId?: string;
      }) => {
        if (m.staffMemberId) {
          qc.invalidateQueries({ queryKey: teamChatKeys.providerMessages(m.staffMemberId) });
        }
        qc.invalidateQueries({ queryKey: teamChatKeys.providerList });
        qc.invalidateQueries({ queryKey: teamChatKeys.staffMessages });
        qc.invalidateQueries({ queryKey: teamChatKeys.staffThread });
        qc.invalidateQueries({ queryKey: notifKeys.unread });
      };

      const onTeamRead = (m: { staffMemberId?: string }) => {
        if (m.staffMemberId) {
          qc.invalidateQueries({ queryKey: teamChatKeys.providerMessages(m.staffMemberId) });
        }
        qc.invalidateQueries({ queryKey: teamChatKeys.staffMessages });
      };

      const onTeamUnread = () => {
        qc.invalidateQueries({ queryKey: teamChatKeys.providerList });
        qc.invalidateQueries({ queryKey: teamChatKeys.staffThread });
      };

      const onOrderUpdated = () => {
        qc.invalidateQueries({ queryKey: ["orders"] });
        qc.invalidateQueries({ queryKey: ["provider-orders"] });
        qc.invalidateQueries({ queryKey: ["provider-payments"] });
      };

      const onServiceRequestEvent = () => {
        qc.invalidateQueries({ queryKey: ["service-requests"] });
      };

      const onDisputeUpdated = () => {
        qc.invalidateQueries({ queryKey: ["support"] });
        qc.invalidateQueries({ queryKey: ["disputes"] });
      };

      const onConnectError = async (err: Error) => {
        if (/expired|token|auth/i.test(err.message)) {
          const fresh = await getAccessToken(true);
          if (!cancelled && fresh) {
            socket.auth = { token: fresh };
            socket.connect();
          }
        }
      };

      socket.on("notification", onNotification);
      socket.on("unread", onUnread);
      socket.on("message", onMessage);
      socket.on("read", onRead);
      socket.on("team:message", onTeamMessage);
      socket.on("team:read", onTeamRead);
      socket.on("team:unread", onTeamUnread);
      socket.on("order:updated", onOrderUpdated);
      socket.on("service_request:created", onServiceRequestEvent);
      socket.on("service_request:offer", onServiceRequestEvent);
      socket.on("service_request:accepted", onServiceRequestEvent);
      socket.on("dispute:updated", onDisputeUpdated);
      socket.on("connect_error", onConnectError);

      cleanupListeners = () => {
        socket.off("notification", onNotification);
        socket.off("unread", onUnread);
        socket.off("message", onMessage);
        socket.off("read", onRead);
        socket.off("team:message", onTeamMessage);
        socket.off("team:read", onTeamRead);
        socket.off("team:unread", onTeamUnread);
        socket.off("order:updated", onOrderUpdated);
        socket.off("service_request:created", onServiceRequestEvent);
        socket.off("service_request:offer", onServiceRequestEvent);
        socket.off("service_request:accepted", onServiceRequestEvent);
        socket.off("dispute:updated", onDisputeUpdated);
        socket.off("connect_error", onConnectError);
      };
    })();

    return () => {
      cancelled = true;
      cleanupListeners?.();
    };
  }, [qc, status]);

  return <>{children}</>;
}

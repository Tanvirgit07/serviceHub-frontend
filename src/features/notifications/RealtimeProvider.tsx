"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { API_BASE_URL, getAccessToken } from "@/lib/api-client";
import { USE_BACKEND_NOTIFICATIONS } from "@/lib/flags";
import { notifKeys } from "./hooks";
import type { AppNotification, UnreadCounts } from "./api";

/** Minimal Server-Sent-Events reader on fetch (EventSource cannot send the Authorization header). */
async function readStream(token: string, signal: AbortSignal, onFrame: (event: string, data: unknown) => void): Promise<"unauthorized" | "closed"> {
  const res = await fetch(`${API_BASE_URL}/me/stream`, { headers: { Authorization: `Bearer ${token}`, Accept: "text/event-stream" }, signal });
  if (res.status === 401) return "unauthorized";
  if (!res.ok || !res.body) throw new Error(`stream ${res.status}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return "closed";
    buf += dec.decode(value, { stream: true });
    let i: number;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const frame = buf.slice(0, i); buf = buf.slice(i + 2);
      let event = "message"; let data = "";
      for (const line of frame.split("\n")) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) data += line.slice(5).trim();
      }
      if (!data) continue;
      try { onFrame(event, JSON.parse(data)); } catch { /* ignore a malformed frame */ }
    }
  }
}

/**
 * Keeps one realtime connection open while the user is signed in and feeds it into the React Query cache:
 * new notifications pop a toast, counters update instantly, chat threads refresh. Reconnects with back-off.
 * Mount it once per layout (customer account area, provider portal).
 */
export default function RealtimeProvider({ children }: { children?: React.ReactNode }) {
  const qc = useQueryClient();
  const { status } = useSession();

  useEffect(() => {
    if (!USE_BACKEND_NOTIFICATIONS || status !== "authenticated") return;
    const ctrl = new AbortController();
    let stopped = false;

    const onFrame = (event: string, data: unknown) => {
      if (event === "notification") {
        const n = data as AppNotification;
        toast(n.title, { description: n.body || undefined });
        qc.invalidateQueries({ queryKey: [...notifKeys.all, "list"] });
      } else if (event === "unread") {
        const d = data as Partial<UnreadCounts>;
        qc.setQueryData<UnreadCounts>(notifKeys.unread, (old) => ({ notifications: d.notifications ?? old?.notifications ?? 0, messages: d.messages ?? old?.messages ?? 0 }));
        qc.invalidateQueries({ queryKey: [...notifKeys.all, "list"] });
      } else if (event === "message") {
        const m = data as { conversationId: string };
        qc.invalidateQueries({ queryKey: notifKeys.messages(m.conversationId) });
        qc.invalidateQueries({ queryKey: notifKeys.conversations });
      } else if (event === "read") {
        const m = data as { conversationId: string };
        qc.invalidateQueries({ queryKey: notifKeys.messages(m.conversationId) });
      }
    };

    (async () => {
      let delay = 2000;
      let fresh = false;
      while (!stopped) {
        try {
          const token = await getAccessToken(fresh);
          fresh = false;
          if (!token) break;
          const result = await readStream(token, ctrl.signal, (e, d) => { delay = 2000; onFrame(e, d); });
          if (result === "unauthorized") fresh = true; // token expired → refresh once and reconnect
        } catch { if (stopped) break; }
        if (stopped) break;
        await new Promise((r) => setTimeout(r, delay));
        delay = Math.min(delay * 2, 30_000);
        // anything we missed while disconnected
        qc.invalidateQueries({ queryKey: notifKeys.all });
      }
    })();

    return () => { stopped = true; ctrl.abort(); };
  }, [status, qc]);

  return <>{children}</>;
}

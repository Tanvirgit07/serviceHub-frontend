"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, MessageCircle, Search, Send } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getInitials } from "@/data/customerData";
import { emitTyping, getSocket } from "@/lib/socket";
import { cn } from "@/lib/utils";
import { useChatMutations, useConversations, useThread } from "@/features/notifications/hooks";
import type { ChatMessage, Conversation } from "@/features/notifications/api";
import { timeAgo } from "./meta";

const clock = (iso: string) => new Date(iso).toLocaleString("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/**
 * Real chat for both sides (customer ↔ provider). Deep links:
 *   ?c=<conversationId> (from a notification) · ?provider=<id> (customer: start/open) · ?customer=<id> (provider: start/open).
 */
export default function ChatLive({ me, height = "h-[calc(100vh-15rem)]" }: { me: { id: string; role: "CUSTOMER" | "PROVIDER" }; height?: string }) {
  const params = useSearchParams();
  const convs = useConversations();
  const { send, start, markRead } = useChatMutations();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [text, setText] = useState("");
  const [onlineIds, setOnlineIds] = useState<Record<string, boolean>>({});
  const [typingByConv, setTypingByConv] = useState<Record<string, boolean>>({});
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const startedFor = useRef<string | null>(null);

  const items = useMemo(() => convs.data?.items ?? [], [convs.data]);
  const active = items.find((c) => c.id === activeId) ?? null;
  const thread = useThread(activeId);
  const messages = thread.data?.items ?? [];

  // deep links
  useEffect(() => {
    if (!convs.data) return;
    const c = params.get("c");
    const other = params.get(me.role === "CUSTOMER" ? "provider" : "customer");
    if (c && items.some((x) => x.id === c)) { setActiveId(c); return; }
    if (other && startedFor.current !== other) {
      startedFor.current = other;
      const existing = items.find((x) => x.with.id === other || x.with.businessId === other);
      if (existing) setActiveId(existing.id);
      else start.mutate({ participantId: other }, { onSuccess: (conv) => setActiveId(conv.id), onError: (e) => toast.error(e.message || "You can't message this account") });
    } else if (!activeId && typeof window !== "undefined" && window.innerWidth >= 1024 && items[0]) setActiveId(items[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [convs.data, params]);

  // opening a thread (or a new message arriving while it is open) marks it read
  const unreadHere = active?.unread ?? 0;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (activeId && unreadHere > 0 && !markRead.isPending) markRead.mutate(activeId); }, [activeId, unreadHere]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [messages.length, activeId]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const ids = items.map((c) => c.with.id);
    if (ids.length > 0) {
      socket.emit("presence:check", ids, (online: string[]) => {
        const next: Record<string, boolean> = {};
        for (const id of online) next[id] = true;
        setOnlineIds(next);
      });
    }

    const onPresence = (p: { userId: string; online: boolean }) => {
      setOnlineIds((prev) => ({ ...prev, [p.userId]: p.online }));
    };
    const onTyping = (p: { conversationId: string; userId: string }) => {
      if (p.userId === me.id) return;
      setTypingByConv((prev) => ({ ...prev, [p.conversationId]: true }));
    };
    const onStopTyping = (p: { conversationId: string; userId: string }) => {
      if (p.userId === me.id) return;
      setTypingByConv((prev) => ({ ...prev, [p.conversationId]: false }));
    };

    socket.on("presence:update", onPresence);
    socket.on("chat:typing", onTyping);
    socket.on("chat:stop_typing", onStopTyping);
    return () => {
      socket.off("presence:update", onPresence);
      socket.off("chat:typing", onTyping);
      socket.off("chat:stop_typing", onStopTyping);
    };
  }, [items, me.id]);

  const filtered = items.filter((c) => !query.trim() || c.with.name.toLowerCase().includes(query.trim().toLowerCase()));
  const submit = () => {
    const body = text.trim();
    if (!activeId || !body || send.isPending) return;
    if (active) emitTyping(activeId, active.with.id, false);
    send.mutate({ id: activeId, body }, { onSuccess: () => setText("") });
  };

  const handleTextChange = (val: string) => {
    setText(val);
    if (!active) return;
    emitTyping(active.id, active.with.id, val.trim().length > 0);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => emitTyping(active.id, active.with.id, false), 2000);
  };

  const row = (c: Conversation) => (
    <button key={c.id} type="button" onClick={() => setActiveId(c.id)}
      className={cn("flex w-full items-start gap-3 border-b border-border/40 px-4 py-3 text-left transition-colors hover:bg-muted/60", c.id === activeId && "bg-muted")}>
      <Avatar className="h-10 w-10 shrink-0"><AvatarImage src={c.with.avatarUrl ?? undefined} alt={c.with.name} /><AvatarFallback>{getInitials(c.with.name)}</AvatarFallback></Avatar>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-semibold">{c.with.name}</p>
          {c.lastMessage && <span className="shrink-0 text-[10px] text-muted-foreground">{timeAgo(c.lastMessage.at)}</span>}
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p className={cn("truncate text-xs", c.unread ? "font-semibold text-foreground" : "text-muted-foreground")}>
            {c.lastMessage ? (c.lastMessage.mine ? "You: " : "") + c.lastMessage.preview : "Say hello 👋"}
          </p>
          {c.unread > 0 && <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">{c.unread}</span>}
        </div>
      </div>
    </button>
  );

  const bubble = (m: ChatMessage, idx: number) => {
    const mine = m.senderId === me.id;
    return (
      <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
        <div className="max-w-[80%]">
          <div className={cn("whitespace-pre-wrap break-words rounded-xl px-3.5 py-2 text-sm leading-relaxed", mine ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm border border-border bg-card")}>{m.body}</div>
          <p className={cn("mt-1 text-[10px] text-muted-foreground", mine && "text-right")}>
            {clock(m.createdAt)}{mine && idx === messages.map((x) => x.senderId === me.id).lastIndexOf(true) ? (m.read ? " · Seen" : " · Sent") : ""}
          </p>
        </div>
      </div>
    );
  };

  return (
    <div className={cn("grid min-h-[520px] overflow-hidden rounded-xl border border-border bg-card md:grid-cols-[320px_1fr]", height)}>
      <div className={cn("flex min-h-0 flex-col border-r border-border/60", active && "hidden md:flex")}>
        <div className="border-b border-border/60 p-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search conversations" className="h-9 pl-9" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {convs.isLoading ? (
            <div className="divide-y divide-border/50 p-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 p-2.5">
                  <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-muted" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 w-28 animate-pulse rounded bg-muted" />
                    <div className="h-3 w-40 animate-pulse rounded bg-muted/60" />
                  </div>
                </div>
              ))}
            </div>
          ) : convs.isError ? (
            <p className="p-6 text-center text-sm text-muted-foreground">Couldn&apos;t load conversations. <button type="button" className="font-semibold text-primary hover:underline" onClick={() => convs.refetch()}>Retry</button></p>
          ) : filtered.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">{items.length ? "No conversations found." : me.role === "CUSTOMER" ? "No conversations yet. Open a provider's page and tap Message." : "No conversations yet. Customers who book you can message you here."}</p>
          ) : filtered.map(row)}
        </div>
      </div>

      <div className={cn("flex min-h-0 flex-col", !active && "hidden md:flex")}>
        {!active ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted text-muted-foreground"><MessageCircle className="h-6 w-6" /></div>
            <h3 className="mt-4 text-base font-semibold">Select a conversation</h3>
            <p className="mt-1 text-sm text-muted-foreground">Pick someone on the left to view your messages.</p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 border-b border-border/60 px-4 py-3">
              <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setActiveId(null)} aria-label="Back"><ArrowLeft className="h-4 w-4" /></Button>
              <div className="relative">
                <Avatar className="h-9 w-9"><AvatarImage src={active.with.avatarUrl ?? undefined} alt={active.with.name} /><AvatarFallback>{getInitials(active.with.name)}</AvatarFallback></Avatar>
                {onlineIds[active.with.id] && <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-card" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{active.with.name}</p>
                <p className="text-[11px] text-muted-foreground">
                  {typingByConv[active.id] ? <span className="font-medium text-emerald-600">typing…</span> : onlineIds[active.with.id] ? "Online" : "Offline"}
                </p>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto bg-muted/20 p-4">
              {thread.isLoading ? (
                <div className="space-y-3 py-4">
                  <div className="flex justify-start"><div className="h-10 w-48 animate-pulse rounded-lg bg-muted" /></div>
                  <div className="flex justify-end"><div className="h-12 w-56 animate-pulse rounded-lg bg-muted/80" /></div>
                  <div className="flex justify-start"><div className="h-10 w-40 animate-pulse rounded-lg bg-muted" /></div>
                </div>
              ) : messages.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">No messages yet. Start the conversation below.</p>
              ) : messages.map(bubble)}
              {thread.data?.meta.hasMore && <p className="text-center text-[11px] text-muted-foreground">Showing the latest messages</p>}
              <div ref={endRef} />
            </div>

            <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="flex items-end gap-2 border-t border-border/60 p-3">
              <Textarea value={text} maxLength={2000} onChange={(e) => handleTextChange(e.target.value)} rows={1} placeholder="Type a message…" aria-label="Message"
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
                className="max-h-32 min-h-[40px] resize-none" />
              <Button type="submit" size="icon" disabled={!text.trim() || send.isPending} aria-label="Send">{send.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}</Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Check, CheckCheck, FileText, Loader2, MessageCircle, Mic, Paperclip, Search, Send, Smile, Square } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getInitials } from "@/data/customerData";
import { emitTyping, getSocket } from "@/lib/socket";
import { cn } from "@/lib/utils";
import { notificationsApi, type ChatMessage, type Conversation } from "@/features/notifications/api";
import { useChatMutations, useConversations, useThread } from "@/features/notifications/hooks";
import { timeAgo } from "./meta";

const RICH_PREFIX = "__RICH__:";
const EMOJIS = ["😀", "😂", "😍", "🥰", "👍", "🙏", "🎉", "🔥", "❤️", "💯", "👏", "🤝", "✨", "🏠", "🔧", "❄️"];

type RichPayload = {
  text?: string;
  attachment?: { url: string; name: string; mimeType: string; size: number; kind: "image" | "file" | "voice"; durationMs?: number };
};

function parseRichBody(body: string): RichPayload | null {
  if (!body.startsWith(RICH_PREFIX)) return null;
  try { return JSON.parse(body.slice(RICH_PREFIX.length)) as RichPayload; } catch { return null; }
}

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
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recSec, setRecSec] = useState(0);
  const [onlineIds, setOnlineIds] = useState<Record<string, boolean>>({});
  const [typingByConv, setTypingByConv] = useState<Record<string, boolean>>({});
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const startedFor = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recStartRef = useRef<number>(0);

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
    setEmojiOpen(false);
    send.mutate({ id: activeId, body }, { onSuccess: () => setText("") });
  };

  const sendMediaFile = async (file: File, kind: "image" | "file" | "voice", durationMs?: number) => {
    if (!activeId) return;
    setUploading(true);
    try {
      const up = await notificationsApi.uploadChatMedia(file);
      const caption = text.trim();
      const payload: RichPayload = {
        ...(caption ? { text: caption } : {}),
        attachment: { ...up, kind, ...(durationMs !== undefined ? { durationMs } : {}) },
      };
      send.mutate({ id: activeId, body: `${RICH_PREFIX}${JSON.stringify(payload)}` }, { onSuccess: () => { if (caption) setText(""); } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const onFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const kind = file.type.startsWith("image/") ? "image" : "file";
    void sendMediaFile(file, kind);
  };

  const toggleRecording = async () => {
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      if (recTimerRef.current) clearInterval(recTimerRef.current);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recStartRef.current = Date.now();
      setRecSec(0);
      recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunksRef.current.push(ev.data); };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        const durationMs = Date.now() - recStartRef.current;
        const file = new File([blob], `voice-${Date.now()}.webm`, { type: blob.type });
        void sendMediaFile(file, "voice", durationMs);
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      recTimerRef.current = setInterval(() => setRecSec((s) => s + 1), 1000);
    } catch {
      toast.error("Microphone permission is required for voice messages");
    }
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

  const bubble = (m: ChatMessage) => {
    const mine = m.senderId === me.id;
    const rich = parseRichBody(m.body);
    const att = rich?.attachment;
    return (
      <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
        <div className="max-w-[80%]">
          <div className={cn("whitespace-pre-wrap break-words rounded-xl px-3.5 py-2 text-sm leading-relaxed", mine ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm border border-border bg-card")}>
            {att?.kind === "image" && (
              <a href={att.url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={att.url} alt={att.name} className="max-h-60 w-auto rounded-lg object-cover" />
              </a>
            )}
            {att?.kind === "voice" && (
              <audio controls src={att.url} className="h-9 max-w-[230px]" />
            )}
            {att?.kind === "file" && (
              <a href={att.url} target="_blank" rel="noopener noreferrer" className={cn("flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium", mine ? "border-primary-foreground/25 bg-primary-foreground/10 text-primary-foreground" : "border-border bg-muted/40 text-foreground")}>
                <FileText className="h-4 w-4 shrink-0" />
                <span className="truncate max-w-[180px]">{att.name}</span>
              </a>
            )}
            {(rich ? rich.text : m.body) && (
              <p className={att ? "mt-2" : undefined}>{rich ? rich.text : m.body}</p>
            )}
          </div>
          <p className={cn("mt-1 flex items-center gap-1 text-[10px] text-muted-foreground", mine ? "justify-end" : "justify-start")}>
            <span>{clock(m.createdAt)}</span>
            {mine && (
              m.read
                ? <CheckCheck className="h-3.5 w-3.5 text-emerald-500" aria-label="Seen" />
                : <Check className="h-3.5 w-3.5 text-muted-foreground" aria-label="Sent" />
            )}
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

            <div className="relative border-t border-border/60 p-3">
              {emojiOpen && (
                <div className="absolute bottom-16 left-3 z-20 flex max-w-[260px] flex-wrap gap-1 rounded-md border border-border bg-card p-2 shadow-lg">
                  {EMOJIS.map((em) => (
                    <button key={em} type="button" onClick={() => setText((t) => t + em)} className="flex h-8 w-8 items-center justify-center rounded hover:bg-muted text-base">{em}</button>
                  ))}
                </div>
              )}
              <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="flex items-end gap-1.5">
                <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={onFilePick} />
                <Button type="button" variant="ghost" size="icon" disabled={uploading || recording} onClick={() => fileInputRef.current?.click()} title="Attach file or image" aria-label="Attach file" className="h-10 w-9 shrink-0 text-muted-foreground hover:text-foreground">
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}
                </Button>
                <Button type="button" variant="ghost" size="icon" disabled={uploading || recording} onClick={() => setEmojiOpen((o) => !o)} title="Emoji" aria-label="Emoji" className="h-10 w-9 shrink-0 text-muted-foreground hover:text-foreground">
                  <Smile className="h-4 w-4" />
                </Button>
                <Button type="button" variant={recording ? "destructive" : "ghost"} size="icon" disabled={uploading} onClick={toggleRecording} title={recording ? "Stop & send voice" : "Record voice message"} aria-label="Voice message" className={cn("h-10 shrink-0", recording ? "w-auto px-2.5 gap-1.5" : "w-9 text-muted-foreground hover:text-foreground")}>
                  {recording ? <><Square className="h-3.5 w-3.5 fill-current" /><span className="text-xs font-semibold tabular-nums">{recSec}s</span></> : <Mic className="h-4 w-4" />}
                </Button>
                <Textarea value={text} maxLength={2000} onChange={(e) => handleTextChange(e.target.value)} rows={1} placeholder={recording ? "Recording voice message…" : "Type a message…"} aria-label="Message" disabled={recording}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
                  className="max-h-32 min-h-[40px] flex-1 resize-none" />
                <Button type="submit" size="icon" disabled={!text.trim() || send.isPending || uploading || recording} aria-label="Send" className="h-10 w-10 shrink-0">
                  {send.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, CheckCheck, FileText, Loader2, Mic, Paperclip, Search, Send, Smile, Square, Users } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getInitials } from "@/data/customerData";
import { emitTyping, getSocket } from "@/lib/socket";
import { cn } from "@/lib/utils";
import {
  teamChatApi,
  useProviderTeamMessages,
  useProviderTeamMutations,
  useProviderTeamThreads,
  useStaffTeamMessages,
  useStaffTeamMutations,
  useStaffTeamThread,
  type TeamMessage,
  type TeamThreadItem,
} from "@/features/notifications/teamChatApi";
import { timeAgo } from "./meta";

const RICH_PREFIX = "__RICH__:";
const EMOJIS = ["😀", "😂", "😍", "👍", "🙏", "🎉", "🔥", "❤️", "💯", "👏", "🤝", "✨", "🏠", "🔧", "❄️", "✅"];

type RichPayload = {
  text?: string;
  attachment?: { url: string; name: string; mimeType: string; size: number; kind: "image" | "file" | "voice"; durationMs?: number };
};

function parseRichBody(body: string): RichPayload | null {
  if (!body.startsWith(RICH_PREFIX)) return null;
  try {
    return JSON.parse(body.slice(RICH_PREFIX.length)) as RichPayload;
  } catch {
    return null;
  }
}

const clock = (iso: string) =>
  new Date(iso).toLocaleString("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

export default function TeamChatLive({
  me,
  height = "h-[calc(100vh-17rem)]",
}: {
  me: { id: string; role: "PROVIDER" | "STAFF" };
  height?: string;
}) {
  const isProvider = me.role === "PROVIDER";
  const providerList = useProviderTeamThreads(isProvider);
  const staffThreadQuery = useStaffTeamThread(!isProvider);

  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recStartRef = useRef<number>(0);

  const providerItems = useMemo(() => providerList.data?.items ?? [], [providerList.data]);
  const activeStaff = providerItems.find((s) => s.staffMemberId === selectedStaffId) ?? null;

  const providerMsgs = useProviderTeamMessages(isProvider ? selectedStaffId : null);
  const staffMsgs = useStaffTeamMessages(!isProvider);
  const providerMuts = useProviderTeamMutations();
  const staffMuts = useStaffTeamMutations();

  const messages = isProvider ? providerMsgs.data?.items ?? [] : staffMsgs.data?.items ?? [];
  const activeConversationId = isProvider
    ? activeStaff?.conversationId ?? providerMsgs.data?.meta.conversationId ?? null
    : staffThreadQuery.data?.conversationId ?? null;
  const activePeerAccountId = isProvider ? activeStaff?.accountId ?? null : staffThreadQuery.data?.business.accountId ?? null;

  useEffect(() => {
    if (!isProvider || selectedStaffId || !providerItems[0]) return;
    if (typeof window !== "undefined" && window.innerWidth >= 1024) {
      setSelectedStaffId(providerItems[0].staffMemberId);
    }
  }, [isProvider, selectedStaffId, providerItems]);

  const unreadHere = isProvider ? activeStaff?.unread ?? 0 : staffThreadQuery.data?.unread ?? 0;
  useEffect(() => {
    if (unreadHere <= 0) return;
    if (isProvider && selectedStaffId && !providerMuts.markRead.isPending) {
      providerMuts.markRead.mutate(selectedStaffId);
    } else if (!isProvider && !staffMuts.markRead.isPending) {
      staffMuts.markRead.mutate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isProvider, selectedStaffId, unreadHere]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, selectedStaffId]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const ids = isProvider
      ? providerItems.map((s) => s.accountId).filter((x): x is string => Boolean(x))
      : staffThreadQuery.data?.business.accountId
        ? [staffThreadQuery.data.business.accountId]
        : [];

    if (ids.length > 0) {
      socket.emit("presence:check", ids, (online: string[]) => {
        const next: Record<string, boolean> = {};
        for (const id of online) next[id] = true;
        setOnlineIds(next);
      });
    }

    const onPresence = (d: { userId: string; online: boolean }) => {
      setOnlineIds((prev) => ({ ...prev, [d.userId]: d.online }));
    };
    const onTyping = (d: { conversationId: string; userId: string }) => {
      if (d.userId === me.id) return;
      setTypingByConv((prev) => ({ ...prev, [d.conversationId]: true }));
    };
    const onStopTyping = (d: { conversationId: string; userId: string }) => {
      if (d.userId === me.id) return;
      setTypingByConv((prev) => ({ ...prev, [d.conversationId]: false }));
    };
    socket.on("presence:update", onPresence);
    socket.on("chat:typing", onTyping);
    socket.on("chat:stop_typing", onStopTyping);
    return () => {
      socket.off("presence:update", onPresence);
      socket.off("chat:typing", onTyping);
      socket.off("chat:stop_typing", onStopTyping);
    };
  }, [isProvider, providerItems, staffThreadQuery.data?.business.accountId, me.id]);

  const sendPayload = (body: string, onDone?: () => void) => {
    if (isProvider) {
      if (!selectedStaffId) return;
      providerMuts.send.mutate(
        { staffId: selectedStaffId, body },
        {
          onSuccess: () => onDone?.(),
          onError: (e) => toast.error(e.message || "Could not send message"),
        },
      );
    } else {
      staffMuts.send.mutate(body, {
        onSuccess: () => onDone?.(),
        onError: (e) => toast.error(e.message || "Could not send message"),
      });
    }
  };

  const submit = () => {
    const body = text.trim();
    if (!body) return;
    setEmojiOpen(false);
    if (activeConversationId && activePeerAccountId) {
      emitTyping(activeConversationId, activePeerAccountId, false);
    }
    sendPayload(body, () => setText(""));
  };

  const handleTextChange = (val: string) => {
    setText(val);
    if (!activeConversationId || !activePeerAccountId) return;
    emitTyping(activeConversationId, activePeerAccountId, val.trim().length > 0);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => {
      emitTyping(activeConversationId, activePeerAccountId, false);
    }, 2000);
  };

  const onFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await teamChatApi.uploadMedia(file);
      const kind = uploaded.mimeType.startsWith("image/") ? "image" : "file";
      const payload = `${RICH_PREFIX}${JSON.stringify({
        ...(text.trim() ? { text: text.trim() } : {}),
        attachment: { ...uploaded, kind },
      })}`;
      sendPayload(payload, () => setText(""));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      if (recTimerRef.current) clearInterval(recTimerRef.current);
      return;
    }
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      toast.error("Voice recording is not supported in this browser");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
      const rec = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const durationMs = Date.now() - recStartRef.current;
        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (blob.size < 500) return;
        const ext = mimeType.includes("mp4") ? "m4a" : "webm";
        const file = new File([blob], `voice-${Date.now()}.${ext}`, { type: mimeType });
        setUploading(true);
        try {
          const uploaded = await teamChatApi.uploadMedia(file);
          const payload = `${RICH_PREFIX}${JSON.stringify({
            attachment: { ...uploaded, kind: "voice", durationMs },
          })}`;
          sendPayload(payload);
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Voice upload failed");
        } finally {
          setUploading(false);
        }
      };
      recorderRef.current = rec;
      recStartRef.current = Date.now();
      setRecSec(0);
      setRecording(true);
      recTimerRef.current = setInterval(() => setRecSec((s) => s + 1), 1000);
      rec.start();
    } catch {
      toast.error("Microphone permission denied");
    }
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle
      ? providerItems.filter((s) => s.name.toLowerCase().includes(needle) || s.role.toLowerCase().includes(needle))
      : providerItems;
  }, [providerItems, query]);

  const bubble = (m: TeamMessage) => {
    const mine = m.senderId === me.id;
    const rich = parseRichBody(m.body);
    const att = rich?.attachment;
    return (
      <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
        <div className="max-w-[80%]">
          <div
            className={cn(
              "whitespace-pre-wrap break-words rounded-xl px-3.5 py-2 text-sm leading-relaxed",
              mine ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm border border-border bg-card",
            )}
          >
            {att?.kind === "image" && (
              <a href={att.url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={att.url} alt={att.name} className="max-h-60 w-auto rounded-lg object-cover" />
              </a>
            )}
            {att?.kind === "voice" && <audio controls src={att.url} className="h-9 max-w-[230px]" />}
            {att?.kind === "file" && (
              <a
                href={att.url}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium",
                  mine
                    ? "border-primary-foreground/25 bg-primary-foreground/10 text-primary-foreground"
                    : "border-border bg-muted/40 text-foreground",
                )}
              >
                <FileText className="h-4 w-4 shrink-0" />
                <span className="max-w-[180px] truncate">{att.name}</span>
              </a>
            )}
            {(rich ? rich.text : m.body) && <p className={att ? "mt-2" : undefined}>{rich ? rich.text : m.body}</p>}
          </div>
          <p className={cn("mt-1 flex items-center gap-1 text-[10px] text-muted-foreground", mine ? "justify-end" : "justify-start")}>
            <span>{clock(m.createdAt)}</span>
            {mine &&
              (m.read ? (
                <CheckCheck className="h-3.5 w-3.5 text-emerald-500" aria-label="Seen" />
              ) : (
                <Check className="h-3.5 w-3.5 text-muted-foreground" aria-label="Sent" />
              ))}
          </p>
        </div>
      </div>
    );
  };

  const renderComposer = (disabled = false) => {
    const sending = isProvider ? providerMuts.send.isPending : staffMuts.send.isPending;
    return (
      <div className="relative border-t border-border/60 p-3">
        {emojiOpen && (
          <div className="absolute bottom-16 left-3 z-20 flex max-w-[260px] flex-wrap gap-1 rounded-md border border-border bg-card p-2 shadow-lg">
            {EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setText((t) => t + em)}
                className="flex h-8 w-8 items-center justify-center rounded text-base hover:bg-muted"
              >
                {em}
              </button>
            ))}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex items-end gap-1.5"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="hidden"
            onChange={onFilePick}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={disabled || uploading || recording}
            onClick={() => fileInputRef.current?.click()}
            title="Attach file or image"
            aria-label="Attach file"
            className="h-10 w-9 shrink-0 text-muted-foreground hover:text-foreground"
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={disabled || uploading || recording}
            onClick={() => setEmojiOpen((o) => !o)}
            title="Emoji"
            aria-label="Emoji"
            className="h-10 w-9 shrink-0 text-muted-foreground hover:text-foreground"
          >
            <Smile className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant={recording ? "destructive" : "ghost"}
            size="icon"
            disabled={disabled || uploading}
            onClick={toggleRecording}
            title={recording ? "Stop & send voice" : "Record voice message"}
            aria-label="Voice message"
            className={cn(
              "h-10 shrink-0",
              recording ? "w-auto gap-1.5 px-2.5" : "w-9 text-muted-foreground hover:text-foreground",
            )}
          >
            {recording ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" />
                <span className="text-xs font-semibold tabular-nums">{recSec}s</span>
              </>
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </Button>
          <Textarea
            value={text}
            maxLength={2000}
            onChange={(e) => handleTextChange(e.target.value)}
            rows={1}
            placeholder={recording ? "Recording voice message…" : "Message your team…"}
            aria-label="Message"
            disabled={disabled || recording}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            className="max-h-32 min-h-[40px] flex-1 resize-none"
          />
          <Button
            type="submit"
            size="icon"
            disabled={disabled || !text.trim() || sending || uploading || recording}
            aria-label="Send"
            className="h-10 w-10 shrink-0"
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </form>
      </div>
    );
  };

  if (!isProvider) {
    const biz = staffThreadQuery.data?.business;
    const isTyping = activeConversationId ? typingByConv[activeConversationId] : false;
    const isOnline = biz?.accountId ? onlineIds[biz.accountId] : false;

    return (
      <div className={cn("flex min-h-[420px] flex-col overflow-hidden rounded-xl border border-border bg-card", height)}>
        <div className="flex items-center gap-3 border-b border-border/60 px-4 py-3">
          {staffThreadQuery.isLoading ? (
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 animate-pulse rounded-full bg-muted" />
              <div className="space-y-1.5">
                <div className="h-3.5 w-36 animate-pulse rounded bg-muted" />
                <div className="h-3 w-20 animate-pulse rounded bg-muted/60" />
              </div>
            </div>
          ) : (
            <>
              <div className="relative">
                <Avatar className="h-9 w-9">
                  <AvatarImage src={biz?.logoUrl ?? undefined} alt={biz?.name ?? "Provider"} />
                  <AvatarFallback>{getInitials(biz?.name ?? "Provider")}</AvatarFallback>
                </Avatar>
                {isOnline && <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-card" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold">{biz?.name ?? "Your Provider"}</p>
                  <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">Provider</span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {isTyping ? <span className="font-medium text-emerald-600">typing…</span> : isOnline ? "Online" : "Team chat"}
                </p>
              </div>
            </>
          )}
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto bg-muted/20 p-4">
          {staffMsgs.isLoading ? (
            <div className="space-y-3 py-4">
              <div className="flex justify-start"><div className="h-10 w-48 animate-pulse rounded-lg bg-muted" /></div>
              <div className="flex justify-end"><div className="h-12 w-56 animate-pulse rounded-lg bg-muted/80" /></div>
              <div className="flex justify-start"><div className="h-10 w-40 animate-pulse rounded-lg bg-muted" /></div>
            </div>
          ) : messages.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No team messages yet. Send a message to your provider below.
            </p>
          ) : (
            messages.map(bubble)
          )}
          <div ref={endRef} />
        </div>

        {renderComposer(staffThreadQuery.isLoading || !staffThreadQuery.data)}
      </div>
    );
  }

  const row = (s: TeamThreadItem) => (
    <button
      key={s.staffMemberId}
      type="button"
      onClick={() => setSelectedStaffId(s.staffMemberId)}
      className={cn(
        "flex w-full items-center gap-3 border-b border-border/50 px-3.5 py-3 text-left transition-colors hover:bg-muted/40",
        selectedStaffId === s.staffMemberId && "bg-primary/5",
      )}
    >
      <div className="relative shrink-0">
        <Avatar className="h-10 w-10">
          <AvatarImage src={s.avatarUrl ?? undefined} alt={s.name} />
          <AvatarFallback>{getInitials(s.name)}</AvatarFallback>
        </Avatar>
        {s.accountId && onlineIds[s.accountId] && (
          <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-card" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-sm font-semibold">{s.name}</p>
          {s.lastMessage && (
            <span className="shrink-0 text-[10px] text-muted-foreground">{timeAgo(s.lastMessage.at)}</span>
          )}
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <p className={cn("truncate text-xs", s.unread ? "font-semibold text-foreground" : "text-muted-foreground")}>
            {s.lastMessage ? (s.lastMessage.mine ? "You: " : "") + s.lastMessage.preview : s.role}
          </p>
          {s.unread > 0 ? (
            <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
              {s.unread}
            </span>
          ) : s.invitePending ? (
            <span className="shrink-0 rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
              Pending
            </span>
          ) : null}
        </div>
      </div>
    </button>
  );

  return (
    <div className={cn("grid min-h-[420px] overflow-hidden rounded-xl border border-border bg-card md:grid-cols-[320px_1fr]", height)}>
      <div className={cn("flex min-h-0 flex-col border-r border-border/60", activeStaff && "hidden md:flex")}>
        <div className="border-b border-border/60 p-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search team members" className="h-9 pl-9" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {providerList.isLoading ? (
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
          ) : providerList.isError ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              Couldn&apos;t load team members.{" "}
              <button type="button" className="font-semibold text-primary hover:underline" onClick={() => providerList.refetch()}>
                Retry
              </button>
            </p>
          ) : filtered.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              {providerItems.length ? "No team members match your search." : "No staff members yet. Add team members under Staff & Team."}
            </p>
          ) : (
            filtered.map(row)
          )}
        </div>
      </div>

      <div className={cn("flex min-h-0 flex-col", !activeStaff && "hidden md:flex")}>
        {!activeStaff ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Users className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-semibold">Select a team member</h3>
            <p className="mt-1 text-sm text-muted-foreground">Coordinate schedules, job updates, and team notes separately from customers.</p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 border-b border-border/60 px-4 py-3">
              <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setSelectedStaffId(null)} aria-label="Back">
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div className="relative">
                <Avatar className="h-9 w-9">
                  <AvatarImage src={activeStaff.avatarUrl ?? undefined} alt={activeStaff.name} />
                  <AvatarFallback>{getInitials(activeStaff.name)}</AvatarFallback>
                </Avatar>
                {activeStaff.accountId && onlineIds[activeStaff.accountId] && (
                  <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-card" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold">{activeStaff.name}</p>
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {activeStaff.role}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {activeStaff.invitePending ? (
                    <span className="text-amber-600 dark:text-amber-400">Invite pending — messages will appear when they join</span>
                  ) : activeConversationId && typingByConv[activeConversationId] ? (
                    <span className="font-medium text-emerald-600">typing…</span>
                  ) : activeStaff.accountId && onlineIds[activeStaff.accountId] ? (
                    "Online"
                  ) : (
                    "Offline"
                  )}
                </p>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto bg-muted/20 p-4">
              {providerMsgs.isLoading ? (
                <div className="space-y-3 py-4">
                  <div className="flex justify-start"><div className="h-10 w-48 animate-pulse rounded-lg bg-muted" /></div>
                  <div className="flex justify-end"><div className="h-12 w-56 animate-pulse rounded-lg bg-muted/80" /></div>
                  <div className="flex justify-start"><div className="h-10 w-40 animate-pulse rounded-lg bg-muted" /></div>
                </div>
              ) : messages.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  No messages with {activeStaff.name} yet. Start your team conversation below.
                </p>
              ) : (
                messages.map(bubble)
              )}
              <div ref={endRef} />
            </div>

            {renderComposer(false)}
          </>
        )}
      </div>
    </div>
  );
}

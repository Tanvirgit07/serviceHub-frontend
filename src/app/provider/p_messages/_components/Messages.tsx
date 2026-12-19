"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ExternalLink, MessageCircle, Paperclip, Search, Send, X, Inbox, MailOpen, Wifi } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { DashboardPage } from "@/components/customer/PageHeader";
import { SEED_THREADS, THREADS_KEY, type PThread } from "@/data/provider/messagesData";
import { useLocalStore } from "@/data/provider/shared";
import { getInitials } from "@/data/customerData";

const AUTO_REPLIES = ["Thank you, that works for me!", "Great, see you then 👍", "Could you confirm the arrival time once more?", "Perfect, thanks for the quick response."];
const QUICK = ["On my way 🚗", "Can you share a photo?", "Booking confirmed ✅"];

type Filter = "all" | "unread" | "online";

export default function Messages() {
  const params = useSearchParams();
  const [threads, setThreads, ready] = useLocalStore<PThread[]>(THREADS_KEY, SEED_THREADS);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ready) return;
    const want = params.get("thread");
    if (want && threads.some((t) => t.id === want)) setActiveId(want);
    else if (!activeId && typeof window !== "undefined" && window.innerWidth >= 1024) setActiveId(threads[0]?.id ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, params]);

  const active = threads.find((t) => t.id === activeId) ?? null;

  useEffect(() => {
    if (active && active.unread > 0) setThreads((p) => p.map((t) => (t.id === active.id ? { ...t, unread: 0 } : t)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [active?.messages.length, typing, activeId]);

  const unreadTotal = threads.reduce((s, t) => s + t.unread, 0);
  const onlineCount = threads.filter((t) => t.online).length;
  const counts: Record<Filter, number> = { all: threads.length, unread: threads.filter((t) => t.unread > 0).length, online: onlineCount };

  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return threads.filter((t) =>
      (filter === "all" || (filter === "unread" ? t.unread > 0 : t.online)) &&
      (!n || t.customer.toLowerCase().includes(n) || t.serviceTitle.toLowerCase().includes(n) || t.orderNumber.toLowerCase().includes(n))
    );
  }, [threads, q, filter]);

  const append = (id: string, from: "provider" | "customer", msg: string) =>
    setThreads((p) => p.map((t) => (t.id === id ? { ...t, messages: [...t.messages, { id: `m-${Date.now()}-${Math.random()}`, from, text: msg, time: "Just now" }] } : t)));

  const send = (override?: string) => {
    const body = (override ?? text).trim();
    if (!body || !active) return;
    append(active.id, "provider", body);
    setText("");
    const id = active.id;
    setTyping(true);
    setTimeout(() => { setTyping(false); append(id, "customer", AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)]); }, 1600);
  };

  const STATS = [
    { icon: Inbox, label: "Conversations", value: String(threads.length) },
    { icon: MailOpen, label: "Unread messages", value: String(unreadTotal) },
    { icon: Wifi, label: "Customers online", value: String(onlineCount) },
  ];

  return (
    <DashboardPage>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Messages</h1>
          <p className="mt-1 text-sm text-muted-foreground">{unreadTotal ? `You have ${unreadTotal} unread message${unreadTotal > 1 ? "s" : ""}` : "You're all caught up"}</p>
        </div>
        <div className="grid grid-cols-3 gap-3 sm:w-[480px]">
          {STATS.map((s) => (
            <div key={s.label} className="flex items-center gap-3 rounded-xl border border-border/70 bg-card p-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><s.icon className="h-[18px] w-[18px]" /></span>
              <div className="min-w-0"><p className="text-xl font-extrabold leading-none text-foreground">{s.value}</p><p className="mt-1 truncate text-xs text-muted-foreground">{s.label}</p></div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid h-[calc(100vh-18rem)] min-h-[560px] overflow-hidden rounded-xl border border-border/70 bg-card lg:grid-cols-[380px_1fr]">
        {/* Conversation list */}
        <div className={cn("flex min-h-0 flex-col border-r border-border/70", active && "hidden lg:flex")}>
          <div className="space-y-3 border-b border-border/70 p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search customers or orders" aria-label="Search conversations" className="h-10 rounded-lg bg-muted/30 pl-11 pr-11 text-sm" />
              {q && <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"><X className="h-4 w-4" /></button>}
            </div>
            <div className="flex gap-1.5">
              {([["all", "All"], ["unread", "Unread"], ["online", "Online"]] as const).map(([id, label]) => (
                <button key={id} type="button" onClick={() => setFilter(id)}
                  className={cn("inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-sm font-semibold transition-all", filter === id ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900" : "border-border bg-background text-muted-foreground hover:border-slate-400 dark:hover:border-slate-600 hover:text-foreground")}>
                  {label}<span className={cn("rounded-full px-1.5 py-0.5 text-xs leading-none", filter === id ? "bg-primary-foreground/20" : "bg-muted")}>{counts[id]}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {list.length === 0 && (
              <div className="p-8 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground"><Search className="h-6 w-6" /></div>
                <p className="mt-3 text-sm font-semibold text-foreground">No conversations found</p>
                <p className="mt-1 text-xs text-muted-foreground">Try a different search or filter.</p>
              </div>
            )}
            {list.map((t) => {
              const last = t.messages[t.messages.length - 1];
              return (
                <button key={t.id} onClick={() => setActiveId(t.id)} className={cn("flex w-full items-start gap-3.5 border-b border-border/60 px-5 py-4 text-left transition-colors hover:bg-muted/50", activeId === t.id && "bg-primary/5 shadow-[inset_3px_0_0_hsl(var(--primary))]")}>
                  <div className="relative shrink-0">
                    <Avatar className="h-12 w-12"><AvatarImage src={t.avatar} alt={t.customer} /><AvatarFallback className="bg-primary/10 text-sm font-bold text-primary">{getInitials(t.customer)}</AvatarFallback></Avatar>
                    {t.online && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-card bg-emerald-500" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className={cn("truncate text-sm", t.unread > 0 ? "font-extrabold" : "font-semibold")}>{t.customer}</p>
                      <span className="shrink-0 text-xs text-muted-foreground">{last?.time.split(",")[0]}</span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-medium text-primary">{t.orderNumber} · {t.serviceTitle}</p>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <p className={cn("truncate text-sm", t.unread > 0 ? "font-medium text-foreground" : "text-muted-foreground")}>{last?.from === "provider" && "You: "}{last?.text}</p>
                      {t.unread > 0 && <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold leading-none text-primary-foreground">{t.unread}</span>}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Chat */}
        <div className={cn("flex min-h-0 flex-col", !active && "hidden lg:flex")}>
          {!active ? (
            <div className="m-auto max-w-xs p-6 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl bg-primary/10 text-primary"><MessageCircle className="h-8 w-8" /></div>
              <h3 className="mt-4 text-lg font-bold text-foreground">Select a conversation</h3>
              <p className="mt-1 text-sm text-muted-foreground">Pick a customer on the left to start chatting.</p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-border/70 bg-muted/20 px-5 py-4">
                <Button variant="ghost" size="icon" className="h-9 w-9 lg:hidden" onClick={() => setActiveId(null)} aria-label="Back"><ArrowLeft className="h-4 w-4" /></Button>
                <div className="relative">
                  <Avatar className="h-11 w-11"><AvatarImage src={active.avatar} alt={active.customer} /><AvatarFallback className="bg-primary/10 text-sm font-bold text-primary">{getInitials(active.customer)}</AvatarFallback></Avatar>
                  {active.online && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-card bg-emerald-500" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-bold">{active.customer}</p>
                  <p className="truncate text-xs text-muted-foreground">{typing ? "typing…" : active.online ? "Online now" : "Offline"} · {active.serviceTitle}</p>
                </div>
                <Button asChild variant="outline" className="h-10 gap-2 rounded-xl text-sm"><Link href={`/provider/p_orders/${active.orderId}`}><ExternalLink className="h-4 w-4" /><span className="hidden sm:inline">{active.orderNumber}</span></Link></Button>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto bg-muted/20 p-5 sm:p-6">
                {active.messages.map((m) => (
                  <div key={m.id} className={cn("flex", m.from === "provider" ? "justify-end" : "justify-start")}>
                    <div className={cn("max-w-[78%] rounded-lg px-4 py-2.5", m.from === "provider" ? "rounded-br-lg bg-primary text-primary-foreground" : "rounded-bl-lg border border-border bg-card")}>
                      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{m.text}</p>
                      <p className={cn("mt-1 text-xs", m.from === "provider" ? "text-primary-foreground/70" : "text-muted-foreground")}>{m.time}</p>
                    </div>
                  </div>
                ))}
                {typing && <div className="flex"><div className="rounded-xl rounded-bl-lg border border-border bg-card px-4 py-3.5"><span className="flex gap-1"><i className="h-2 w-2 animate-bounce rounded-lg bg-muted-foreground" /><i className="h-2 w-2 animate-bounce rounded-lg bg-muted-foreground [animation-delay:150ms]" /><i className="h-2 w-2 animate-bounce rounded-lg bg-muted-foreground [animation-delay:300ms]" /></span></div></div>}
                <div ref={bottom} />
              </div>

              <div className="border-t border-border/70 bg-card p-4">
                <div className="mb-3 flex flex-wrap gap-2">
                  {QUICK.map((s) => <button key={s} onClick={() => send(s)} className="rounded-full border border-border bg-background px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:border-slate-400 dark:hover:border-slate-600 hover:bg-primary/5 hover:text-primary">{s}</button>)}
                </div>
                <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
                  <Button type="button" variant="ghost" size="icon" className="h-12 w-12 shrink-0 rounded-xl" aria-label="Attach file" onClick={() => send("📎 service-photo.jpg")}><Paperclip className="h-5 w-5" /></Button>
                  <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} rows={1} placeholder="Type a message…" className="max-h-32 min-h-12 flex-1 resize-none rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" />
                  <Button type="submit" size="icon" className="h-12 w-12 shrink-0 rounded-xl" disabled={!text.trim()} aria-label="Send"><Send className="h-5 w-5" /></Button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </DashboardPage>
  );
}

"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ExternalLink, MessageCircle, Paperclip, Search, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { SEED_THREADS, THREADS_KEY, type PThread } from "@/data/provider/messagesData";
import { useLocalStore } from "@/data/provider/shared";
import { getInitials } from "@/data/customerData";

const AUTO_REPLIES = ["Thank you, that works for me!", "Great, see you then 👍", "Could you confirm the arrival time once more?", "Perfect, thanks for the quick response."];

export default function Messages() {
  const params = useSearchParams();
  const [threads, setThreads, ready] = useLocalStore<PThread[]>(THREADS_KEY, SEED_THREADS);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [q, setQ] = useState("");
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

  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return threads.filter((t) => !n || t.customer.toLowerCase().includes(n) || t.serviceTitle.toLowerCase().includes(n) || t.orderNumber.toLowerCase().includes(n));
  }, [threads, q]);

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

  const unreadTotal = threads.reduce((s, t) => s + t.unread, 0);

  return (
    <DashboardPage>
      <PageHeader title="Messages" description={unreadTotal ? `${unreadTotal} unread message${unreadTotal > 1 ? "s" : ""}` : "You're all caught up"} />

      <div className="grid h-[calc(100vh-15rem)] min-h-[520px] overflow-hidden rounded-2xl border border-border bg-card shadow-sm lg:grid-cols-[320px_1fr]">
        {/* list */}
        <div className={cn("flex min-h-0 flex-col border-r border-border", active && "hidden lg:flex")}>
          <div className="border-b border-border p-3">
            <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search conversations" className="h-9 w-full rounded-xl border border-input bg-muted/40 pl-9 pr-3 text-xs outline-none focus:ring-2 focus:ring-ring/40" /></div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {list.length === 0 && <p className="p-6 text-center text-xs text-muted-foreground">No conversations found.</p>}
            {list.map((t) => {
              const last = t.messages[t.messages.length - 1];
              return (
                <button key={t.id} onClick={() => setActiveId(t.id)} className={cn("flex w-full items-start gap-3 border-b border-border/60 px-4 py-3 text-left transition-colors hover:bg-muted/50", activeId === t.id && "bg-primary/5")}>
                  <div className="relative shrink-0">
                    <Avatar className="h-10 w-10"><AvatarImage src={t.avatar} alt={t.customer} /><AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">{getInitials(t.customer)}</AvatarFallback></Avatar>
                    {t.online && <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-card bg-emerald-500" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2"><p className="truncate text-sm font-semibold">{t.customer}</p><span className="shrink-0 text-[10px] text-muted-foreground">{last?.time.split(",")[0]}</span></div>
                    <p className="truncate text-[11px] text-primary">{t.orderNumber} · {t.serviceTitle}</p>
                    <div className="flex items-center justify-between gap-2"><p className="truncate text-xs text-muted-foreground">{last?.from === "provider" && "You: "}{last?.text}</p>
                      {t.unread > 0 && <span className="shrink-0 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold leading-none text-primary-foreground">{t.unread}</span>}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* chat */}
        <div className={cn("flex min-h-0 flex-col", !active && "hidden lg:flex")}>
          {!active ? (
            <div className="m-auto p-6"><EmptyState icon={MessageCircle} title="Select a conversation" description="Pick a customer on the left to start chatting." className="border-0 bg-transparent" /></div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-border px-4 py-3">
                <Button variant="ghost" size="icon" className="h-8 w-8 lg:hidden" onClick={() => setActiveId(null)} aria-label="Back"><ArrowLeft className="h-4 w-4" /></Button>
                <Avatar className="h-9 w-9"><AvatarImage src={active.avatar} alt={active.customer} /><AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">{getInitials(active.customer)}</AvatarFallback></Avatar>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{active.customer}</p><p className="text-[11px] text-muted-foreground">{typing ? "typing…" : active.online ? "Online" : "Offline"}</p></div>
                <Button asChild variant="outline" size="sm" className="gap-1.5 rounded-lg text-xs"><Link href={`/provider/p_orders/${active.orderId}`}><ExternalLink className="h-3.5 w-3.5" /><span className="hidden sm:inline">{active.orderNumber}</span></Link></Button>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto bg-muted/20 p-4">
                {active.messages.map((m) => (
                  <div key={m.id} className={cn("flex", m.from === "provider" ? "justify-end" : "justify-start")}>
                    <div className={cn("max-w-[78%] rounded-2xl px-3.5 py-2 text-sm shadow-sm", m.from === "provider" ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md border border-border bg-card")}>
                      <p className="whitespace-pre-wrap break-words">{m.text}</p>
                      <p className={cn("mt-1 text-[10px]", m.from === "provider" ? "text-primary-foreground/70" : "text-muted-foreground")}>{m.time}</p>
                    </div>
                  </div>
                ))}
                {typing && <div className="flex"><div className="rounded-2xl rounded-bl-md border border-border bg-card px-4 py-3"><span className="flex gap-1"><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground" /><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:150ms]" /><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:300ms]" /></span></div></div>}
                <div ref={bottom} />
              </div>
              <div className="border-t border-border p-3">
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {["On my way 🚗", "Can you share a photo?", "Booking confirmed ✅"].map((s) => <button key={s} onClick={() => send(s)} className="rounded-full border border-border bg-card px-3 py-1 text-[11px] font-medium text-muted-foreground hover:border-primary/40 hover:text-primary">{s}</button>)}
                </div>
                <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); send(); }}>
                  <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0" aria-label="Attach file" onClick={() => send("📎 service-photo.jpg")}><Paperclip className="h-4 w-4" /></Button>
                  <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} rows={1} placeholder="Type a message…" className="max-h-28 min-h-9 flex-1 resize-none rounded-xl border border-input bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/40" />
                  <Button type="submit" size="icon" className="h-9 w-9 shrink-0 rounded-xl" disabled={!text.trim()} aria-label="Send"><Send className="h-4 w-4" /></Button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </DashboardPage>
  );
}

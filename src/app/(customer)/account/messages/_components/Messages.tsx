"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, MessageCircle, Paperclip, Search, Send } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { cn } from "@/lib/utils";
import { getStoredOrders } from "@/data/ordersData";
import {
  INITIAL_THREADS,
  getInitials,
  getProviderById,
  type MessageThread,
} from "@/data/customerData";

const REPLIES = [
  "Thanks for the message! I'll check and get back to you shortly.",
  "Sure, that works for us.",
  "Noted — our team will take care of it.",
];

function nowLabel() {
  return new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export default function Messages() {
  const params = useSearchParams();
  const [threads, setThreads] = useState<MessageThread[]>(INITIAL_THREADS);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [text, setText] = useState("");
  const [orderLink, setOrderLink] = useState<Record<string, string>>({});
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // preselect thread from query
  useEffect(() => {
    const threadId = params.get("thread");
    const providerId = params.get("provider");
    if (threadId && INITIAL_THREADS.some((t) => t.id === threadId)) {
      setActiveId(threadId);
    } else if (providerId) {
      const existing = INITIAL_THREADS.find((t) => t.providerId === providerId);
      if (existing) setActiveId(existing.id);
      else if (getProviderById(providerId)) {
        const id = `th-new-${providerId}`;
        setThreads((prev) =>
          prev.some((t) => t.id === id)
            ? prev
            : [{ id, providerId, serviceTitle: "New conversation", unread: 0, messages: [] }, ...prev]
        );
        setActiveId(id);
      }
    }
  }, [params]);

  // order number → order id for links
  useEffect(() => {
    const map: Record<string, string> = {};
    getStoredOrders().forEach((o) => (map[o.orderNumber] = o.id));
    setOrderLink(map);
  }, []);

  // opening a thread clears unread
  useEffect(() => {
    if (!activeId) return;
    setThreads((prev) => prev.map((t) => (t.id === activeId && t.unread ? { ...t, unread: 0 } : t)));
  }, [activeId]);

  const active = threads.find((t) => t.id === activeId) ?? null;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [active?.messages.length, activeId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return threads.filter((t) => {
      if (!q) return true;
      const p = getProviderById(t.providerId);
      return (p?.name ?? "").toLowerCase().includes(q) || t.serviceTitle.toLowerCase().includes(q);
    });
  }, [threads, query]);

  const append = (threadId: string, from: "customer" | "provider", body: string) =>
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? { ...t, messages: [...t.messages, { id: `m-${Date.now()}-${Math.random()}`, from, text: body, time: nowLabel() }] }
          : t
      )
    );

  const send = (body: string) => {
    if (!active || !body.trim()) return;
    const id = active.id;
    append(id, "customer", body.trim());
    setText("");
    setTimeout(() => append(id, "provider", REPLIES[Math.floor(Math.random() * REPLIES.length)]), 1500);
  };

  const provider = active ? getProviderById(active.providerId) : undefined;

  return (
    <DashboardPage>
      <PageHeader title="Messages" description="Chat with your service providers about bookings and requirements." />

      <div className="grid h-[calc(100vh-15rem)] min-h-[520px] overflow-hidden rounded-2xl border border-border bg-card shadow-sm md:grid-cols-[320px_1fr]">
        {/* Conversation list */}
        <div className={cn("flex min-h-0 flex-col border-r border-border/60", active && "hidden md:flex")}>
          <div className="border-b border-border/60 p-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search conversations" className="h-9 pl-9" />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {filtered.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">No conversations found.</p>}
            {filtered.map((t) => {
              const p = getProviderById(t.providerId);
              const last = t.messages[t.messages.length - 1];
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveId(t.id)}
                  className={cn(
                    "flex w-full items-start gap-3 border-b border-border/40 px-4 py-3 text-left transition-colors hover:bg-muted/60",
                    t.id === activeId && "bg-muted"
                  )}
                >
                  <Avatar className="h-10 w-10 shrink-0">
                    <AvatarImage src={p?.avatar} alt={p?.name} />
                    <AvatarFallback>{getInitials(p?.name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold">{p?.name ?? "Provider"}</p>
                      <span className="shrink-0 text-[10px] text-muted-foreground">{last?.time.split(",")[0]}</span>
                    </div>
                    <p className="truncate text-[11px] text-muted-foreground">{t.serviceTitle}</p>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <p className={cn("truncate text-xs", t.unread ? "font-semibold text-foreground" : "text-muted-foreground")}>
                        {last ? (last.from === "customer" ? "You: " : "") + last.text : "Say hello 👋"}
                      </p>
                      {t.unread > 0 && (
                        <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">{t.unread}</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Chat window */}
        <div className={cn("flex min-h-0 flex-col", !active && "hidden md:flex")}>
          {!active ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <MessageCircle className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-semibold">Select a conversation</h3>
              <p className="mt-1 text-sm text-muted-foreground">Pick a provider on the left to view your messages.</p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-border/60 px-4 py-3">
                <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setActiveId(null)} aria-label="Back">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <Avatar className="h-9 w-9">
                  <AvatarImage src={provider?.avatar} alt={provider?.name} />
                  <AvatarFallback>{getInitials(provider?.name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <Link href={`/providers/${active.providerId}`} className="block truncate text-sm font-semibold hover:underline">
                    {provider?.name}
                  </Link>
                  <p className="truncate text-[11px] text-emerald-600">{provider?.responseTime}</p>
                </div>
                {active.orderNumber && (
                  <Link href={orderLink[active.orderNumber] ? `/account/my-orders/${orderLink[active.orderNumber]}` : "/account/my-orders"}>
                    <Badge variant="outline" className="hidden hover:bg-muted sm:inline-flex">{active.orderNumber}</Badge>
                  </Link>
                )}
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-muted/20 p-4">
                {active.messages.length === 0 && (
                  <p className="py-10 text-center text-sm text-muted-foreground">No messages yet. Start the conversation below.</p>
                )}
                {active.messages.map((m) => (
                  <div key={m.id} className={cn("flex", m.from === "customer" ? "justify-end" : "justify-start")}>
                    <div className="max-w-[80%]">
                      <div
                        className={cn(
                          "rounded-2xl px-3.5 py-2 text-sm leading-relaxed",
                          m.from === "customer"
                            ? "rounded-br-sm bg-primary text-primary-foreground"
                            : "rounded-bl-sm border border-border bg-card"
                        )}
                      >
                        {m.text}
                      </div>
                      <p className={cn("mt-1 text-[10px] text-muted-foreground", m.from === "customer" && "text-right")}>{m.time}</p>
                    </div>
                  </div>
                ))}
                <div ref={endRef} />
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send(text);
                }}
                className="flex items-end gap-2 border-t border-border/60 p-3"
              >
                <input
                  ref={fileRef}
                  type="file"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) send(`📎 ${f.name}`);
                    e.target.value = "";
                  }}
                />
                <Button type="button" variant="ghost" size="icon" onClick={() => fileRef.current?.click()} aria-label="Attach file">
                  <Paperclip className="h-4 w-4" />
                </Button>
                <Textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send(text);
                    }
                  }}
                  rows={1}
                  placeholder="Type a message…"
                  className="max-h-32 min-h-[40px] resize-none"
                />
                <Button type="submit" size="icon" disabled={!text.trim()} aria-label="Send">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </DashboardPage>
  );
}

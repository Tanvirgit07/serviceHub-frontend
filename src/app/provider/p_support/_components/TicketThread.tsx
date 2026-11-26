"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, CalendarDays, CheckCircle2, Headset, RotateCcw, Send, Tag, Ticket, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { DashboardPage } from "@/components/customer/PageHeader";
import { useStored } from "@/data/provider/useStored";
import { INITIAL_PTICKETS, PTICKET_KEY, ProviderTicket } from "@/data/provider/businessData";
import { formatDate } from "@/data/customerData";
import { cn } from "@/lib/utils";
import { TICKET_CHIP, TICKET_LABEL } from "./ProviderSupport";

const AUTO = ["Thanks for the details — we are looking into this now.", "We have escalated this to the relevant team and will update you shortly.", "Could you share a screenshot or the order number so we can speed this up?"];

export default function TicketThread({ ticketId }: { ticketId: string }) {
  const [tickets, setTickets, hydrated] = useStored<ProviderTicket[]>(PTICKET_KEY, INITIAL_PTICKETS);
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const t = tickets.find((x) => x.id === ticketId);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [t?.conversation.length]);

  if (!hydrated) return null;
  if (!t) return (
    <DashboardPage>
      <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground"><Ticket className="h-7 w-7" /></div>
        <h3 className="mt-4 text-lg font-bold text-foreground">Ticket not found</h3>
        <p className="mt-1 text-sm text-muted-foreground">It may have been removed.</p>
        <Button asChild className="mt-5 h-11 rounded-xl"><Link href="/provider/p_support">Back to support</Link></Button>
      </div>
    </DashboardPage>
  );

  const update = (fn: (x: ProviderTicket) => ProviderTicket) => setTickets((p) => p.map((x) => (x.id === ticketId ? fn(x) : x)));
  const st = TICKET_CHIP[t.status];

  const send = () => {
    const msg = text.trim();
    if (!msg) return;
    update((x) => ({ ...x, status: x.status === "RESOLVED" ? "OPEN" : x.status, updatedAt: "2026-11-26", conversation: [...x.conversation, { id: `m${Date.now()}`, from: "provider", text: msg, time: "Just now" }] }));
    setText("");
    setTimeout(() => update((x) => ({ ...x, status: "IN_REVIEW", conversation: [...x.conversation, { id: `s${Date.now()}`, from: "support", text: AUTO[Math.floor(Math.random() * AUTO.length)], time: "Just now" }] })), 1500);
  };

  const DETAILS = [
    { icon: Ticket, label: "Ticket ID", value: t.id },
    { icon: Tag, label: "Category", value: t.category },
    { icon: CalendarDays, label: "Opened", value: formatDate(t.createdAt) },
    { icon: CalendarDays, label: "Last update", value: formatDate(t.updatedAt) },
  ];

  return (
    <DashboardPage>
      <Link href="/provider/p_support" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />All tickets</Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{t.subject}</h1>
            <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold", st.chip)}><span className={cn("h-1.5 w-1.5 rounded-full", st.dot)} />{TICKET_LABEL[t.status]}</span>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{t.id} · {t.category}{t.orderNumber && <> · <Link href="/provider/p_orders" className="font-semibold text-primary hover:underline">{t.orderNumber}</Link></>} · opened {formatDate(t.createdAt)}</p>
        </div>
        {t.status === "RESOLVED" ? (
          <Button variant="outline" className="h-11 gap-2 rounded-xl" onClick={() => { update((x) => ({ ...x, status: "OPEN" })); toast.success("Ticket reopened"); }}><RotateCcw className="h-4 w-4" />Reopen</Button>
        ) : (
          <Button className="h-11 gap-2 rounded-xl px-5 font-semibold shadow-sm" onClick={() => { update((x) => ({ ...x, status: "RESOLVED" })); toast.success("Ticket marked as resolved"); }}><CheckCircle2 className="h-4 w-4" />Mark resolved</Button>
        )}
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Conversation */}
        <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
          <div className="flex items-center gap-3 border-b border-border/60 bg-muted/30 px-6 py-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Headset className="h-5 w-5" /></span>
            <div><h2 className="text-base font-bold text-foreground">Conversation</h2><p className="text-sm text-muted-foreground">{t.conversation.length} message{t.conversation.length === 1 ? "" : "s"} with ServiceHub Support</p></div>
          </div>
          <div className="max-h-[520px] min-h-[260px] space-y-5 overflow-y-auto bg-muted/10 p-5 sm:p-6">
            {t.conversation.map((m) => {
              const mine = m.from === "provider";
              return (
                <div key={m.id} className={cn("flex items-end gap-3", mine ? "flex-row-reverse" : "flex-row")}>
                  <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", mine ? "bg-primary text-primary-foreground" : "bg-card text-primary ring-1 ring-border")}>
                    {mine ? <User className="h-4 w-4" /> : <Headset className="h-4 w-4" />}
                  </span>
                  <div className={cn("max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-2xs", mine ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md border border-border/70 bg-card text-foreground")}>
                    <p className="mb-1 text-xs font-bold opacity-75">{mine ? "You" : "ServiceHub Support"}</p>
                    {m.text}
                    <p className="mt-1.5 text-xs opacity-60">{m.time}</p>
                  </div>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>
          <div className="flex items-end gap-3 border-t border-border/60 p-4 sm:p-5">
            <Textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} placeholder="Write a reply… (Enter to send, Shift+Enter for a new line)" className="min-h-[52px] resize-none rounded-xl text-sm" rows={2} />
            <Button onClick={send} disabled={!text.trim()} className="h-12 gap-2 rounded-xl px-5"><Send className="h-4 w-4" />Send</Button>
          </div>
        </section>

        {/* Details */}
        <aside className="space-y-5 xl:sticky xl:top-24">
          <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
            <div className="border-b border-border/60 bg-muted/30 px-6 py-4 text-base font-bold text-foreground">Ticket details</div>
            <dl className="divide-y divide-border/60 px-6">
              {DETAILS.map((d) => (
                <div key={d.label} className="flex items-center justify-between gap-4 py-3.5 text-sm">
                  <dt className="flex items-center gap-2.5 text-muted-foreground"><d.icon className="h-4 w-4" />{d.label}</dt>
                  <dd className="text-right font-semibold text-foreground">{d.value}</dd>
                </div>
              ))}
              {t.orderNumber && (
                <div className="flex items-center justify-between gap-4 py-3.5 text-sm">
                  <dt className="flex items-center gap-2.5 text-muted-foreground"><Tag className="h-4 w-4" />Order</dt>
                  <dd><Link href="/provider/p_orders" className="font-semibold text-primary hover:underline">{t.orderNumber}</Link></dd>
                </div>
              )}
            </dl>
          </section>
          <section className="rounded-3xl border border-border/70 bg-card p-6 shadow-2xs">
            <p className="text-sm font-bold text-foreground">Original request</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.description}</p>
          </section>
        </aside>
      </div>
    </DashboardPage>
  );
}

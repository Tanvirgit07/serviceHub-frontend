"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, Paperclip, RotateCcw, Send, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { DashboardPage } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { TicketStatusBadge } from "@/components/customer/StatusBadge";
import { cn } from "@/lib/utils";
import { getStoredOrders } from "@/data/ordersData";
import { formatDate, type SupportTicket, type TicketStatus } from "@/data/customerData";
import { getStoredTickets, saveStoredTickets } from "../../_components/ticketStore";

const now = () => new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const today = () => new Date().toISOString().split("T")[0];

export default function TicketDetails({ ticketId }: { ticketId: string }) {
  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = getStoredTickets().find((x) => x.id === ticketId) ?? null;
    setTicket(t);
    if (t?.orderNumber) setOrderId(getStoredOrders().find((o) => o.orderNumber === t.orderNumber)?.id ?? null);
    setLoaded(true);
  }, [ticketId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [ticket?.conversation.length]);

  const mutate = (fn: (t: SupportTicket) => SupportTicket) => {
    const all = getStoredTickets();
    const next = all.map((t) => (t.id === ticketId ? fn(t) : t));
    saveStoredTickets(next);
    setTicket(next.find((t) => t.id === ticketId) ?? null);
  };

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const text = reply.trim();
    if (!text) return;
    setReply("");
    mutate((t) => ({
      ...t, status: t.status === "RESOLVED" || t.status === "CLOSED" ? "OPEN" : t.status, updatedAt: today(),
      conversation: [...t.conversation, { id: `c-${Date.now()}`, from: "customer", text, time: now() }],
    }));
    setTimeout(
      () =>
        mutate((t) => ({
          ...t, status: "IN_REVIEW", updatedAt: today(),
          conversation: [...t.conversation, { id: `c-${Date.now()}-s`, from: "support", text: "Thanks for the update — our team is looking into this and will reply soon.", time: now() }],
        })),
      1500
    );
  };

  const setStatus = (status: TicketStatus) => {
    mutate((t) => ({ ...t, status, updatedAt: today() }));
    toast.success(status === "RESOLVED" ? "Ticket marked as resolved" : "Ticket reopened");
  };

  if (!loaded) return <DashboardPage><div className="h-64 animate-pulse rounded-2xl bg-muted" /></DashboardPage>;

  if (!ticket)
    return (
      <DashboardPage>
        <EmptyState icon={Ticket} title="Ticket not found" description={`We couldn't find ticket ${ticketId}.`} action={<Button asChild><Link href="/account/support">Back to support</Link></Button>} />
      </DashboardPage>
    );

  const closed = ticket.status === "RESOLVED" || ticket.status === "CLOSED";

  return (
    <DashboardPage className="max-w-4xl">
      <Link href="/account/support" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Back to support</Link>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-muted-foreground">{ticket.id}</p>
            <h1 className="mt-1 text-xl font-bold tracking-tight">{ticket.subject}</h1>
          </div>
          <div className="flex items-center gap-2">
            <TicketStatusBadge status={ticket.status} />
            {closed ? (
              <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setStatus("OPEN")}><RotateCcw className="h-3.5 w-3.5" />Reopen</Button>
            ) : (
              <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setStatus("RESOLVED")}><CheckCircle2 className="h-3.5 w-3.5" />Mark as resolved</Button>
            )}
          </div>
        </div>

        <dl className="mt-5 grid gap-4 text-xs sm:grid-cols-4">
          <div><dt className="text-muted-foreground">Category</dt><dd className="mt-1 font-semibold">{ticket.category}</dd></div>
          <div>
            <dt className="text-muted-foreground">Related order</dt>
            <dd className="mt-1 font-semibold">
              {ticket.orderNumber ? (orderId ? <Link href={`/account/my-orders/${orderId}`} className="underline underline-offset-2">{ticket.orderNumber}</Link> : ticket.orderNumber) : "—"}
            </dd>
          </div>
          <div><dt className="text-muted-foreground">Created</dt><dd className="mt-1 font-semibold">{formatDate(ticket.createdAt)}</dd></div>
          <div><dt className="text-muted-foreground">Last updated</dt><dd className="mt-1 font-semibold">{formatDate(ticket.updatedAt)}</dd></div>
        </dl>

        <div className="mt-5 rounded-xl bg-muted/60 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Original request</p>
          <p className="mt-1.5 text-sm leading-relaxed">{ticket.description}</p>
          {ticket.attachments.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {ticket.attachments.map((a, i) => (
                <Badge key={`${a}-${i}`} variant="outline" className="gap-1 bg-background"><Paperclip className="h-3 w-3" />{a}</Badge>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="border-b border-border/60 px-5 py-3 text-sm font-bold">Conversation</div>
        <div className="max-h-[420px] space-y-3 overflow-y-auto bg-muted/20 p-5">
          {ticket.conversation.map((m) => (
            <div key={m.id} className={cn("flex", m.from === "customer" ? "justify-end" : "justify-start")}>
              <div className="max-w-[80%]">
                <p className={cn("mb-1 text-[10px] font-semibold text-muted-foreground", m.from === "customer" && "text-right")}>{m.from === "customer" ? "You" : "ServiceHub Support"}</p>
                <div className={cn("rounded-2xl px-3.5 py-2 text-sm leading-relaxed", m.from === "customer" ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm border border-border bg-card")}>{m.text}</div>
                <p className={cn("mt-1 text-[10px] text-muted-foreground", m.from === "customer" && "text-right")}>{m.time}</p>
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>
        <form onSubmit={send} className="flex items-end gap-2 border-t border-border/60 p-3">
          <Textarea
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(e as unknown as React.FormEvent); } }}
            rows={1}
            placeholder={closed ? "Reply to reopen this ticket…" : "Write a reply…"}
            className="max-h-32 min-h-[40px] resize-none"
          />
          <Button type="submit" size="icon" disabled={!reply.trim()} aria-label="Send reply"><Send className="h-4 w-4" /></Button>
        </form>
      </section>
    </DashboardPage>
  );
}

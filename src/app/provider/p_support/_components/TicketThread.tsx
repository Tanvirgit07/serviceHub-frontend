"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowLeft, CheckCircle2, RotateCcw, Send, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { DashboardPage } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { useStored } from "@/data/provider/useStored";
import { INITIAL_PTICKETS, PTICKET_KEY, ProviderTicket } from "@/data/provider/businessData";
import { formatDate } from "@/data/customerData";
import { cn } from "@/lib/utils";
import { TICKET_LABEL, TICKET_VARIANT } from "./ProviderSupport";

const AUTO = ["Thanks for the details — we are looking into this now.", "We have escalated this to the relevant team and will update you shortly.", "Could you share a screenshot or the order number so we can speed this up?"];

export default function TicketThread({ ticketId }: { ticketId: string }) {
  const [tickets, setTickets, hydrated] = useStored<ProviderTicket[]>(PTICKET_KEY, INITIAL_PTICKETS);
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const t = tickets.find((x) => x.id === ticketId);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [t?.conversation.length]);

  if (!hydrated) return null;
  if (!t) return (
    <DashboardPage><EmptyState icon={Ticket} title="Ticket not found" description="It may have been removed." action={<Button asChild><Link href="/provider/p_support">Back to support</Link></Button>} /></DashboardPage>
  );

  const update = (fn: (x: ProviderTicket) => ProviderTicket) => setTickets((p) => p.map((x) => (x.id === ticketId ? fn(x) : x)));

  const send = () => {
    const msg = text.trim();
    if (!msg) return;
    update((x) => ({ ...x, status: x.status === "RESOLVED" ? "OPEN" : x.status, updatedAt: "2026-11-26", conversation: [...x.conversation, { id: `m${Date.now()}`, from: "provider", text: msg, time: "Just now" }] }));
    setText("");
    setTimeout(() => update((x) => ({ ...x, status: "IN_REVIEW", conversation: [...x.conversation, { id: `s${Date.now()}`, from: "support", text: AUTO[Math.floor(Math.random() * AUTO.length)], time: "Just now" }] })), 1500);
  };

  return (
    <DashboardPage className="max-w-4xl">
      <Link href="/provider/p_support" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" />All tickets</Link>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t.subject}</h1><Badge variant={TICKET_VARIANT[t.status]}>{TICKET_LABEL[t.status]}</Badge></div>
          <p className="mt-1 text-xs text-muted-foreground">{t.id} · {t.category}{t.orderNumber && <> · <Link href="/provider/p_orders" className="font-semibold text-primary hover:underline">{t.orderNumber}</Link></>} · opened {formatDate(t.createdAt)}</p>
        </div>
        {t.status === "RESOLVED" ? (
          <Button variant="outline" size="sm" className="gap-1.5 rounded-xl" onClick={() => { update((x) => ({ ...x, status: "OPEN" })); toast.success("Ticket reopened"); }}><RotateCcw className="h-4 w-4" />Reopen</Button>
        ) : (
          <Button variant="outline" size="sm" className="gap-1.5 rounded-xl" onClick={() => { update((x) => ({ ...x, status: "RESOLVED" })); toast.success("Ticket marked as resolved"); }}><CheckCircle2 className="h-4 w-4" />Mark resolved</Button>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-card shadow-sm">
        <div className="max-h-[480px] space-y-4 overflow-y-auto p-5">
          {t.conversation.map((m) => (
            <div key={m.id} className={cn("flex", m.from === "provider" ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[85%] rounded-2xl px-4 py-2.5 text-sm", m.from === "provider" ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-muted")}>
                <p className="mb-0.5 text-[10px] font-bold uppercase tracking-wide opacity-70">{m.from === "provider" ? "You" : "ServiceHub Support"}</p>
                {m.text}
                <p className="mt-1 text-[10px] opacity-60">{m.time}</p>
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>
        <div className="flex items-end gap-2 border-t border-border/60 p-4">
          <Textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} placeholder="Write a reply…" className="min-h-[44px] resize-none" rows={1} />
          <Button onClick={send} disabled={!text.trim()} className="gap-1.5"><Send className="h-4 w-4" />Send</Button>
        </div>
      </div>
    </DashboardPage>
  );
}

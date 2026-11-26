"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Clock, LifeBuoy, Mail, MessageCircle, Phone, Plus, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { Field, NativeSelect, SectionCard } from "@/components/provider/FormBits";
import { useStored } from "@/data/provider/useStored";
import { INITIAL_PTICKETS, PROVIDER_FAQS, PTICKET_KEY, ProviderTicket, ProviderTicketStatus, TICKET_CATEGORIES } from "@/data/provider/businessData";
import { getStoredOrders, OrderItem } from "@/data/ordersData";
import { formatDate } from "@/data/customerData";

export const TICKET_VARIANT: Record<ProviderTicketStatus, "warning" | "info" | "success"> = { OPEN: "warning", IN_REVIEW: "info", RESOLVED: "success" };
export const TICKET_LABEL: Record<ProviderTicketStatus, string> = { OPEN: "Open", IN_REVIEW: "In review", RESOLVED: "Resolved" };

export default function ProviderSupport() {
  const router = useRouter();
  const [tickets, setTickets, hydrated] = useStored<ProviderTicket[]>(PTICKET_KEY, INITIAL_PTICKETS);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ category: TICKET_CATEGORIES[0], subject: "", description: "", orderNumber: "" });

  useEffect(() => setOrders(getStoredOrders()), []);

  const create = () => {
    if (form.subject.trim().length < 4 || form.description.trim().length < 10) return toast.error("Add a subject and a short description");
    const id = `PTK-${Math.floor(1000 + Math.random() * 9000)}`;
    const t: ProviderTicket = {
      id, subject: form.subject.trim(), category: form.category, orderNumber: form.orderNumber || undefined, description: form.description.trim(), status: "OPEN",
      createdAt: "2026-11-26", updatedAt: "2026-11-26", conversation: [{ id: "c1", from: "provider", text: form.description.trim(), time: "Just now" }],
    };
    setTickets((p) => [t, ...p]);
    setOpen(false); setForm({ category: TICKET_CATEGORIES[0], subject: "", description: "", orderNumber: "" });
    toast.success(`Ticket ${id} created`);
    router.push(`/provider/p_support/${id}`);
  };

  return (
    <DashboardPage>
      <PageHeader title="Help & Support" description="Answers, tickets and ways to reach the ServiceHub team."
        actions={<Button className="gap-1.5 rounded-xl" onClick={() => setOpen(true)}><Plus className="h-4 w-4" />New ticket</Button>} />

      <div className="grid gap-4 sm:grid-cols-3">
        {[{ icon: Mail, t: "Email support", d: "partners@servicehub.com", s: "Replies within 24 hours" }, { icon: Phone, t: "Partner hotline", d: "+880 9610-123456", s: "Sat–Thu, 9 AM – 8 PM" }, { icon: MessageCircle, t: "Live chat", d: "Chat with an agent", s: "Usually under 5 minutes" }].map((c) => (
          <button key={c.t} onClick={() => toast.info(c.t === "Live chat" ? "Live chat is coming soon" : c.d)} className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition-shadow hover:shadow-md">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><c.icon className="h-5 w-5" /></span>
            <span><span className="block text-sm font-semibold">{c.t}</span><span className="block text-xs text-foreground">{c.d}</span><span className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground"><Clock className="h-3 w-3" />{c.s}</span></span>
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Frequently asked questions" description="Quick answers for service partners.">
          <Accordion type="single" collapsible className="w-full">
            {PROVIDER_FAQS.map((f, i) => (
              <AccordionItem key={f.q} value={`f${i}`}><AccordionTrigger className="text-left text-sm">{f.q}</AccordionTrigger><AccordionContent className="text-sm text-muted-foreground">{f.a}</AccordionContent></AccordionItem>
            ))}
          </Accordion>
        </SectionCard>

        <SectionCard title="My tickets" description="Track conversations with support.">
          {!hydrated ? null : tickets.length === 0 ? (
            <EmptyState icon={Ticket} title="No tickets yet" description="Create one if you need help." />
          ) : (
            <ul className="space-y-2.5">
              {tickets.map((t) => (
                <li key={t.id}>
                  <Link href={`/provider/p_support/${t.id}`} className="block rounded-xl border border-border p-3.5 transition-colors hover:bg-muted/50">
                    <div className="flex items-start justify-between gap-2"><p className="text-sm font-semibold leading-snug">{t.subject}</p><Badge variant={TICKET_VARIANT[t.status]}>{TICKET_LABEL[t.status]}</Badge></div>
                    <p className="mt-1 text-[11px] text-muted-foreground">{t.id} · {t.category}{t.orderNumber && ` · ${t.orderNumber}`} · updated {formatDate(t.updatedAt)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><LifeBuoy className="h-5 w-5 text-primary" />New support ticket</DialogTitle><DialogDescription>Describe the issue and we will get back to you.</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Category"><NativeSelect value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{TICKET_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</NativeSelect></Field>
              <Field label="Related order (optional)"><NativeSelect value={form.orderNumber} onChange={(e) => setForm({ ...form, orderNumber: e.target.value })}><option value="">None</option>{orders.map((o) => <option key={o.id} value={o.orderNumber}>{o.orderNumber}</option>)}</NativeSelect></Field>
            </div>
            <Field label="Subject"><Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Short summary" /></Field>
            <Field label="Description"><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What happened?" /></Field>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={create}>Submit ticket</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardPage>
  );
}

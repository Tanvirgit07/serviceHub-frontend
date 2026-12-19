"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarCheck, CreditCard, Headphones, LifeBuoy, Mail, MessageCircle, Phone, Plus, Search, Ticket, UserCog, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { AccountPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { TicketStatusBadge } from "@/components/customer/StatusBadge";
import { FAQS, formatDate, type SupportTicket } from "@/data/customerData";
import { getStoredTickets } from "./ticketStore";
import { USE_BACKEND_SUPPORT } from "@/lib/flags";
import SupportLive from "./SupportLive";

const TOPICS = [
  { label: "Booking", hint: "Schedule, reschedule, provider response", icon: CalendarCheck },
  { label: "Payment", hint: "Methods, receipts and refunds", icon: CreditCard },
  { label: "Cancellation", hint: "Policy and free-cancel window", icon: XCircle },
  { label: "Account", hint: "Password, profile and security", icon: UserCog },
];

export default function SupportCenter() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => setTickets(getStoredTickets()), []);

  const faqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? FAQS.filter((f) => (f.question + f.answer + f.category).toLowerCase().includes(q)) : FAQS.slice(0, 6);
    return list;
  }, [query]);

  return (
    <AccountPage>
      <PageHeader
        title="Help & Support"
        description="Find quick answers or talk to our team."
        actions={
          <Button asChild className="h-10 gap-1.5 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900">
            <Link href="/account/support/new"><Plus className="h-4 w-4" />New ticket</Link>
          </Button>
        }
      />

      <section className="rounded-xl bg-slate-900 p-6 text-white sm:p-8">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300"><LifeBuoy className="h-4 w-4" />Help center</div>
        <h2 className="mt-2 text-xl font-bold sm:text-2xl">How can we help you today?</h2>
        <div className="relative mt-4 max-w-xl">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search help topics (e.g. refund, cancel)" className="h-11 border-0 bg-background pl-10 text-foreground" />
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {TOPICS.map((t) => (
          <Link key={t.label} href="/faq" className="group rounded-xl border border-border/80 bg-card p-4 transition-colors hover:border-slate-400 dark:hover:border-slate-600">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-foreground transition-colors group-hover:bg-slate-900 group-hover:text-white dark:group-hover:bg-slate-100 dark:group-hover:text-slate-900"><t.icon className="h-4 w-4" /></div>
            <p className="mt-3 text-sm font-bold">{t.label}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{t.hint}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="text-base font-bold">{query ? "Search results" : "Frequently asked questions"}</h2>
            {faqs.length === 0 ? (
              <p className="py-6 text-sm text-muted-foreground">No topics match “{query}”. Try another keyword or open a ticket.</p>
            ) : (
              <Accordion type="single" collapsible className="mt-2">
                {faqs.map((f) => (
                  <AccordionItem key={f.id} value={f.id}>
                    <AccordionTrigger>{f.question}</AccordionTrigger>
                    <AccordionContent className="text-muted-foreground">{f.answer}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            )}
            <Link href="/faq" className="mt-3 inline-block text-xs font-semibold underline-offset-4 hover:underline">View all FAQs →</Link>
          </section>

          {USE_BACKEND_SUPPORT ? <SupportLive /> : (
          <section className="space-y-3">
            <h2 className="text-base font-bold">My tickets</h2>
            {tickets.length === 0 ? (
              <EmptyState icon={Ticket} title="No tickets yet" description="Having an issue with a booking or payment? We're here to help." action={<Button asChild><Link href="/account/support/new">Submit a ticket</Link></Button>} />
            ) : (
              <div className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border bg-card">
                {tickets.map((t) => (
                  <Link key={t.id} href={`/account/support/${t.id}`} className="flex items-center gap-3 p-4 transition-colors hover:bg-muted/50">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted"><Ticket className="h-5 w-5 text-muted-foreground" /></div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{t.subject}</p>
                      <p className="truncate text-xs text-muted-foreground">{t.id} · {t.category}{t.orderNumber ? ` · ${t.orderNumber}` : ""} · Updated {formatDate(t.updatedAt)}</p>
                    </div>
                    <TicketStatusBadge status={t.status} />
                  </Link>
                ))}
              </div>
            )}
          </section>
          )}
        </div>

        <aside className="h-fit space-y-3 rounded-xl border border-border/80 bg-card p-5 lg:sticky lg:top-24">
          <h2 className="flex items-center gap-2 text-base font-bold"><Headphones className="h-4 w-4" />Contact us</h2>
          {[
            { icon: Mail, label: "Email", value: "support@servicehub.com" },
            { icon: Phone, label: "Phone", value: "+880 1700-000000" },
          ].map((c) => (
            <div key={c.label} className="flex items-center gap-3 rounded-lg bg-muted/45 p-3">
              <c.icon className="h-4 w-4 text-muted-foreground" />
              <div><p className="text-[11px] text-muted-foreground">{c.label}</p><p className="text-sm font-medium">{c.value}</p></div>
            </div>
          ))}
          <Button variant="outline" className="w-full gap-2 rounded-lg" onClick={() => import("sonner").then(({ toast }) => toast.info("Live chat is coming soon"))}>
            <MessageCircle className="h-4 w-4" />Live chat (soon)
          </Button>
          <p className="text-[11px] text-muted-foreground">Support hours: Sat–Thu, 9 AM – 9 PM.</p>
        </aside>
      </div>
    </AccountPage>
  );
}

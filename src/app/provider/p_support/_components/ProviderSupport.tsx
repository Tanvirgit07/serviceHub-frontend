"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CheckCircle2,
  ChevronRight,
  CircleDot,
  Clock,
  HelpCircle,
  LifeBuoy,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Ticket,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useStored } from "@/data/provider/useStored";
import {
  INITIAL_PTICKETS,
  PROVIDER_FAQS,
  PTICKET_KEY,
  ProviderTicket,
  ProviderTicketStatus,
  TICKET_CATEGORIES,
} from "@/data/provider/businessData";
import { getStoredOrders, OrderItem } from "@/data/ordersData";
import { formatDate } from "@/data/customerData";
import { cn } from "@/lib/utils";
import { USE_BACKEND_SUPPORT } from "@/lib/flags";
import { ProviderTicketsLive } from "./ProviderSupportLive";

export const TICKET_VARIANT: Record<ProviderTicketStatus, "warning" | "info" | "success"> = {
  OPEN: "warning",
  IN_REVIEW: "info",
  RESOLVED: "success",
};
export const TICKET_LABEL: Record<ProviderTicketStatus, string> = {
  OPEN: "Open",
  IN_REVIEW: "In review",
  RESOLVED: "Resolved",
};
export const TICKET_CHIP: Record<ProviderTicketStatus, { chip: string; dot: string }> = {
  OPEN: { chip: "bg-amber-500/10 text-amber-600", dot: "bg-amber-500" },
  IN_REVIEW: { chip: "bg-sky-500/10 text-sky-600", dot: "bg-sky-500" },
  RESOLVED: { chip: "bg-emerald-500/10 text-emerald-600", dot: "bg-emerald-500" },
};

type Filter = "ALL" | ProviderTicketStatus;
const NO_ORDER = "none";

export default function ProviderSupport() {
  const router = useRouter();
  const [tickets, setTickets, hydrated] = useStored<ProviderTicket[]>(PTICKET_KEY, INITIAL_PTICKETS);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    category: TICKET_CATEGORIES[0],
    subject: "",
    description: "",
    orderNumber: NO_ORDER,
  });
  const [filter, setFilter] = useState<Filter>("ALL");
  const [query, setQuery] = useState("");
  const [faqQuery, setFaqQuery] = useState("");

  useEffect(() => setOrders(getStoredOrders()), []);

  const countOf = (f: Filter) => (f === "ALL" ? tickets.length : tickets.filter((t) => t.status === f).length);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tickets.filter(
      (t) =>
        (filter === "ALL" || t.status === filter) &&
        (!q || `${t.subject} ${t.id} ${t.category}`.toLowerCase().includes(q)),
    );
  }, [tickets, filter, query]);

  const faqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    return PROVIDER_FAQS.filter((f) => !q || `${f.q} ${f.a}`.toLowerCase().includes(q));
  }, [faqQuery]);

  const create = () => {
    if (form.subject.trim().length < 4 || form.description.trim().length < 10) {
      return toast.error("Add a subject and a short description");
    }
    const id = `PTK-${Math.floor(1000 + Math.random() * 9000)}`;
    const t: ProviderTicket = {
      id,
      subject: form.subject.trim(),
      category: form.category,
      orderNumber: form.orderNumber !== NO_ORDER ? form.orderNumber : undefined,
      description: form.description.trim(),
      status: "OPEN",
      createdAt: "2026-11-26",
      updatedAt: "2026-11-26",
      conversation: [{ id: "c1", from: "provider", text: form.description.trim(), time: "Just now" }],
    };
    setTickets((p) => [t, ...p]);
    setOpen(false);
    setForm({ category: TICKET_CATEGORIES[0], subject: "", description: "", orderNumber: NO_ORDER });
    toast.success(`Ticket ${id} created`);
    router.push(`/provider/p_support/${id}`);
  };

  const STATS = [
    { icon: Ticket, label: "Total tickets", value: tickets.length },
    { icon: CircleDot, label: "Open", value: tickets.filter((t) => t.status === "OPEN").length },
    { icon: Clock, label: "In review", value: tickets.filter((t) => t.status === "IN_REVIEW").length },
    { icon: CheckCircle2, label: "Resolved", value: tickets.filter((t) => t.status === "RESOLVED").length },
  ];

  const CONTACTS = [
    {
      icon: Mail,
      t: "Email support",
      d: "partners@servicehub.com",
      s: "Replies within 24 hours",
      href: "mailto:partners@servicehub.com",
    },
    {
      icon: Phone,
      t: "Partner hotline",
      d: "+880 9610-123456",
      s: "Sat–Thu, 9 AM – 8 PM",
      href: "tel:+8809610123456",
    },
    {
      icon: MessageCircle,
      t: "Live chat",
      d: "Chat with an agent",
      s: "Usually under 5 minutes",
      href: "",
    },
  ];

  return (
    <div className="p-6">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Help &amp; Support</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Answers, tickets and ways to reach the ServiceHub team.
            </p>
          </div>
          <Button className="h-9 gap-1.5 rounded-md px-4 text-xs font-semibold" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            New ticket
          </Button>
        </div>

        {/* Contact cards */}
        <div className="grid gap-4 md:grid-cols-3">
          {CONTACTS.map((c) => {
            const Body = (
              <>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-foreground transition-colors group-hover:bg-foreground group-hover:text-background">
                  <c.icon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-foreground sm:text-base">{c.t}</span>
                  <span className="block text-xs text-foreground/80 sm:text-sm">{c.d}</span>
                  <span className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    {c.s}
                  </span>
                </span>
              </>
            );
            const cls =
              "group flex items-start gap-3.5 rounded-md border border-border/80 bg-card p-4 text-left transition-colors hover:border-border";
            return c.href ? (
              <a key={c.t} href={c.href} className={cls}>
                {Body}
              </a>
            ) : (
              <button
                key={c.t}
                type="button"
                onClick={() => toast.info("Live chat is coming soon")}
                className={cls}
              >
                {Body}
              </button>
            );
          })}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="flex items-center gap-3.5 rounded-md border border-border/80 bg-card p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                <s.icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-2xl font-bold leading-none text-foreground tabular-nums">{s.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid items-start gap-6 xl:grid-cols-2">
          {/* FAQ */}
          <section className="overflow-hidden rounded-md border border-border/80 bg-card">
            <div className="flex items-start gap-3 border-b border-border/70 bg-muted/20 px-5 py-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                <HelpCircle className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold tracking-tight text-foreground sm:text-base">
                  Frequently asked questions
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">Quick answers for service partners.</p>
              </div>
            </div>
            <div className="space-y-4 p-5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={faqQuery}
                  onChange={(e) => setFaqQuery(e.target.value)}
                  placeholder="Search help articles..."
                  aria-label="Search FAQs"
                  className="h-9 rounded-md border-border/80 bg-muted/30 pl-9 pr-8 text-sm focus-visible:bg-background"
                />
                {faqQuery && (
                  <button
                    type="button"
                    onClick={() => setFaqQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              {faqs.length === 0 ? (
                <p className="rounded-md bg-muted/40 p-5 text-center text-sm text-muted-foreground">
                  No answers found. Try different words or{" "}
                  <button type="button" onClick={() => setOpen(true)} className="font-semibold text-primary hover:underline">
                    open a ticket
                  </button>
                  .
                </p>
              ) : (
                <Accordion type="single" collapsible className="w-full space-y-2">
                  {faqs.map((f, i) => (
                    <AccordionItem
                      key={f.q}
                      value={`f${i}`}
                      className="rounded-md border border-border/80 bg-background px-4 data-[state=open]:border-primary/40 data-[state=open]:bg-primary/[0.02]"
                    >
                      <AccordionTrigger className="py-3.5 text-left text-sm font-semibold hover:no-underline">
                        {f.q}
                      </AccordionTrigger>
                      <AccordionContent className="pb-3.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                        {f.a}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              )}
            </div>
          </section>

          {USE_BACKEND_SUPPORT ? (
            <ProviderTicketsLive open={open} onOpenChange={setOpen} />
          ) : (
            <>
              {/* Tickets */}
              <section className="overflow-hidden rounded-md border border-border/80 bg-card">
                <div className="flex items-start gap-3 border-b border-border/70 bg-muted/20 px-5 py-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                    <Ticket className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="text-sm font-bold tracking-tight text-foreground sm:text-base">My tickets</h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">Track conversations with support.</p>
                  </div>
                </div>
                <div className="space-y-4 p-5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search tickets..."
                      aria-label="Search tickets"
                      className="h-9 rounded-md border-border/80 bg-muted/30 pl-9 pr-8 text-sm focus-visible:bg-background"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery("")}
                        aria-label="Clear search"
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    {(
                      [
                        ["ALL", "All"],
                        ["OPEN", "Open"],
                        ["IN_REVIEW", "In review"],
                        ["RESOLVED", "Resolved"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setFilter(id)}
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                          filter === id
                            ? "bg-foreground text-background"
                            : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                      >
                        {label}
                        <span
                          className={cn(
                            "rounded px-1.5 py-0.5 text-[11px] leading-none tabular-nums",
                            filter === id ? "bg-background/20 text-background" : "bg-background text-muted-foreground",
                          )}
                        >
                          {countOf(id)}
                        </span>
                      </button>
                    ))}
                  </div>

                  {!hydrated ? null : shown.length === 0 ? (
                    <div className="rounded-md border border-dashed border-border bg-muted/20 p-8 text-center">
                      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-md bg-muted text-muted-foreground">
                        <Ticket className="h-5 w-5" />
                      </div>
                      <h3 className="mt-3 text-sm font-bold text-foreground">
                        {tickets.length ? "No tickets match" : "No tickets yet"}
                      </h3>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {tickets.length ? "Try another search or filter." : "Create one if you need help."}
                      </p>
                      <Button className="mt-4 h-9 gap-1.5 rounded-md text-xs font-semibold" onClick={() => setOpen(true)}>
                        <Plus className="h-3.5 w-3.5" />
                        New ticket
                      </Button>
                    </div>
                  ) : (
                    <ul className="space-y-2.5">
                      {shown.map((t) => {
                        const st = TICKET_CHIP[t.status];
                        return (
                          <li key={t.id}>
                            <Link
                              href={`/provider/p_support/${t.id}`}
                              className="group flex items-center gap-3.5 rounded-md border border-border/80 bg-background p-3.5 transition-colors hover:border-border"
                            >
                              <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-md", st.chip)}>
                                <LifeBuoy className="h-4 w-4" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold text-foreground">{t.subject}</span>
                                <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                                  {t.id} · {t.category}
                                  {t.orderNumber && ` · ${t.orderNumber}`} · updated {formatDate(t.updatedAt)}
                                </span>
                              </span>
                              <span
                                className={cn(
                                  "hidden shrink-0 items-center gap-1.5 rounded px-2.5 py-0.5 text-xs font-semibold sm:inline-flex",
                                  st.chip,
                                )}
                              >
                                <span className={cn("h-1.5 w-1.5 rounded-full", st.dot)} />
                                {TICKET_LABEL[t.status]}
                              </span>
                              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </section>
            </>
          )}
        </div>

        {!USE_BACKEND_SUPPORT && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="rounded-md sm:max-w-lg">
              <DialogHeader className="border-b border-border/60 pb-3.5">
                <DialogTitle className="text-lg font-bold">New support ticket</DialogTitle>
                <DialogDescription>Describe the issue and we will get back to you.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-foreground">Category</label>
                    <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                      <SelectTrigger aria-label="Category" className="h-9 rounded-md text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TICKET_CATEGORIES.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-foreground">Related order (optional)</label>
                    <Select value={form.orderNumber} onValueChange={(v) => setForm({ ...form, orderNumber: v })}>
                      <SelectTrigger aria-label="Related order" className="h-9 rounded-md text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NO_ORDER}>None</SelectItem>
                        {orders.map((o) => (
                          <SelectItem key={o.id} value={o.orderNumber}>
                            {o.orderNumber}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="tk-subject" className="block text-xs font-semibold text-foreground">
                    Subject
                  </label>
                  <Input
                    id="tk-subject"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="Short summary"
                    className="h-9 rounded-md text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="tk-desc" className="block text-xs font-semibold text-foreground">
                    Description
                  </label>
                  <Textarea
                    id="tk-desc"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="What happened?"
                    className="min-h-[110px] rounded-md text-sm"
                  />
                </div>
              </div>
              <DialogFooter className="gap-2 sm:gap-0">
                <Button variant="outline" className="h-9 rounded-md" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button className="h-9 rounded-md px-5" onClick={create}>
                  Submit ticket
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </div>
  );
}

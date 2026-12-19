"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, HelpCircle, MessageSquare, Search, X } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/customer/EmptyState";
import { FAQS } from "@/data/customerData";
import { cn } from "@/lib/utils";

const TABS = ["All", "Account", "Booking", "Payment", "Cancellation"] as const;

export default function FaqPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("All");
  const [q, setQ] = useState("");

  const counts = useMemo(() => {
    const map: Record<string, number> = { All: FAQS.length };
    for (const f of FAQS) map[f.category] = (map[f.category] ?? 0) + 1;
    return map;
  }, []);

  const items = useMemo(() => {
    const s = q.toLowerCase().trim();
    return FAQS.filter((f) => (tab === "All" || f.category === tab) && (!s || `${f.question} ${f.answer}`.toLowerCase().includes(s)));
  }, [tab, q]);

  return (
    <div className="min-h-screen bg-background pb-16">
      {/* Header + Search */}
      <section className="border-b border-border/60 bg-muted/30 py-14 sm:py-20">
        <div className="container mx-auto px-4 text-center sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-primary shadow-xs">
            <HelpCircle className="h-3.5 w-3.5" />
            Help Center
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            Frequently Asked Questions
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-foreground/75 sm:text-base">
            Quick answers about accounts, bookings, payments, refunds, and cancellations.
          </p>
          <div className="relative mx-auto mt-7 max-w-lg">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search questions (e.g. refund, cash, booking)…"
              aria-label="Search FAQ questions"
              className="h-12 w-full rounded-xl border border-border bg-card pl-11 pr-10 text-sm text-foreground transition focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="container mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        {/* Category filter tabs */}
        <div className="mb-8 flex flex-wrap justify-center gap-2">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-bold transition-colors",
                tab === t
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground/75 hover:border-primary/40 hover:text-foreground",
              )}
            >
              <span>{t}</span>
              <span className={cn("rounded-full px-1.5 py-0.5 text-[10px]", tab === t ? "bg-white/20 text-white" : "bg-muted text-foreground/70")}>
                {counts[t] ?? 0}
              </span>
            </button>
          ))}
        </div>

        {/* Questions */}
        {items.length === 0 ? (
          <EmptyState
            icon={HelpCircle}
            title="No matching questions"
            description="Try different keywords, reset your filter, or contact our support team."
            action={
              <Button variant="outline" onClick={() => { setQ(""); setTab("All"); }}>
                Reset filters
              </Button>
            }
          />
        ) : (
          <Accordion type="single" collapsible className="space-y-3">
            {items.map((f, idx) => (
              <AccordionItem
                key={f.id}
                value={f.id}
                className="group rounded-xl border border-border/80 bg-card px-5 transition-colors data-[state=open]:border-primary/40 data-[state=open]:shadow-md sm:px-6"
              >
                <AccordionTrigger className="gap-4 py-4 text-left text-sm font-bold text-foreground hover:no-underline data-[state=open]:text-primary sm:text-[15px]">
                  <span className="flex min-w-0 flex-1 items-center gap-3.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-muted text-[11px] font-extrabold text-foreground/75 transition-colors group-data-[state=open]:bg-primary/10 group-data-[state=open]:text-primary">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="flex-1">{f.question}</span>
                    <span className="hidden rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-foreground/65 sm:inline-block">
                      {f.category}
                    </span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="pb-5 pl-10 text-sm leading-relaxed text-foreground/75">
                  {f.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}

        {/* Bottom Support Card */}
        <div className="mt-12 flex flex-col items-center justify-between gap-6 rounded-xl border border-border/80 bg-card p-6 sm:flex-row sm:p-8">
          <div className="flex items-start gap-4 text-center sm:text-left">
            <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary sm:flex">
              <MessageSquare className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-foreground">Still need help?</h3>
              <p className="mt-1 text-sm text-foreground/75">
                Our support team is available to help with bookings, payments, or custom requests.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Button asChild variant="outline" className="rounded-xl">
              <Link href="/services">Browse Services</Link>
            </Button>
            <Button asChild className="gap-1.5 rounded-xl">
              <Link href="/contact">
                Contact Support <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

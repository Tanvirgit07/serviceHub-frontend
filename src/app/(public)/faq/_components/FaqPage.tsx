"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, HelpCircle } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/customer/EmptyState";
import { FAQS } from "@/data/customerData";
import { cn } from "@/lib/utils";

const TABS = ["All", "Account", "Booking", "Payment", "Cancellation"] as const;

export default function FaqPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("All");
  const [q, setQ] = useState("");

  const items = useMemo(() => {
    const s = q.toLowerCase().trim();
    return FAQS.filter((f) => (tab === "All" || f.category === tab) && (!s || `${f.question} ${f.answer}`.toLowerCase().includes(s)));
  }, [tab, q]);

  return (
    <div className="bg-background">
      <section className="border-b border-border/60 bg-muted/30 py-12 sm:py-16">
        <div className="container mx-auto px-4 text-center sm:px-6 lg:px-8">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Help Center</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Frequently asked questions</h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground sm:text-base">Quick answers about accounts, bookings, payments and cancellations.</p>
          <div className="relative mx-auto mt-6 max-w-lg">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search questions…" className="h-11 w-full rounded-xl border border-border bg-card pl-10 pr-3 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/20" />
          </div>
        </div>
      </section>

      <div className="container mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-6 flex flex-wrap justify-center gap-2">
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)} className={cn("rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors", tab === t ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground")}>{t}</button>
          ))}
        </div>

        {items.length === 0 ? (
          <EmptyState icon={HelpCircle} title="No matching questions" description="Try different keywords or contact our support team." />
        ) : (
          <Accordion type="single" collapsible className="space-y-3">
            {items.map((f) => (
              <AccordionItem key={f.id} value={f.id} className="rounded-2xl border border-border bg-card px-5 shadow-sm">
                <AccordionTrigger className="text-left text-sm font-semibold hover:no-underline">{f.question}</AccordionTrigger>
                <AccordionContent className="text-sm leading-relaxed text-muted-foreground">{f.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}

        <div className="mt-12 rounded-2xl border border-border bg-card p-7 text-center shadow-sm">
          <h3 className="text-lg font-bold">Still need help?</h3>
          <p className="mt-1 text-sm text-muted-foreground">Our support team usually replies within a few hours.</p>
          <Button asChild className="mt-4"><Link href="/contact">Contact support</Link></Button>
        </div>
      </div>
    </div>
  );
}

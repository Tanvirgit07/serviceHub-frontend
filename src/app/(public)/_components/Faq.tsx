import React from "react";
import Link from "next/link";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { SectionHeading } from "@/components/customer/PageHeader";
import { FAQS } from "@/data/customerData";

export default function Faq() {
  return (
    <section className="bg-background py-16 sm:py-20">
      <div className="container mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <SectionHeading align="center" eyebrow="FAQ" title="Questions? We have answers" />
        <Accordion type="single" collapsible className="mt-10 space-y-3">
          {FAQS.slice(0, 5).map((f) => (
            <AccordionItem key={f.id} value={f.id} className="rounded-2xl border border-border bg-card px-5 shadow-sm transition-colors data-[state=open]:border-primary/40 data-[state=open]:shadow-md">
              <AccordionTrigger className="gap-3 text-left text-sm font-semibold hover:no-underline data-[state=open]:text-primary">
                <span className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-extrabold text-primary-foreground">{String(FAQS.indexOf(f) + 1).padStart(2, "0")}</span>
                  {f.question}
                </span>
              </AccordionTrigger>
              <AccordionContent className="pl-10 text-sm leading-relaxed text-muted-foreground">{f.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <p className="mt-8 text-center text-sm text-muted-foreground">
          More questions? <Link href="/faq" className="font-semibold text-primary underline underline-offset-4">Visit the full FAQ</Link>
        </p>
      </div>
    </section>
  );
}

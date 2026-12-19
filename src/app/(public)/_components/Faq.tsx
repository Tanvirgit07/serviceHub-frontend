import React from "react";
import Link from "next/link";
import { ArrowRight, HelpCircle, MessageSquare } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { FAQS } from "@/data/customerData";

export default function Faq() {
  return (
    <section className="border-t border-border/40 bg-muted/30 py-16 sm:py-24">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left sticky intro + support card */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-primary shadow-xs">
                <HelpCircle className="h-3.5 w-3.5" />
                FAQ
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                Questions? We have answers.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-foreground/75 sm:text-base">
                Everything you need to know about booking verified professionals, secure payments, refunds, and service guarantees.
              </p>

              <div className="mt-8 rounded-xl border border-border/80 bg-card p-5">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <MessageSquare className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">Still have questions?</h3>
                    <p className="mt-1 text-xs leading-relaxed text-foreground/75">
                      Can&apos;t find the answer you&apos;re looking for? Our support team is happy to help.
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <Button asChild size="sm" className="gap-1.5 rounded-xl">
                    <Link href="/contact">
                      Contact Support <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm" className="rounded-xl">
                    <Link href="/faq">View All FAQs</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Right accordion list */}
          <div className="lg:col-span-7">
            <Accordion type="single" collapsible className="space-y-3">
              {FAQS.slice(0, 6).map((f, idx) => (
                <AccordionItem
                  key={f.id}
                  value={f.id}
                  className="group rounded-xl border border-border/80 bg-card px-5 transition-colors data-[state=open]:border-primary/40 data-[state=open]:shadow-md sm:px-6"
                >
                  <AccordionTrigger className="gap-4 py-4 text-left text-sm font-bold text-foreground hover:no-underline data-[state=open]:text-primary sm:text-[15px]">
                    <span className="flex items-center gap-3.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-muted text-[11px] font-extrabold text-foreground/75 transition-colors group-data-[state=open]:bg-primary/10 group-data-[state=open]:text-primary">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span>{f.question}</span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="pb-5 pl-10 text-sm leading-relaxed text-foreground/75">
                    {f.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </div>
    </section>
  );
}

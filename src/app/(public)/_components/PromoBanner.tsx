"use client";

import React from "react";
import Link from "next/link";
import { Check, Copy, Gift } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const CODE = "WELCOME10";

/** First-booking offer. The code is honoured by the booking review step (see COUPONS in customerData). */
export default function PromoBanner() {
  const [copied, setCopied] = React.useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CODE);
      setCopied(true);
      toast.success(`Code ${CODE} copied`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.message(`Use code ${CODE} at checkout`);
    }
  };

  return (
    <section className="py-10 sm:py-12">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-neutral-950 via-neutral-900 to-primary p-6 text-white shadow-xl sm:p-8 lg:px-12">
          <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-primary/40 blur-3xl" />
          <div className="relative flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
                <Gift className="h-6 w-6" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/70">New to ServiceHub?</p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Get 10% off your first booking</h2>
                <p className="mt-1.5 max-w-xl text-sm text-white/75">Apply the code on the booking review page. Valid on any service from a verified professional.</p>
              </div>
            </div>

            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
              <button
                onClick={copy}
                aria-label={`Copy promo code ${CODE}`}
                className="inline-flex items-center justify-between gap-3 rounded-xl border-2 border-dashed border-white/50 bg-white/10 px-5 py-3 font-mono text-lg font-bold tracking-widest backdrop-blur transition-colors hover:bg-white/20"
              >
                {CODE}
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </button>
              <Button asChild size="lg" className="rounded-full bg-white px-7 font-semibold text-neutral-900 hover:bg-white/90">
                <Link href="/services">Book now</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

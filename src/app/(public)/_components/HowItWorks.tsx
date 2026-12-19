import React from "react";
import Link from "next/link";
import { Search, CalendarCheck, ShieldCheck, ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

const STEPS = [
  {
    step: "01",
    icon: Search,
    title: "Choose a Service",
    description:
      "Explore vetted home & office services. Compare upfront pricing, reviews, and detailed service inclusions.",
  },
  {
    step: "02",
    icon: CalendarCheck,
    title: "Schedule Your Slot",
    description:
      "Pick a preferred date and time that fits your schedule. Receive instant booking confirmation from verified pros.",
  },
  {
    step: "03",
    icon: ShieldCheck,
    title: "Relax & Pay Securely",
    description:
      "Our background-checked expert arrives on time to get the job done. Pay easily once you are 100% satisfied.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-16 sm:py-20 bg-muted/60 border-b border-border/40">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-14 sm:mb-16">
          <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
            <span className="h-0.5 w-6 rounded-full bg-primary" />
            <Sparkles className="h-3.5 w-3.5" />
            <span>How It Works</span>
            <span className="h-0.5 w-6 rounded-full bg-primary" />
          </p>
          <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight text-foreground">
            Simple Steps to Get Things Done
          </h2>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground">
            Booking professional, reliable services for your home or workplace has never been easier.
          </p>
        </div>

        {/* 3 Steps Grid with Connecting Line */}
        <div className="relative">
          {/* Connector Line for Desktop */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-1/2 left-[15%] right-[15%] h-0.5 -translate-y-8 bg-dashed border-t-2 border-dashed border-border -z-0"
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative z-10">
            {STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="group relative flex flex-col items-center text-center rounded-xl border border-border/70 bg-card p-6 sm:p-8 transition-[border-color,box-shadow] duration-300 ease-out hover:border-primary/50 hover:shadow-[0_12px_28px_-12px_rgba(0,0,0,0.12)]"
                >
                  {/* Step Number Badge */}
                  <div className="absolute -top-5 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-extrabold text-primary-foreground ring-4 ring-card" aria-label={`Step ${item.step}`}>
                    {item.step}
                  </div>

                  {/* Icon Box */}
                  <div className="mt-4 mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 text-primary transition-[transform,background-color] duration-300 ease-out group-hover:scale-105 group-hover:bg-primary/15">
                    <Icon className="h-7 w-7" />
                  </div>

                  {/* Title & Description */}
                  <h3 className="text-lg font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Call to Action Strip */}
        <div className="mt-14 sm:mt-16 flex flex-col sm:flex-row items-center justify-center gap-4 text-center">
          <p className="text-sm text-muted-foreground">
            Need urgent assistance or have custom requirements?
          </p>
          <Button asChild size="sm" className="gap-2 rounded-lg px-5 font-semibold">
            <Link href="/services">
              Get Started Now
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

      </div>
    </section>
  );
}

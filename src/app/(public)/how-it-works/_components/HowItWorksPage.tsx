import React from "react";
import Link from "next/link";
import {
  Sparkles,
  ArrowRight,
  UserPlus,
  FileCheck2,
  BellRing,
  Wallet,
  ShieldCheck,
  BadgeCheck,
  Lock,
  Headset,
  Award,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import HowItWorks from "../../_components/HowItWorks";
import Faq from "../../_components/Faq";
import CtaBanner from "../../_components/CtaBanner";

const PROVIDER_STEPS = [
  {
    icon: UserPlus,
    title: "Create your account",
    description: "Sign up in minutes and tell us about your trade, experience and the areas you serve.",
  },
  {
    icon: FileCheck2,
    title: "Get verified",
    description: "We check your identity and skills so customers can trust every profile on ServiceHub.",
  },
  {
    icon: BellRing,
    title: "Receive bookings",
    description: "List your services and rates, then accept the jobs that fit your schedule.",
  },
  {
    icon: Wallet,
    title: "Complete jobs & earn",
    description: "Finish the work, get reviewed, and grow your income with repeat customers.",
  },
];

const GUARANTEES = [
  { icon: BadgeCheck, title: "Verified professionals", description: "Identity and skill checks before anyone joins." },
  { icon: Lock, title: "Secure payments", description: "Pay only once you are satisfied with the work." },
  { icon: Award, title: "30-day quality guarantee", description: "If something is not right, we make it right." },
  { icon: Headset, title: "Support when you need it", description: "Our team is a call or message away." },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border/40 bg-muted/20 py-16 sm:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center opacity-40 dark:opacity-20"
        >
          <div className="h-[400px] w-[500px] rounded-full bg-primary/5 blur-3xl" />
        </div>
        <div className="container mx-auto max-w-4xl space-y-4 px-4 text-center sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground shadow-2xs">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span>How It Works</span>
          </div>
          <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl md:text-5xl">
            Getting Things Fixed,{" "}
            <span className="text-primary underline decoration-primary/30 decoration-wavy underline-offset-4">
              Made Simple
            </span>
          </h1>
          <p className="mx-auto max-w-2xl pt-1 text-sm leading-relaxed text-muted-foreground sm:text-base md:text-lg">
            From finding the right professional to paying securely, here is exactly how ServiceHub takes the stress out of home and office services.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
            <Button asChild size="lg" className="gap-2 rounded-full px-6">
              <Link href="/services">
                Browse Services
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-full px-6">
              <Link href="/contact">Talk to Us</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Customer steps */}
      <HowItWorks />

      {/* Guarantees */}
      <section className="border-b border-border/40 bg-background py-16 sm:py-20">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
              <ShieldCheck className="h-3.5 w-3.5" />
              Our Promise
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Book with Confidence</h2>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">
              Every booking on ServiceHub is protected from start to finish.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {GUARANTEES.map((g) => {
              const Icon = g.icon;
              return (
                <div
                  key={g.title}
                  className="rounded-2xl border border-border/70 bg-card p-6 text-center shadow-sm transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-md"
                >
                  <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-semibold text-foreground">{g.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">{g.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Provider steps */}
      <section className="border-b border-border/40 bg-muted/40 py-16 sm:py-20">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              For Service Providers
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Grow Your Business with ServiceHub</h2>
            <p className="mt-3 text-sm text-muted-foreground sm:text-base">
              Are you a skilled professional? Here is how you start earning.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PROVIDER_STEPS.map((s, i) => {
              const Icon = s.icon;
              return (
                <div key={s.title} className="relative rounded-2xl border border-border/70 bg-card p-6 shadow-sm">
                  <span className="absolute right-4 top-4 text-3xl font-extrabold text-primary/15">0{i + 1}</span>
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-semibold text-foreground">{s.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">{s.description}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-10 text-center">
            <Button asChild className="gap-2 rounded-full px-6">
              <Link href="/provider/p_services/create">
                Become a Provider
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <Faq />
      <CtaBanner />
    </div>
  );
}

import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Sparkles,
  ShieldCheck,
  Users,
  Star,
  Award,
  CheckCircle2,
  HeartHandshake,
  ArrowRight,
  Clock,
  TrendingUp,
  Search,
  CalendarCheck,
  CreditCard,
  Wrench,
  MessageSquareHeart,
  Store,
  UserRound,
  LayoutDashboard,
  BadgeCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const STATS = [
  { value: "15,000+", label: "Completed Bookings", icon: CheckCircle2 },
  { value: "500+", label: "Verified Professionals", icon: Users },
  { value: "4.9 / 5", label: "Average Customer Rating", icon: Star },
  { value: "99.2%", label: "On-Time Service Rate", icon: Clock },
];

const PLATFORM_ROLES = [
  {
    icon: UserRound,
    tag: "For Customers",
    title: "Find, book & relax",
    points: [
      "Browse verified services with upfront pricing",
      "Book a date and time in a few clicks",
      "Track orders, chat with pros and leave reviews",
    ],
    href: "/services",
    cta: "Explore services",
  },
  {
    icon: Store,
    tag: "For Providers",
    title: "Run your business",
    points: [
      "List services, set your own rates and availability",
      "Manage orders, calendar, customers and staff",
      "Track earnings, request payouts, grow with reviews",
    ],
    href: "/provider/p_services/create",
    cta: "Become a provider",
  },
  {
    icon: LayoutDashboard,
    tag: "Behind the scenes",
    title: "Trust, kept in check",
    points: [
      "Every business is verified before going live",
      "Services moderated, disputes and refunds handled",
      "Fair commissions and transparent payouts",
    ],
    href: "/how-it-works",
    cta: "See how it works",
  },
];

const JOURNEY = [
  { icon: Search, title: "Discover", text: "Compare vetted services, prices and reviews." },
  { icon: CalendarCheck, title: "Book", text: "Pick your slot. The provider confirms it." },
  { icon: CreditCard, title: "Pay securely", text: "Pay online once your booking is confirmed." },
  { icon: Wrench, title: "Job done", text: "Your pro completes the work on time." },
  { icon: MessageSquareHeart, title: "Review", text: "Rate the experience and help others choose." },
];

const OFFERINGS = [
  { title: "Home Cleaning", image: "/hero-cleaning.jpg", span: "md:col-span-3" },
  { title: "Electrical Work", image: "/hero-electrical.jpg", span: "md:col-span-3" },
  { title: "Plumbing", image: "/hero-plumbing.jpg", span: "md:col-span-2" },
  { title: "Painting", image: "/hero-painting.jpg", span: "md:col-span-2" },
  { title: "Home Repair", image: "/hero-home-repair.jpg", span: "col-span-2 md:col-span-2" },
];

const CORE_VALUES = [
  {
    icon: ShieldCheck,
    title: "Trust & Safety First",
    description: "Every service partner goes through identity verification and skill checks before joining.",
  },
  {
    icon: Award,
    title: "Guaranteed Quality",
    description: "A 30-day quality guarantee on every job. If something is not right, we make it right.",
  },
  {
    icon: TrendingUp,
    title: "Transparent & Fair Rates",
    description: "No hidden fees. See clear pricing and what is included before you book.",
  },
  {
    icon: HeartHandshake,
    title: "Empowering Local Pros",
    description: "We help independent technicians and small businesses grow their earnings and reputation.",
  },
];

const STORY_POINTS = [
  "Verified and background-checked professionals",
  "Upfront, transparent pricing",
  "Secure payments and real reviews",
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* ───────── Hero ───────── */}
      <section className="relative overflow-hidden border-b border-border/40">

        <div className="container relative mx-auto grid items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:px-8">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5" />
              About ServiceHub
            </div>

            <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              Trusted local services,{" "}
              <span className="underline decoration-foreground/20 underline-offset-8">
                one tap away
              </span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              ServiceHub is a marketplace that connects people with verified home and office professionals —
              cleaners, electricians, plumbers, painters and more — with clear pricing, easy booking and a
              quality guarantee on every job.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="gap-2 rounded-full px-7 shadow-md">
                <Link href="/services">
                  Explore Services
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-full px-7">
                <Link href="/how-it-works">How It Works</Link>
              </Button>
            </div>
          </div>

          {/* Image collage */}
          <div className="relative mx-auto w-full max-w-lg">
            <div className="grid grid-cols-2 gap-4">
              <div className="relative mt-8 aspect-[3/4] overflow-hidden rounded-3xl shadow-xl ring-1 ring-border/60">
                <Image
                  src="/hero-home-repair.jpg"
                  alt="Professional carrying out a home repair"
                  fill
                  priority
                  sizes="(max-width: 1024px) 45vw, 240px"
                  className="object-cover"
                />
              </div>
              <div className="space-y-4">
                <div className="relative aspect-square overflow-hidden rounded-3xl shadow-xl ring-1 ring-border/60">
                  <Image
                    src="/hero-cleaning.jpg"
                    alt="Home cleaning service"
                    fill
                    sizes="(max-width: 1024px) 45vw, 240px"
                    className="object-cover"
                  />
                </div>
                <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-xl ring-1 ring-border/60">
                  <Image
                    src="/hero-electrical.jpg"
                    alt="Electrician at work"
                    fill
                    sizes="(max-width: 1024px) 45vw, 240px"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Floating badges */}
            <div className="absolute -left-3 bottom-10 flex items-center gap-3 rounded-2xl border border-border/60 bg-card/95 px-4 py-3 shadow-xl backdrop-blur sm:-left-8">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-foreground">
                <BadgeCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold leading-none">100% Verified</p>
                <p className="mt-1 text-[11px] text-muted-foreground">Background-checked pros</p>
              </div>
            </div>
            <div className="absolute -right-2 top-2 flex items-center gap-2 rounded-2xl border border-border/60 bg-card/95 px-3.5 py-2.5 shadow-xl backdrop-blur sm:-right-6">
              <Star className="h-4 w-4 fill-foreground text-foreground" />
              <span className="text-sm font-bold">4.9</span>
              <span className="text-[11px] text-muted-foreground">avg. rating</span>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── Stats ───────── */}
      <section className="border-b border-border/40 bg-card">
        <div className="container mx-auto px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {STATS.map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="flex flex-col items-center gap-2 text-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-muted text-foreground">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-2xl font-extrabold tracking-tight sm:text-3xl">{stat.value}</span>
                  <p className="text-xs font-medium text-muted-foreground sm:text-sm">{stat.label}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ───────── Story ───────── */}
      <section className="border-b border-border/40 py-16 sm:py-24">
        <div className="container mx-auto grid items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div className="relative">
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-xl ring-1 ring-border/60">
              <Image
                src="/hero-plumbing.jpg"
                alt="Plumber fixing a pipe"
                fill
                sizes="(max-width: 1024px) 100vw, 560px"
                className="object-cover"
              />
            </div>
            <div className="absolute -bottom-6 right-4 max-w-[220px] rounded-2xl bg-foreground p-5 text-background shadow-xl sm:right-8">
              <p className="text-3xl font-extrabold">30-day</p>
              <p className="mt-1 text-xs leading-relaxed text-background/70">
                quality guarantee on every completed service.
              </p>
            </div>
          </div>

          <div className="space-y-5">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">Our Story</span>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Hiring help should never be a gamble
            </h2>
            <p className="leading-relaxed text-muted-foreground">
              Finding a reliable technician used to mean asking around for phone numbers, waiting without knowing
              when someone would arrive, and negotiating prices on the spot with no warranty.
            </p>
            <p className="leading-relaxed text-muted-foreground">
              <strong className="text-foreground">ServiceHub</strong> brings order and accountability to local
              services. Customers get on-demand booking with clear pricing. Skilled professionals get steady
              work, the tools to run their business, and fair pay. Everyone benefits from a marketplace built on
              trust.
            </p>
            <ul className="space-y-2.5 pt-1 text-sm font-medium">
              {STORY_POINTS.map((item) => (
                <li key={item} className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-foreground" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ───────── Platform concept ───────── */}
      <section className="border-b border-border/40 bg-muted/30 py-16 sm:py-24">
        <div className="container mx-auto space-y-12 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl space-y-3 text-center">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">The Platform</span>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">One platform, built for everyone</h2>
            <p className="text-sm text-muted-foreground sm:text-base">
              ServiceHub is more than a listing site. It is a complete system that serves customers and
              providers, kept trustworthy by a dedicated admin team.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {PLATFORM_ROLES.map((role) => {
              const Icon = role.icon;
              return (
                <div
                  key={role.tag}
                  className="group flex flex-col rounded-3xl border border-border/70 bg-card p-7 shadow-sm transition-all hover:-translate-y-1 hover:border-foreground/30 hover:shadow-lg"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-foreground transition-colors group-hover:bg-foreground group-hover:text-background">
                    <Icon className="h-7 w-7" />
                  </div>
                  <p className="mt-5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{role.tag}</p>
                  <h3 className="mt-1 text-xl font-bold">{role.title}</h3>
                  <ul className="mt-4 flex-1 space-y-2.5 text-sm text-muted-foreground">
                    {role.points.map((p) => (
                      <li key={p} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                        {p}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={role.href}
                    className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:underline"
                  >
                    {role.cta}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ───────── Journey ───────── */}
      <section className="border-b border-border/40 py-16 sm:py-24">
        <div className="container mx-auto space-y-12 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl space-y-3 text-center">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">The Journey</span>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">From request to review</h2>
          </div>

          <ol className="relative grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
            <div
              aria-hidden="true"
              className="absolute left-[10%] right-[10%] top-7 hidden border-t-2 border-dashed border-border lg:block"
            />
            {JOURNEY.map((step, i) => {
              const Icon = step.icon;
              return (
                <li key={step.title} className="relative flex flex-col items-center text-center">
                  <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full bg-foreground text-background shadow-lg ring-8 ring-background">
                    <Icon className="h-6 w-6" />
                  </div>
                  <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Step {i + 1}</p>
                  <h3 className="mt-1 font-bold">{step.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">{step.text}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ───────── Offerings ───────── */}
      <section className="border-b border-border/40 bg-muted/30 py-16 sm:py-24">
        <div className="container mx-auto space-y-12 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-xl space-y-3">
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">What We Offer</span>
              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Services for every corner of your space
              </h2>
            </div>
            <Button asChild variant="outline" className="gap-2 rounded-full">
              <Link href="/categories">
                All categories
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-6">
            {OFFERINGS.map((item) => (
              <Link
                key={item.title}
                href="/services"
                className={`group relative aspect-[4/3] overflow-hidden rounded-3xl shadow-md ring-1 ring-border/60 ${item.span}`}
              >
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  sizes="(max-width: 768px) 50vw, 380px"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-4 text-white">
                  <span className="font-semibold">{item.title}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── Values ───────── */}
      <section className="border-b border-border/40 py-16 sm:py-24">
        <div className="container mx-auto space-y-12 px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl space-y-3 text-center">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">What Guides Us</span>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Our core principles</h2>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_VALUES.map((val) => {
              const Icon = val.icon;
              return (
                <div
                  key={val.title}
                  className="rounded-3xl border border-border/70 bg-card p-6 transition-all hover:-translate-y-1 hover:border-foreground/30 hover:shadow-lg"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-foreground">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold">{val.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{val.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ───────── CTA ───────── */}
      <section className="px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <div className="relative container mx-auto overflow-hidden rounded-[2rem] shadow-xl">
          <Image
            src="/hero-painting.jpg"
            alt=""
            fill
            sizes="(max-width: 1152px) 100vw, 1152px"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-black/70" />
          <div className="relative space-y-6 px-6 py-14 text-white sm:px-12 sm:py-20 lg:max-w-2xl">
            <h2 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              Ready for effortless service booking?
            </h2>
            <p className="text-sm leading-relaxed text-white/90 sm:text-base">
              Book trusted cleaning, repair, plumbing, electrical and painting professionals in just a few
              clicks — or join as a provider and grow your business with us.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="gap-2 rounded-full bg-white px-7 text-black hover:bg-white/90">
                <Link href="/services">
                  Explore All Services
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-full border-2 border-white bg-transparent px-7 text-white hover:bg-white hover:text-black"
              >
                <Link href="/provider/p_services/create">Become a Provider</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

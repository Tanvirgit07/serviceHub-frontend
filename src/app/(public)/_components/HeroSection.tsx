"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplets,
  Home,
  PaintRoller,
  Search,
  ShieldCheck,
  Sparkles,
  Wallet,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LocationField } from "@/components/customer/LocationPicker";
import { cn } from "@/lib/utils";

/**
 * Every slide uses a custom AI-generated image where the MAIN SUBJECT sits on the
 * right two-thirds, clear of the content card on the left. The left third is darker
 * to contrast with the translucent card overlay.
 */
const SLIDES = [
  {
    image: "/hero-home-repair.jpg",
    fit: "object-right object-center",
    eyebrow: "Trusted Home Services",
    title: "Reliable Home Services That Last.",
    text: "Find, book and manage verified professionals for repairs, cleaning, maintenance and installations with guaranteed quality at upfront prices.",
    tag: { icon: Home, name: "Home Repairs & Care", note: "Maintenance · Installations", href: "/services" },
  },
  {
    image: "/hero-cleaning.jpg",
    fit: "object-right object-center",
    eyebrow: "Spotless Every Time",
    title: "A Cleaner Home, Booked in Minutes.",
    text: "Deep cleaning, sofa and carpet care and sanitization by background-checked teams who arrive on time and leave your space sparkling.",
    tag: { icon: Sparkles, name: "Home Cleaning", note: "from $28", href: "/services?category=Cleaning" },
  },
  {
    image: "/hero-electrical.jpg",
    fit: "object-right object-center",
    eyebrow: "Safe & Certified",
    title: "Electrical & Repairs Done Right.",
    text: "From switchboards to wiring, certified and safety-trained experts fix it properly, backed by a 30-day service guarantee.",
    tag: { icon: Zap, name: "Electrical Repair", note: "from $22", href: "/services?category=Electrical" },
  },
  {
    image: "/hero-plumbing.jpg",
    fit: "object-right object-center",
    eyebrow: "Fast & Leak-Free",
    title: "Plumbing Problems Fixed Fast.",
    text: "Leaking taps, blocked drains and bathroom fittings handled the same day by licensed plumbers with upfront, transparent pricing.",
    tag: { icon: Droplets, name: "Plumbing", note: "from $30", href: "/services?category=Plumbing" },
  },
  {
    image: "/hero-painting.jpg",
    fit: "object-right object-center",
    eyebrow: "Fresh Walls, Zero Mess",
    title: "Interior Painting, Done Beautifully.",
    text: "Careful prep, premium paint and a clean finish. Book skilled painters for a single room or your whole home.",
    tag: { icon: PaintRoller, name: "Painting", note: "from $48", href: "/services?category=Painting" },
  },
];

const POPULAR_TAGS = ["AC Repair", "Home Cleaning", "Plumbing", "Electrician", "Appliance Repair"];

const TRUST = [
  { icon: ShieldCheck, title: "Verified Experts", text: "Every professional is background checked and vetted." },
  { icon: Clock, title: "On-Time Service", text: "Easy booking with guaranteed punctuality." },
  { icon: Wallet, title: "Transparent Pricing", text: "Upfront estimates with zero hidden fees." },
];

export default function HeroSection() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [locations, setLocations] = useState<string[]>([]);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  // Deep link to a slide, e.g. /?slide=3 (also pauses auto-advance)
  useEffect(() => {
    const n = Number(new URLSearchParams(window.location.search).get("slide"));
    if (Number.isInteger(n) && n >= 1 && n <= SLIDES.length) {
      setActive(n - 1);
      setPaused(true);
    }
  }, []);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setActive((i) => (i + 1) % SLIDES.length), 6000);
    return () => clearInterval(t);
  }, [paused]);

  const go = (dir: 1 | -1) => setActive((i) => (i + dir + SLIDES.length) % SLIDES.length);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("search", query.trim());
    if (locations.length) params.set("location", locations.join(","));
    router.push(`/services${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <section className="relative">
      <div
        className="relative isolate min-h-[720px] overflow-hidden bg-neutral-950 lg:h-[820px]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {/* Slides: subject on the right, left side fades to dark behind the card */}
        {SLIDES.map((s, i) => (
          <Image
            key={s.image}
            src={s.image}
            alt={s.tag.name}
            fill
            priority={i === 0}
            sizes="100vw"
            className={cn("-z-20 object-cover object-center transition-opacity duration-700", i === active ? "opacity-100" : "opacity-0")}
          />
        ))}
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-black/40 via-black/10 to-transparent" />

        <div className="container mx-auto flex min-h-[720px] items-center px-4 pb-28 pt-[230px] sm:px-6 sm:pt-12 lg:h-full lg:min-h-0 lg:px-8">
          {/* Translucent content card */}
          <div className="w-full max-w-xl rounded-3xl border border-white/50 bg-white/70 p-6 shadow-2xl backdrop-blur-md sm:p-9 dark:bg-neutral-900/75">
            {/* All slides' copy is stacked in one grid cell: card height = tallest slide, so nothing jumps on change */}
            <div className="grid">
              {SLIDES.map((s, i) => {
                const isActive = i === active;
                const Heading = isActive ? "h1" : "p";
                return (
                  <div
                    key={s.title}
                    aria-hidden={!isActive}
                    className={cn(
                      "col-start-1 row-start-1 transition-opacity duration-500",
                      isActive ? "opacity-100" : "pointer-events-none select-none opacity-0"
                    )}
                  >
                    <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
                      <span className="h-0.5 w-6 rounded-full bg-primary" />
                      {s.eyebrow}
                    </p>
                    <Heading className="mt-3 text-3xl font-extrabold leading-[1.12] tracking-tight text-neutral-900 sm:text-4xl lg:text-[42px]">
                      {s.title}
                    </Heading>
                    <p className="mt-4 w-full text-sm leading-relaxed text-neutral-700 sm:text-base">{s.text}</p>
                  </div>
                );
              })}
            </div>

            {/* Search */}
            <form
              onSubmit={handleSearch}
              className="mt-6 rounded-2xl border border-border bg-card p-2 shadow-sm focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/20"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex flex-1 items-center">
                  <Search className="absolute left-3.5 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search a service"
                    aria-label="Service"
                    className="h-11 w-full rounded-lg bg-transparent pl-10 pr-3 text-sm placeholder:text-muted-foreground focus:outline-none"
                  />
                </div>
                <div className="hidden h-6 w-px bg-border sm:block" />
                <div className="sm:w-44">
                  <LocationField variant="field" value={locations} onChange={setLocations} placeholder="Location" className="h-11" />
                </div>
                <Button type="submit" className="h-11 rounded-xl px-6 font-semibold">
                  Search
                </Button>
              </div>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-foreground/70">Popular:</span>
              {POPULAR_TAGS.map((tag) => (
                <Link
                  key={tag}
                  href={`/services?search=${encodeURIComponent(tag)}`}
                  className="rounded-full border border-border bg-card px-3 py-1 font-medium text-foreground/80 transition-colors hover:border-primary hover:text-primary"
                >
                  {tag}
                </Link>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="rounded-full px-7 font-semibold shadow-md">
                <Link href="/services">
                  Book a Service
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-full bg-transparent px-7 font-semibold">
                <Link href="/provider/p_services/create">Become a Provider</Link>
              </Button>
            </div>
          </div>
        </div>

        {/* Right side: names the service shown in the photo (stacked, so it never shifts the layout) */}
        <div className="pointer-events-none absolute right-4 top-8 z-10 hidden sm:block lg:right-12 lg:top-12">
          <div className="grid">
            {SLIDES.map((s, i) => {
              const Icon = s.tag.icon;
              const isActive = i === active;
              return (
                <Link
                  key={s.tag.name}
                  href={s.tag.href}
                  tabIndex={isActive ? 0 : -1}
                  aria-hidden={!isActive}
                  className={cn(
                    "col-start-1 row-start-1 flex items-center gap-3 rounded-2xl border border-white/40 bg-white/95 py-2.5 pl-2.5 pr-5 shadow-xl backdrop-blur transition-all duration-500",
                    isActive ? "pointer-events-auto translate-y-0 opacity-100" : "translate-y-2 opacity-0"
                  )}
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="flex items-center gap-1 text-sm font-extrabold text-neutral-900">
                      {s.tag.name}
                      <BadgeCheck className="h-4 w-4 text-emerald-600" />
                    </span>
                    <span className="block text-[11px] font-medium text-neutral-500">{s.tag.note}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Slider controls */}
        <div className="absolute bottom-24 right-4 z-10 flex items-center gap-3 sm:right-8 lg:right-12">
          <div className="flex items-center gap-1.5">
            {SLIDES.map((s, i) => (
              <button
                key={s.title}
                onClick={() => setActive(i)}
                aria-label={`Go to slide ${i + 1}: ${s.tag.name}`}
                className={cn("h-2 rounded-full transition-all", i === active ? "w-6 bg-primary" : "w-2 bg-white/60 hover:bg-white")}
              />
            ))}
          </div>
          <button onClick={() => go(-1)} aria-label="Previous slide" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-foreground shadow transition-colors hover:bg-primary hover:text-primary-foreground">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button onClick={() => go(1)} aria-label="Next slide" className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow transition-colors hover:bg-primary/90">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Overlapping trust strip */}
      <div className="container relative z-10 mx-auto -mt-14 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-xl sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {TRUST.map((t) => {
            const Icon = t.icon;
            return (
              <div key={t.title} className="flex items-center gap-4 p-5 sm:p-6">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">{t.title}</h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{t.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

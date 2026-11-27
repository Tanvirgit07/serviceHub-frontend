"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Droplets, Fan, PaintRoller, ShowerHead, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCategoryCount, type CategoryInfo } from "@/data/customerData";
import { useCategoryInfo } from "@/features/categories/hooks";
import { isOptimizable } from "@/lib/image";
import { USE_BACKEND_CATALOG } from "@/lib/flags";
import { useCatalogCategories } from "@/features/catalog/hooks";

const ICONS = {
  appliances: Fan,
  cleaning: Sparkles,
  plumbing: Droplets,
  electrical: Zap,
  painting: PaintRoller,
} as const;

interface Card {
  key: string;
  title: string;
  text: string;
  image: string;
  href: string;
  icon: React.ElementType;
  meta: string;
}

const buildCards = (categories: CategoryInfo[], liveCounts: Record<string, number>): Card[] => [
  ...categories.map<Card>((c) => {
    const n = USE_BACKEND_CATALOG ? liveCounts[c.slug] ?? 0 : getCategoryCount(c.name);
    return {
      key: c.slug,
      title: c.name === "Appliances" ? "AC & Appliance Repair" : `${c.name} Services`,
      text: c.description,
      image: c.image,
      href: `/services?category=${encodeURIComponent(c.name)}`,
      icon: ICONS[c.icon] ?? Sparkles,
      meta: `${n} service${n === 1 ? "" : "s"}`,
    };
  }),
  ...(USE_BACKEND_CATALOG ? [] : [{
    key: "bathroom",
    title: "Bathroom Deep Scrub",
    text: "Tiles, taps and fittings descaled and sanitized — a bathroom that looks and feels brand new.",
    image: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=800&auto=format&fit=crop",
    href: "/services/bathroom-deep-sanitization",
    icon: ShowerHead,
    meta: "Popular",
  }]),
];

export default function ServicesGrid() {
  const categories = useCategoryInfo();
  const apiCats = useCatalogCategories();
  const CARDS = useMemo(() => buildCards(categories, Object.fromEntries((apiCats.data ?? []).map((c) => [c.slug, c.servicesCount]))), [categories, apiCats.data]);
  return (
    <section className="bg-muted/60 py-16 sm:py-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
            <span className="h-0.5 w-6 rounded-full bg-primary" /> Services <span className="h-0.5 w-6 rounded-full bg-primary" />
          </p>
          <h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl">
            Home Services Built for Comfort &amp; Care.
          </h2>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            From a quick fix to a full refresh — choose a category and book a verified pro in minutes.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {CARDS.map((c) => {
            const Icon = c.icon;
            return (
              <article
                key={c.key}
                className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <Image
                    src={c.image}
                    alt={c.title}
                    fill
                    unoptimized={!isOptimizable(c.image)}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                  <span className="absolute bottom-3 left-3 rounded-full bg-background/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-foreground backdrop-blur">
                    {c.meta}
                  </span>
                </div>
                <div className="relative px-5 pb-5 pt-9">
                  <div className="absolute -top-6 right-5 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg ring-4 ring-card transition-transform duration-300 group-hover:-translate-y-1">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-bold text-foreground">{c.title}</h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{c.text}</p>
                  <Link
                    href={c.href}
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-primary after:absolute after:inset-0 after:content-[''] hover:gap-2.5 transition-all"
                  >
                    Read More <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-10 text-center">
          <Button asChild size="lg" className="rounded-full px-8 font-semibold shadow-md">
            <Link href="/services">
              View All Services <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

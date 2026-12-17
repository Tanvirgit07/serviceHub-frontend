"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Droplets, Fan, Layers, PaintRoller, ShowerHead, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/customer/EmptyState";
import { RequestServiceDialog } from "@/components/customer/RequestServiceDialog";
import { CATEGORY_INFO, getCategoryCount, type CategoryInfo } from "@/data/customerData";
import { toCategoryInfo } from "@/features/categories/adapter";
import { isOptimizable } from "@/lib/image";
import { USE_BACKEND_CATALOG, USE_BACKEND_CATEGORIES } from "@/lib/flags";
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
  detailsHref: string;
  subcategories: string[];
  icon: React.ElementType;
  meta: string;
}

const buildCards = (categories: CategoryInfo[], liveCounts: Record<string, number>): Card[] => [
  ...categories.map<Card>((c) => {
    const n = USE_BACKEND_CATALOG ? liveCounts[c.slug] ?? 0 : getCategoryCount(c.name);
    return {
      key: c.slug,
      title: c.name,
      text: c.description,
      image: c.image,
      href: `/services?category=${encodeURIComponent(c.name)}`,
      detailsHref: `/categories/${c.slug}`,
      subcategories: c.subcategories,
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
    detailsHref: "/services/bathroom-deep-sanitization",
    subcategories: [],
    icon: ShowerHead,
    meta: "Popular",
  }]),
];

function ServiceCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border/60 bg-card/80 shadow-sm">
      <div className="h-40 animate-pulse bg-muted" />
      <div className="p-4">
        <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
        <div className="mt-2.5 h-3.5 w-full animate-pulse rounded bg-muted" />
        <div className="mt-4 flex justify-between border-t border-border/50 pt-3">
          <div className="h-4 w-16 animate-pulse rounded bg-muted" />
          <div className="h-4 w-14 animate-pulse rounded bg-muted" />
        </div>
      </div>
    </div>
  );
}

export default function ServicesGrid() {
  const [reqOpen, setReqOpen] = useState(false);
  const apiCats = useCatalogCategories();
  const isLoading = USE_BACKEND_CATEGORIES && apiCats.isPending;
  const categories = useMemo(
    () => (USE_BACKEND_CATEGORIES ? (apiCats.data ?? []).map(toCategoryInfo) : CATEGORY_INFO),
    [apiCats.data],
  );
  const CARDS = useMemo(
    () => buildCards(categories, Object.fromEntries((apiCats.data ?? []).map((c) => [c.slug, c.servicesCount]))),
    [categories, apiCats.data],
  );

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-muted/50 via-background to-muted/30 py-14 sm:py-18">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
            <Sparkles className="h-3 w-3" /> Categories
          </p>
          <h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl">
            Browse by Service Category
          </h2>
          <p className="mt-2.5 text-sm text-muted-foreground sm:text-base">
            Pick a category to explore service types or jump straight into bookable services.
          </p>
        </div>

        {isLoading ? (
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => <ServiceCardSkeleton key={i} />)}
          </div>
        ) : CARDS.length === 0 ? (
          <div className="mt-10">
            <EmptyState
              icon={Layers}
              title="No categories available yet"
              description="Service categories will appear here once published by the platform."
              action={
                <Button asChild variant="outline">
                  <Link href="/services">Explore Services</Link>
                </Button>
              }
            />
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CARDS.map((c) => (
              <article
                key={c.key}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm transition-[border-color,box-shadow] duration-300 hover:border-primary/60 hover:shadow-[0_18px_36px_-12px_rgba(227,11,23,0.22)]"
              >
                <Link href={c.detailsHref} className="relative block h-40 overflow-hidden bg-muted">
                  <Image
                    src={c.image}
                    alt={c.title}
                    fill
                    unoptimized={!isOptimizable(c.image)}
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-70 transition-opacity duration-300 group-hover:opacity-90" />
                </Link>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="text-[17px] font-extrabold tracking-tight text-foreground transition-colors duration-200 group-hover:text-primary">
                      <Link href={c.detailsHref} className="line-clamp-1">{c.title}</Link>
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-foreground/75">{c.text}</p>
                    {c.subcategories.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {c.subcategories.slice(0, 2).map((sub) => (
                          <Link
                            key={sub}
                            href={`/services?category=${encodeURIComponent(c.title)}&search=${encodeURIComponent(sub)}`}
                            className="max-w-full truncate rounded-md border border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-semibold text-foreground/80 transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
                          >
                            {sub}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3 text-xs font-semibold">
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-foreground/75">{c.meta}</span>
                    <div className="flex items-center gap-3">
                      <Link href={c.detailsHref} className="text-foreground/70 transition-colors hover:text-foreground">
                        Details
                      </Link>
                      <Link href={c.href} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        Explore <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
                <div className="h-[2px] w-full origin-left scale-x-0 bg-gradient-to-r from-primary via-primary/70 to-transparent transition-transform duration-300 group-hover:scale-x-100" />
              </article>
            ))}
          </div>
        )}

        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="rounded-full px-7 font-semibold shadow-md">
            <Link href="/categories">
              View All Categories <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button variant="outline" size="lg" className="rounded-full px-6 text-sm font-medium" onClick={() => setReqOpen(true)}>
            Can&apos;t find a service? Request one
          </Button>
        </div>
      </div>
      <RequestServiceDialog open={reqOpen} onOpenChange={setReqOpen} />
    </section>
  );
}

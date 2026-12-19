"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Droplets, Fan, Layers, PaintRoller, ShowerHead, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CategoryCard, CategoryCardSkeleton } from "@/components/customer/CategoryCard";
import { EmptyState } from "@/components/customer/EmptyState";
import { RequestServiceDialog } from "@/components/customer/RequestServiceDialog";
import { CATEGORY_INFO, getCategoryCount, type CategoryInfo } from "@/data/customerData";
import { toCategoryInfo } from "@/features/categories/adapter";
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
          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => <CategoryCardSkeleton key={i} />)}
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
          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {CARDS.slice(0, 15).map((c) => (
              <CategoryCard
                key={c.key}
                title={c.title}
                meta={c.meta}
                image={c.image}
                href={c.detailsHref}
              />
            ))}
          </div>
        )}

        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="rounded-lg px-7 font-semibold">
            <Link href="/categories">
              View All Categories <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button variant="outline" size="lg" className="rounded-lg px-6 text-sm font-medium" onClick={() => setReqOpen(true)}>
            Can&apos;t find a service? Request one
          </Button>
        </div>
      </div>
      <RequestServiceDialog open={reqOpen} onOpenChange={setReqOpen} />
    </section>
  );
}

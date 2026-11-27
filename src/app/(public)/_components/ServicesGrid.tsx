"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Droplets, Fan, Layers, PaintRoller, ShowerHead, Sparkles, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/customer/EmptyState";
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
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="aspect-[16/10] animate-pulse bg-muted" />
      <div className="relative px-5 pb-5 pt-9">
        <div className="absolute -top-6 right-5 h-12 w-12 animate-pulse rounded-xl bg-muted ring-4 ring-card" />
        <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
        <div className="mt-3 h-3.5 w-full animate-pulse rounded bg-muted" />
        <div className="mt-2 h-3.5 w-4/5 animate-pulse rounded bg-muted" />
        <div className="mt-5 h-4 w-24 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}

export default function ServicesGrid() {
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
    <section className="bg-muted/60 py-16 sm:py-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
            <span className="h-0.5 w-6 rounded-full bg-primary" /> Categories <span className="h-0.5 w-6 rounded-full bg-primary" />
          </p>
          <h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl">
            Browse by Service Category.
          </h2>
          <p className="mt-3 text-sm text-muted-foreground sm:text-base">
            Pick a category to explore service types or jump straight into available services.
          </p>
        </div>

        {isLoading ? (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => <ServiceCardSkeleton key={i} />)}
          </div>
        ) : CARDS.length === 0 ? (
          <div className="mt-12">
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
                    <h3 className="text-lg font-bold text-foreground">
                      <Link href={c.detailsHref} className="transition-colors hover:text-primary">{c.title}</Link>
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{c.text}</p>
                    {c.subcategories.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {c.subcategories.slice(0, 3).map((sub) => (
                          <Link
                            key={sub}
                            href={`/services?category=${encodeURIComponent(c.title)}&search=${encodeURIComponent(sub)}`}
                            className="rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                          >
                            {sub}
                          </Link>
                        ))}
                        {c.subcategories.length > 3 && (
                          <span className="px-1 py-0.5 text-[11px] font-medium text-muted-foreground">+{c.subcategories.length - 3} more</span>
                        )}
                      </div>
                    )}
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <Button asChild variant="outline" size="sm" className="rounded-xl font-semibold">
                        <Link href={c.detailsHref}>View Details</Link>
                      </Button>
                      <Button asChild size="sm" className="gap-1 rounded-xl font-semibold">
                        <Link href={c.href}>
                          Explore Services <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="mt-10 text-center">
          <Button asChild size="lg" className="rounded-full px-8 font-semibold shadow-md">
            <Link href="/categories">
              View All Categories <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

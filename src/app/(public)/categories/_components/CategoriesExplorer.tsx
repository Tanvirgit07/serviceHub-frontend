"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Flame,
  HelpCircle,
  MapPin,
  Search,
  SearchX,
  Store,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CategoryCard, CategoryCardSkeleton } from "@/components/customer/CategoryCard";
import { ServiceCard } from "@/components/customer/ServiceCard";
import { EmptyState } from "@/components/customer/EmptyState";
import { PublicContainer, SectionHeading } from "@/components/customer/PageHeader";
import { type CategoryInfo } from "@/data/customerData";
import { useCategoryInfo } from "@/features/categories/hooks";
import { POPULAR_AREAS } from "@/data/locations";
import { getStoredServices, type Service } from "@/data/servicesData";
import { cn } from "@/lib/utils";
import { USE_BACKEND_CATALOG } from "@/lib/flags";
import { useCatalogCards, useCatalogCategories } from "@/features/catalog/hooks";

type Sort = "services" | "rating" | "name";
const SORT_LABEL: Record<Sort, string> = { services: "Most services", rating: "Top rated", name: "A to Z" };

interface Row {
  info: CategoryInfo;
  services: Service[];
  count: number;
  rating: number;
  from: number;
  providers: number;
  /** subcategories matching the current search (for highlighting) */
  matched: string[];
}

const enc = encodeURIComponent;

export default function CategoriesExplorer() {
  const CATEGORY_INFO = useCategoryInfo();
  const [services, setServices] = useState<Service[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("services");

  useEffect(() => {
    if (USE_BACKEND_CATALOG) return;
    setServices(getStoredServices());
    setLoaded(true);
  }, []);
  // live: per-category counts come from the API (servicesCount); the "most booked" strip from GET /services?sort=popular
  const apiCats = useCatalogCategories();
  const livePopular = useCatalogCards({ sort: "popular", limit: 4 });
  const liveLoaded = !apiCats.isPending;

  const needle = q.trim().toLowerCase();

  const rows: Row[] = useMemo(() => {
    const all = CATEGORY_INFO.map((info) => {
      const list = services.filter((s) => s.category === info.name);
      if (USE_BACKEND_CATALOG) {
        const match = apiCats.data?.find((c) => c.slug === info.slug);
        const n = match?.servicesCount ?? 0;
        const rating = match?.avgRating ?? 0;
        const matched = needle ? info.subcategories.filter((s) => s.toLowerCase().includes(needle)) : [];
        return { info, services: list, count: n, rating, from: 0, providers: 0, matched };
      }
      const rating = list.length ? list.reduce((n, s) => n + s.rating, 0) / list.length : 0;
      const matched = needle ? info.subcategories.filter((s) => s.toLowerCase().includes(needle)) : [];
      return {
        info,
        services: list,
        count: list.length,
        rating,
        from: list.length ? Math.min(...list.map((s) => s.price)) : 0,
        providers: new Set(list.map((s) => s.provider.id)).size,
        matched,
      };
    });

    const filtered = needle
      ? all.filter(
          (r) =>
            r.info.name.toLowerCase().includes(needle) ||
            r.info.description.toLowerCase().includes(needle) ||
            r.matched.length > 0 ||
            r.services.some((s) => s.title.toLowerCase().includes(needle))
        )
      : all;

    const sorters: Record<Sort, (a: Row, b: Row) => number> = {
      services: (a, b) => b.count - a.count || b.rating - a.rating,
      rating: (a, b) => b.rating - a.rating || b.count - a.count,
      name: (a, b) => a.info.name.localeCompare(b.info.name),
    };
    return [...filtered].sort(sorters[sort]);
  }, [services, needle, sort, CATEGORY_INFO, apiCats.data]);

  const totalServices = USE_BACKEND_CATALOG ? (apiCats.data ?? []).reduce((n, c) => n + c.servicesCount, 0) : services.length;
  const ratedCats = (apiCats.data ?? []).filter((c) => (c.avgRating ?? 0) > 0);
  const avgRating = USE_BACKEND_CATALOG
    ? (ratedCats.length ? ratedCats.reduce((n, c) => n + (c.avgRating ?? 0), 0) / ratedCats.length : 0)
    : services.length ? services.reduce((n, s) => n + s.rating, 0) / services.length : 0;
  const popularDummy = useMemo(() => [...services].sort((a, b) => b.reviewsCount - a.reviewsCount).slice(0, 4), [services]);
  const popular = USE_BACKEND_CATALOG ? livePopular.data ?? [] : popularDummy;
  const ready = USE_BACKEND_CATALOG ? liveLoaded : loaded;
  const trending = useMemo(() => CATEGORY_INFO.flatMap((c) => c.subcategories.slice(0, 2)).slice(0, 8), [CATEGORY_INFO]);

  return (
    <div className="min-h-screen bg-muted/20">
      {/* ------------------------------ header + search ------------------------------ */}
      <section className="border-b border-border/60 bg-background">
        <PublicContainer className="py-8 sm:py-12">
          <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Link href="/" className="hover:text-foreground">Home</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="font-medium text-foreground">Categories</span>
          </nav>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Browse by category</h1>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Find the right professional faster. Pick a category to see verified pros, upfront prices and real reviews.
              </p>
            </div>

            {ready && (
              <dl className="flex shrink-0 divide-x divide-border overflow-hidden rounded-xl border border-border/80 bg-muted/30">
                {[
                  { k: "Categories", v: CATEGORY_INFO.length },
                  { k: "Services", v: totalServices },
                  { k: "Avg. rating", v: avgRating ? avgRating.toFixed(1) : "–" },
                ].map((s) => (
                  <div key={s.k} className="px-5 py-3 text-center sm:px-7">
                    <dd className="text-2xl font-extrabold tabular-nums tracking-tight">{s.v}</dd>
                    <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{s.k}</dt>
                  </div>
                ))}
              </dl>
            )}
          </div>

          {/* search */}
          <div className="mt-7 flex items-center gap-2 rounded-xl border border-border/80 bg-muted/35 p-1.5 transition-colors focus-within:border-primary/50 focus-within:bg-background focus-within:ring-2 focus-within:ring-primary/15">
            <div className="relative flex flex-1 items-center">
              <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search categories or services, e.g. AC repair, sofa cleaning"
                aria-label="Search categories"
                className="h-11 w-full rounded-xl bg-transparent pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              {q && (
                <button
                  type="button"
                  onClick={() => setQ("")}
                  aria-label="Clear search"
                  className="absolute right-2 rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <Button asChild size="lg" className="hidden h-11 rounded-xl px-5 font-semibold shadow-none sm:inline-flex">
              <Link href={q.trim() ? `/search?q=${enc(q.trim())}` : "/services"}>
                {q.trim() ? "Search services" : "All services"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-muted-foreground"><Flame className="h-3.5 w-3.5 text-primary" />Trending:</span>
            {trending.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setQ(t)}
                className={cn(
                  "rounded-full border px-3 py-1 font-medium transition-colors",
                  q === t ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground/80 hover:border-primary hover:text-primary"
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </PublicContainer>
      </section>

      {/* ------------------------------ categories ------------------------------ */}
      <PublicContainer className="py-8 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            <span className="text-base font-extrabold text-foreground">{rows.length}</span> categor{rows.length === 1 ? "y" : "ies"}
            {needle && <> matching “<span className="font-semibold text-foreground">{q.trim()}</span>”</>}
          </p>
          <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
            <SelectTrigger className="h-9 w-[170px] rounded-lg bg-card text-xs font-semibold" aria-label="Sort categories">
              <span className="mr-1 text-muted-foreground">Sort:</span>
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {(Object.keys(SORT_LABEL) as Sort[]).map((s) => (
                <SelectItem key={s} value={s}>{SORT_LABEL[s]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="mt-6">
          {!ready ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {Array.from({ length: 10 }).map((_, i) => <CategoryCardSkeleton key={i} />)}
            </div>
          ) : rows.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title={`No category matches “${q.trim()}”`}
              description="Try a different word, or search all services instead."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Button variant="outline" onClick={() => setQ("")}>Clear search</Button>
                  <Button asChild><Link href={`/search?q=${enc(q.trim())}`}>Search all services</Link></Button>
                </div>
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {rows.map((r, i) => (
                <CategoryCard
                  key={r.info.slug}
                  title={r.info.name}
                  meta={`${r.count} service${r.count === 1 ? "" : "s"}`}
                  image={r.info.image}
                  href={`/categories/${r.info.slug}`}
                  priority={i < 5}
                />
              ))}

              {/* fills the last grid slot and gives users a way out when their category is missing */}
              {!needle && (
                <Link
                  href="/contact"
                  className="group relative flex h-40 flex-col items-center justify-center rounded-xl border-2 border-dashed border-border/80 bg-card/70 p-4 text-center transition-colors duration-200 hover:border-primary/50 hover:bg-primary/5"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform duration-200 group-hover:scale-105">
                    <HelpCircle className="h-5 w-5" />
                  </span>
                  <h3 className="mt-2.5 text-sm font-extrabold tracking-tight text-foreground">
                    Don&apos;t see yours?
                  </h3>
                  <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                    Request a service <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              )}
            </div>
          )}
        </div>
      </PublicContainer>

      {/* ------------------------------ popular services ------------------------------ */}
      {ready && popular.length > 0 && !needle && (
        <section className="border-t border-border/60 bg-background py-12 sm:py-14">
          <PublicContainer>
            <SectionHeading
              eyebrow="Popular right now"
              title="Most booked services"
              description="Skip the browsing. These are the services customers book most."
              action={<Button asChild variant="outline" className="rounded-lg"><Link href="/services">View all <ArrowRight className="h-4 w-4" /></Link></Button>}
            />
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {popular.map((s) => <ServiceCard key={s.id} service={s} />)}
            </div>
          </PublicContainer>
        </section>
      )}

      {/* ------------------------------ browse by area ------------------------------ */}
      <section className="border-t border-border/60 py-12 sm:py-14">
        <PublicContainer>
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <SectionHeading eyebrow="Near you" title="Browse by area" description="See which professionals can reach your neighbourhood today." />
            </div>
            <div className="lg:col-span-8">
              <div className="flex flex-wrap gap-2.5">
                {POPULAR_AREAS.map((a) => (
                  <Link
                    key={a}
                    href={`/services?location=${enc(a)}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-semibold transition-all hover:border-primary hover:text-primary"
                  >
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    {a}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </PublicContainer>
      </section>

      {/* ------------------------------ help ------------------------------ */}
      <section className="pb-14">
        <PublicContainer>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-neutral-950 via-neutral-900 to-primary p-7 text-white sm:p-9">
              <div aria-hidden className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-primary/40 blur-3xl" />
              <span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur"><HelpCircle className="h-5 w-5" /></span>
              <h3 className="relative mt-4 text-2xl font-extrabold tracking-tight">Can&apos;t find what you need?</h3>
              <p className="relative mt-2 max-w-sm text-sm text-white/75">Tell us the service you are looking for and our team will help you find a trusted professional.</p>
              <div className="relative mt-6 flex flex-wrap gap-2">
                <Button asChild className="rounded-lg bg-white px-6 font-semibold text-neutral-900 hover:bg-white/90"><Link href="/contact">Contact us</Link></Button>
                <Button asChild variant="outline" className="rounded-lg border-white/30 bg-transparent px-6 font-semibold text-white hover:bg-white/10 hover:text-white"><Link href="/faq">Read the FAQ</Link></Button>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-xl border border-border bg-card p-7 sm:p-9">
              <div aria-hidden className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-primary/10 blur-3xl" />
              <span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Store className="h-5 w-5" /></span>
              <h3 className="relative mt-4 text-2xl font-extrabold tracking-tight">Offer a service yourself?</h3>
              <p className="relative mt-2 max-w-sm text-sm text-muted-foreground">Join as a provider, list your services in any category and start receiving booking requests.</p>
              <div className="relative mt-6">
                <Button asChild className="rounded-lg px-6 font-semibold"><Link href="/provider/p_services/create">Become a provider <ArrowRight className="h-4 w-4" /></Link></Button>
              </div>
            </div>
          </div>
        </PublicContainer>
      </section>
    </div>
  );
}

"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Flame,
  HelpCircle,
  MapPin,
  Search,
  SearchX,
  Star,
  Store,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ServiceCard } from "@/components/customer/ServiceCard";
import { EmptyState } from "@/components/customer/EmptyState";
import { PublicContainer, SectionHeading } from "@/components/customer/PageHeader";
import { type CategoryInfo } from "@/data/customerData";
import { useCategoryInfo } from "@/features/categories/hooks";
import { isOptimizable } from "@/lib/image";
import { POPULAR_AREAS } from "@/data/locations";
import { getStoredServices, type Service } from "@/data/servicesData";
import { cn } from "@/lib/utils";
import { USE_BACKEND_CATALOG } from "@/lib/flags";
import { useCatalogCards, useCatalogCategories } from "@/features/catalog/hooks";
import { CATEGORY_ICONS } from "./CategoryIcon";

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
        const n = apiCats.data?.find((c) => c.slug === info.slug)?.servicesCount ?? 0;
        const matched = needle ? info.subcategories.filter((s) => s.toLowerCase().includes(needle)) : [];
        return { info, services: list, count: n, rating: 0, from: 0, providers: 0, matched };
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
  const avgRating = USE_BACKEND_CATALOG ? 0 : services.length ? services.reduce((n, s) => n + s.rating, 0) / services.length : 0;
  const topId = useMemo(() => [...CATEGORY_INFO].map((c) => ({ n: c.name, c: USE_BACKEND_CATALOG ? apiCats.data?.find((x) => x.slug === c.slug)?.servicesCount ?? 0 : services.filter((s) => s.category === c.name).length })).sort((a, b) => b.c - a.c)[0]?.n, [services, CATEGORY_INFO, apiCats.data]);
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
              <dl className="flex shrink-0 divide-x divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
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
          <div className="mt-7 flex items-center gap-1 rounded-2xl border border-border bg-card p-1.5 shadow-lg shadow-black/5 focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-primary/15">
            <div className="relative flex flex-1 items-center">
              <Search className="absolute left-3.5 h-4 w-4 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search categories or services, e.g. AC repair, sofa cleaning"
                aria-label="Search categories"
                className="h-12 w-full rounded-lg bg-transparent pl-10 pr-10 text-sm placeholder:text-muted-foreground focus:outline-none"
              />
              {q && (
                <button onClick={() => setQ("")} aria-label="Clear search" className="absolute right-2 rounded-full p-1.5 text-muted-foreground hover:bg-muted">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <Button asChild size="lg" className="hidden h-12 rounded-xl px-6 font-semibold sm:inline-flex">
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
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-[430px] animate-pulse rounded-3xl bg-muted" />)}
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
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {rows.map((r, i) => {
                const Icon = CATEGORY_ICONS[r.info.icon];
                const isTop = !needle && sort === "services" && r.info.name === topId;
                const shown = r.info.subcategories.slice(0, 4);
                const more = r.info.subcategories.length - shown.length;
                return (
                  <article
                    key={r.info.slug}
                    className="group relative flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/30 hover:shadow-2xl hover:shadow-black/10"
                  >
                    {/* image */}
                    <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                      <Image
                        src={r.info.image}
                        alt={r.info.name}
                        fill
                        unoptimized={!isOptimizable(r.info.image)}
                        priority={i < 3}
                        sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-110"
                      />
                      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/20" />

                      {isTop && (
                        <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-[11px] font-bold text-amber-950 shadow-md">
                          <Flame className="h-3 w-3" />
                          Most services
                        </span>
                      )}
                      <span className="absolute right-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-extrabold text-neutral-900 shadow-md backdrop-blur">
                        {r.count} service{r.count === 1 ? "" : "s"}
                      </span>

                      <div className="absolute inset-x-4 bottom-4 flex items-end justify-between">
                        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-xl shadow-primary/40 ring-4 ring-white/20 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                          <Icon className="h-7 w-7" />
                        </span>
                        {r.rating > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-xs font-bold text-white backdrop-blur">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {r.rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* body */}
                    <div className="flex flex-1 flex-col p-5 sm:p-6">
                      <h2 className="text-xl font-extrabold tracking-tight">
                        <Link href={`/categories/${r.info.slug}`} className="transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                          {r.info.name}
                        </Link>
                      </h2>
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{r.info.description}</p>

                      {/* quick facts */}
                      <div className="mt-4 grid grid-cols-3 divide-x divide-border rounded-xl bg-muted/50 py-3 text-center">
                        <div>
                          <p className="text-sm font-extrabold tabular-nums">{r.from ? `$${r.from}` : "–"}</p>
                          <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Starting</p>
                        </div>
                        <div>
                          <p className="text-sm font-extrabold tabular-nums">{r.providers}</p>
                          <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Providers</p>
                        </div>
                        <div>
                          <p className="text-sm font-extrabold tabular-nums">{r.rating ? r.rating.toFixed(1) : "–"}</p>
                          <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Rating</p>
                        </div>
                      </div>

                      {/* subcategories (each opens that search directly) */}
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {shown.map((s) => {
                          const hit = r.matched.includes(s);
                          return (
                            <Link
                              key={s}
                              href={`/services?category=${enc(r.info.name)}&search=${enc(s)}`}
                              className={cn(
                                "relative z-10 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                                hit ? "border-primary bg-primary/10 text-primary" : "border-border bg-background text-muted-foreground hover:border-primary/50 hover:text-primary"
                              )}
                            >
                              {s}
                            </Link>
                          );
                        })}
                        {more > 0 && <span className="px-1 py-1 text-[11px] font-medium text-muted-foreground">+{more} more</span>}
                      </div>

                      <div className="mt-auto grid grid-cols-2 gap-2.5 pt-5">
                        <Button asChild variant="outline" size="sm" className="h-10 rounded-xl font-semibold">
                          <Link href={`/categories/${r.info.slug}`}>View Details</Link>
                        </Button>
                        <Button asChild size="sm" className="h-10 gap-1.5 rounded-xl font-semibold">
                          <Link href={`/services?category=${enc(r.info.name)}`}>
                            Explore Services
                            <ArrowUpRight className="h-4 w-4" />
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}

              {/* fills the last grid slot and gives users a way out when their category is missing */}
              {!needle && (
                <Link
                  href="/contact"
                  className="group relative flex min-h-[320px] flex-col items-center justify-center rounded-3xl border-2 border-dashed border-border bg-card/60 p-8 text-center transition-all duration-300 hover:-translate-y-1.5 hover:border-primary/50 hover:bg-primary/5"
                >
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110">
                    <HelpCircle className="h-7 w-7" />
                  </span>
                  <h3 className="mt-4 text-lg font-extrabold tracking-tight">Don&apos;t see your category?</h3>
                  <p className="mt-1.5 max-w-[230px] text-sm text-muted-foreground">Tell us what service you need and we will help you find a pro.</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-primary">
                    Request a service <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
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
              action={<Button asChild variant="outline" className="rounded-full"><Link href="/services">View all <ArrowRight className="h-4 w-4" /></Link></Button>}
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
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2.5 text-sm font-semibold shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary hover:text-primary hover:shadow-md"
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
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-neutral-950 via-neutral-900 to-primary p-7 text-white shadow-xl sm:p-9">
              <div aria-hidden className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-primary/40 blur-3xl" />
              <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 backdrop-blur"><HelpCircle className="h-5 w-5" /></span>
              <h3 className="relative mt-4 text-2xl font-extrabold tracking-tight">Can&apos;t find what you need?</h3>
              <p className="relative mt-2 max-w-sm text-sm text-white/75">Tell us the service you are looking for and our team will help you find a trusted professional.</p>
              <div className="relative mt-6 flex flex-wrap gap-2">
                <Button asChild className="rounded-full bg-white px-6 font-semibold text-neutral-900 hover:bg-white/90"><Link href="/contact">Contact us</Link></Button>
                <Button asChild variant="outline" className="rounded-full border-white/30 bg-transparent px-6 font-semibold text-white hover:bg-white/10 hover:text-white"><Link href="/faq">Read the FAQ</Link></Button>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-3xl border border-border bg-card p-7 shadow-sm sm:p-9">
              <div aria-hidden className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-primary/10 blur-3xl" />
              <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Store className="h-5 w-5" /></span>
              <h3 className="relative mt-4 text-2xl font-extrabold tracking-tight">Offer a service yourself?</h3>
              <p className="relative mt-2 max-w-sm text-sm text-muted-foreground">Join as a provider, list your services in any category and start receiving booking requests.</p>
              <div className="relative mt-6">
                <Button asChild className="rounded-full px-6 font-semibold"><Link href="/provider/p_services/create">Become a provider <ArrowRight className="h-4 w-4" /></Link></Button>
              </div>
            </div>
          </div>
        </PublicContainer>
      </section>
    </div>
  );
}

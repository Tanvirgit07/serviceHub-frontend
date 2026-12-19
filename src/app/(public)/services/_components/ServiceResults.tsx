"use client";

import { stripHtml } from "@/lib/richText";
import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, BadgeCheck, ChevronRight, Flame, Search, SearchX, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ServiceCard } from "@/components/customer/ServiceCard";
import { LocationField } from "@/components/customer/LocationPicker";
import { EmptyState } from "@/components/customer/EmptyState";
import { RequestServiceDialog } from "@/components/customer/RequestServiceDialog";
import { PublicContainer } from "@/components/customer/PageHeader";
import { Service, getStoredServices } from "@/data/servicesData";
import { getProviderById } from "@/data/customerData";
import { useCategoryInfo } from "@/features/categories/hooks";
import { parseLocationParam, providerMatchesLocation } from "@/data/locations";
import { cn } from "@/lib/utils";
import { USE_BACKEND_CATALOG } from "@/lib/flags";
import { useCatalogList, useCatalogCategories } from "@/features/catalog/hooks";
import { toService } from "@/features/catalog/adapter";
import type { CatalogQuery, CatalogSort } from "@/features/catalog/api";

const PAGE_SIZE = 9;
const LIVE_MAX_PRICE = 1000;
const SORT_PARAM: Record<"popular" | "newest" | "price-asc" | "price-desc" | "rating", CatalogSort> = { popular: "popular", newest: "newest", "price-asc": "price_asc", "price-desc": "price_desc", rating: "rating" };
const POPULAR_TAGS = ["AC Repair", "Home Cleaning", "Plumbing", "Electrician", "Painting"];

type Sort = "popular" | "newest" | "price-asc" | "price-desc" | "rating";
type Duration = "any" | "quick" | "standard" | "long";

interface Filters {
  search: string;
  category: string; // "All" or a category name
  locations: string[];
  price: [number, number];
  minRating: number;
  duration: Duration;
  availableOnly: boolean;
  verifiedOnly: boolean;
  sort: Sort;
}

const SORT_LABEL: Record<Sort, string> = {
  popular: "Most popular",
  newest: "Newest first",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  rating: "Top rated",
};

const DURATION_LABEL: Record<Duration, string> = {
  any: "Any duration",
  quick: "Quick · under 1 hour",
  standard: "Standard · 1–3 hours",
  long: "Long · 3+ hours",
};

/** "60-90 mins" → 60, "3-4 hours" → 180 (lower bound in minutes). */
function minutesOf(duration: string): number {
  const m = duration.match(/(\d+)/);
  if (!m) return 60;
  const n = Number(m[1]);
  return /hour/i.test(duration) ? n * 60 : n;
}
const durationBucket = (d: string): Duration => {
  const mins = minutesOf(d);
  return mins < 60 ? "quick" : mins < 180 ? "standard" : "long";
};

/* -------------------------------------------------------------------------- */
/* Filter panel (identical on desktop sidebar and in the mobile sheet)         */
/* -------------------------------------------------------------------------- */

function FilterGroup({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <Label className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">{title}</Label>
        {aside}
      </div>
      {children}
    </div>
  );
}

function ToggleRow({ title, hint, checked, onChange, icon }: { title: string; hint: string; checked: boolean; onChange: (v: boolean) => void; icon?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-3 py-2.5">
      <div className="flex min-w-0 items-center gap-2.5">
        {icon}
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold">{title}</p>
          <p className="truncate text-[11px] text-muted-foreground">{hint}</p>
        </div>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={title} />
    </div>
  );
}

function FilterPanel({ f, set, maxPrice, counts }: { f: Filters; set: (p: Partial<Filters>) => void; maxPrice: number; counts: Record<string, number> }) {
  const CATEGORY_INFO = useCategoryInfo();
  return (
    <div className="space-y-5">
      <FilterGroup title="Location">
        <LocationField variant="filter" value={f.locations} onChange={(v) => set({ locations: v })} placeholder="Anywhere in Dhaka" />
      </FilterGroup>

      <FilterGroup title="Category">
        <Select value={f.category} onValueChange={(v) => set({ category: v })}>
          <SelectTrigger className="h-10 rounded-lg" aria-label="Category">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All categories ({counts.All ?? 0})</SelectItem>
            {CATEGORY_INFO.map((c) => (
              <SelectItem key={c.slug} value={c.name}>
                {c.name} ({counts[c.name] ?? 0})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterGroup>

      {(() => {
        const selectedCat = CATEGORY_INFO.find((c) => c.name === f.category);
        if (!selectedCat || selectedCat.subcategories.length === 0) return null;
        return (
          <FilterGroup title="Service Type">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => set({ search: "" })}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                  !f.search ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                )}
              >
                All
              </button>
              {selectedCat.subcategories.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => set({ search: f.search === sub ? "" : sub })}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                    f.search === sub ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  )}
                >
                  {sub}
                </button>
              ))}
            </div>
          </FilterGroup>
        );
      })()}

      <FilterGroup
        title="Price range"
        aside={<span className="text-xs font-bold tabular-nums text-foreground">${f.price[0]} – ${f.price[1]}{f.price[1] >= maxPrice ? "+" : ""}</span>}
      >
        <div className="px-1 pb-1 pt-2">
          <Slider min={0} max={maxPrice} step={5} value={f.price} onValueChange={(v) => set({ price: [v[0], v[1]] })} aria-label="Price range" />
          <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
            <span>$0</span>
            <span>${maxPrice}+</span>
          </div>
        </div>
      </FilterGroup>

      <FilterGroup title="Minimum rating">
        <div className="grid grid-cols-3 gap-1.5">
          {[{ v: 0, l: "Any" }, { v: 4, l: "4.0+" }, { v: 4.5, l: "4.5+" }].map((r) => (
            <button
              key={r.v}
              type="button"
              onClick={() => set({ minRating: r.v })}
              className={cn(
                "rounded-lg border py-2 text-xs font-semibold transition-colors",
                f.minRating === r.v ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
              )}
            >
              {r.v ? `★ ${r.l}` : r.l}
            </button>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Job duration">
        <Select value={f.duration} onValueChange={(v) => set({ duration: v as Duration })}>
          <SelectTrigger className="h-10 rounded-lg" aria-label="Duration">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(DURATION_LABEL) as Duration[]).map((d) => (
              <SelectItem key={d} value={d}>
                {DURATION_LABEL[d]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FilterGroup>

      <div className="space-y-2">
        <ToggleRow title="Available now" hint="Hide unavailable services" checked={f.availableOnly} onChange={(v) => set({ availableOnly: v })} />
        <ToggleRow
          title="Verified providers"
          hint="Background-checked only"
          checked={f.verifiedOnly}
          onChange={(v) => set({ verifiedOnly: v })}
          icon={<BadgeCheck className="h-4 w-4 shrink-0 text-emerald-600" />}
        />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                        */
/* -------------------------------------------------------------------------- */

export default function ServiceResults({ mode }: { mode: "explore" | "search" }) {
  const CATEGORY_INFO = useCategoryInfo();
  const sp = useSearchParams();
  const [services, setServices] = useState<Service[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (USE_BACKEND_CATALOG) return;
    setServices(getStoredServices());
    setLoaded(true);
  }, []);

  const maxPrice = useMemo(() => (USE_BACKEND_CATALOG ? LIVE_MAX_PRICE : Math.max(100, Math.ceil(Math.max(0, ...services.map((s) => s.price)) / 10) * 10)), [services]);

  const fromUrl = (): Filters => ({
    search: sp.get("search") || sp.get("q") || "",
    category: sp.get("category") || "All",
    locations: parseLocationParam(sp.get("location")),
    price: [Number(sp.get("min")) || 0, Number(sp.get("max")) || 1000],
    minRating: Number(sp.get("rating")) || 0,
    duration: (sp.get("duration") as Duration) || "any",
    availableOnly: sp.get("available") === "1",
    verifiedOnly: sp.get("verified") === "1",
    sort: (sp.get("sort") as Sort) || "popular",
  });
  const [f, setF] = useState<Filters>(fromUrl);
  const [reqOpen, setReqOpen] = useState(false);

  // clamp price to the real maximum once services are known
  const price: [number, number] = [Math.min(f.price[0], maxPrice), Math.min(f.price[1], maxPrice)];

  /** keep the URL shareable without triggering a re-sync loop */
  const lastUrl = useRef("");
  const toQuery = (x: Filters) => {
    const p = new URLSearchParams();
    if (x.search.trim()) p.set(mode === "search" ? "q" : "search", x.search.trim());
    if (x.category !== "All") p.set("category", x.category);
    if (x.locations.length) p.set("location", x.locations.join(","));
    if (price[0] > 0) p.set("min", String(price[0]));
    if (price[1] < maxPrice) p.set("max", String(price[1]));
    if (x.minRating) p.set("rating", String(x.minRating));
    if (x.duration !== "any") p.set("duration", x.duration);
    if (x.availableOnly) p.set("available", "1");
    if (x.verifiedOnly) p.set("verified", "1");
    if (x.sort !== "popular") p.set("sort", x.sort);
    return p.toString();
  };

  useEffect(() => {
    const q = toQuery({ ...f, price });
    if (q === lastUrl.current) return;
    lastUrl.current = q;
    window.history.replaceState(null, "", `${window.location.pathname}${q ? `?${q}` : ""}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f, maxPrice]);

  // links from elsewhere (hero, navbar, categories) change the URL → refresh the filters
  useEffect(() => {
    const incoming = sp.toString();
    if (incoming !== lastUrl.current) {
      lastUrl.current = incoming;
      setF(fromUrl());
      setVisible(PAGE_SIZE);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp]);

  const set = (p: Partial<Filters>) => {
    setF((prev) => ({ ...prev, ...p }));
    setVisible(PAGE_SIZE);
  };
  const reset = () => {
    setF({ search: "", category: "All", locations: [], price: [0, 1000], minRating: 0, duration: "any", availableOnly: false, verifiedOnly: false, sort: "popular" });
    setVisible(PAGE_SIZE);
  };

  const q = f.search.toLowerCase().trim();

  /* ---- live mode: filters → GET /services (server-side filter, sort and pagination) ---- */
  const [debouncedSearch, setDebouncedSearch] = useState(f.search.trim());
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(f.search.trim()), 350);
    return () => clearTimeout(t);
  }, [f.search]);
  const apiCategories = useCatalogCategories();
  const catSlug = useMemo(() => {
    if (f.category === "All") return undefined;
    const hit = apiCategories.data?.find((c) => c.name.toLowerCase() === f.category.toLowerCase() || c.slug === f.category.toLowerCase());
    return hit?.slug ?? f.category.toLowerCase();
  }, [f.category, apiCategories.data]);
  const apiQuery: CatalogQuery = {
    limit: PAGE_SIZE, search: debouncedSearch || undefined, category: catSlug, area: f.locations,
    minPrice: price[0] > 0 ? price[0] : undefined, maxPrice: price[1] < maxPrice ? price[1] : undefined,
    rating: f.minRating || undefined, duration: f.duration === "any" ? undefined : f.duration,
    available: f.availableOnly || undefined, verified: f.verifiedOnly || undefined, sort: SORT_PARAM[f.sort],
  };
  const live = useCatalogList(apiQuery);
  const livePages = live.data?.pages ?? [];
  const liveItems = useMemo(() => livePages.flatMap((p) => p.items.map(toService)), [live.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const liveTotal = livePages[0]?.meta.total ?? 0;
  const liveCounts = useMemo(() => {
    const c: Record<string, number> = { All: 0 };
    const raw = livePages[0]?.meta.categoryCounts ?? {};
    Object.entries(raw).forEach(([id, n]) => {
      const cat = apiCategories.data?.find((x) => x.id === id);
      if (cat) c[cat.name] = n;
      c.All += n;
    });
    return c;
  }, [live.data, apiCategories.data]); // eslint-disable-line react-hooks/exhaustive-deps

  /** category counts reflect every OTHER active filter, so the numbers stay honest */
  const base = (s: Service, ignoreCategory = false) => {
    if (!ignoreCategory && f.category !== "All" && s.category.toLowerCase() !== f.category.toLowerCase()) return false;
    if (q && !`${s.title} ${stripHtml(s.description)} ${s.category} ${s.provider.name}`.toLowerCase().includes(q)) return false;
    if (s.price < price[0] || (price[1] < maxPrice && s.price > price[1])) return false;
    if (s.rating < f.minRating) return false;
    if (f.duration !== "any" && durationBucket(s.duration) !== f.duration) return false;
    if (f.availableOnly && !s.availability) return false;
    if (f.verifiedOnly && !(getProviderById(s.provider.id)?.verified ?? true)) return false;
    if (!providerMatchesLocation(s.provider.id, f.locations)) return false;
    return true;
  };

  const results = useMemo(() => {
    if (USE_BACKEND_CATALOG) return liveItems;
    const out = services.filter((s) => base(s));
    const sorters: Record<Sort, (a: Service, b: Service) => number> = {
      popular: (a, b) => b.reviewsCount - a.reviewsCount,
      newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
      "price-asc": (a, b) => a.price - b.price,
      "price-desc": (a, b) => b.price - a.price,
      rating: (a, b) => b.rating - a.rating,
    };
    return out.sort(sorters[f.sort]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [services, f, maxPrice, liveItems]);

  const counts = useMemo(() => {
    if (USE_BACKEND_CATALOG) return liveCounts;
    const c: Record<string, number> = { All: 0 };
    services.filter((s) => base(s, true)).forEach((s) => {
      c[s.category] = (c[s.category] ?? 0) + 1;
      c.All += 1;
    });
    return c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [services, f, maxPrice, liveCounts]);
  const total = USE_BACKEND_CATALOG ? liveTotal : results.length;
  const isLoading = USE_BACKEND_CATALOG ? live.isPending : !loaded;

  /* active-filter chips */
  const chips: { label: string; clear: () => void }[] = [];
  if (f.search) chips.push({ label: `“${f.search}”`, clear: () => set({ search: "" }) });
  if (f.category !== "All") chips.push({ label: f.category, clear: () => set({ category: "All" }) });
  f.locations.forEach((l) => chips.push({ label: l, clear: () => set({ locations: f.locations.filter((x) => x !== l) }) }));
  if (price[0] > 0 || price[1] < maxPrice) chips.push({ label: `$${price[0]} – $${price[1]}${price[1] >= maxPrice ? "+" : ""}`, clear: () => set({ price: [0, 1000] }) });
  if (f.minRating) chips.push({ label: `★ ${f.minRating}+`, clear: () => set({ minRating: 0 }) });
  if (f.duration !== "any") chips.push({ label: DURATION_LABEL[f.duration], clear: () => set({ duration: "any" }) });
  if (f.availableOnly) chips.push({ label: "Available now", clear: () => set({ availableOnly: false }) });
  if (f.verifiedOnly) chips.push({ label: "Verified only", clear: () => set({ verifiedOnly: false }) });

  const isSearch = mode === "search";
  const title = f.search ? (isSearch ? `Results for “${f.search}”` : "Search results") : f.category !== "All" ? `${f.category} services` : isSearch ? "Search services" : "Explore services";

  return (
    <div className="min-h-screen bg-muted/20">
      {/* ------------------------------ header + global search ------------------------------ */}
      <section className="relative border-b border-border/60 bg-background">
        <PublicContainer className="relative py-8 sm:py-10">
          <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Link href="/" className="hover:text-foreground">Home</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="font-medium text-foreground">Services</span>
          </nav>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Compare verified professionals near you. Filter by area, price and rating, then book in minutes.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setReqOpen(true)}
                className="h-9 rounded-lg border-border/80 bg-card px-4 text-xs font-semibold shadow-none hover:border-primary/50 hover:text-primary"
              >
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                Request custom service
              </Button>
            </div>
          </div>

          {/* Main search bar: keyword and location (flat, no shadow) */}
          <form
            onSubmit={(e) => { e.preventDefault(); set({}); }}
            className="mt-6 flex flex-col gap-1.5 rounded-xl border border-border/80 bg-muted/35 p-1.5 transition-colors focus-within:border-primary/50 focus-within:bg-background focus-within:ring-2 focus-within:ring-primary/15 sm:flex-row sm:items-center"
          >
            <div className="relative flex flex-1 items-center">
              <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted-foreground" />
              <input
                value={f.search}
                onChange={(e) => set({ search: e.target.value })}
                placeholder="Search a service, e.g. AC repair, home cleaning"
                aria-label="Search services"
                className="h-11 w-full rounded-xl bg-transparent pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              {f.search && (
                <button
                  type="button"
                  onClick={() => set({ search: "" })}
                  aria-label="Clear search"
                  className="absolute right-2 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <div className="hidden h-7 w-px bg-border/80 sm:block" />
            <div className="sm:w-60">
              <LocationField value={f.locations} onChange={(v) => set({ locations: v })} placeholder="Choose location" />
            </div>
            <Button type="submit" size="lg" className="h-11 rounded-xl px-7 font-semibold shadow-none">
              <Search className="h-4 w-4" />
              Search
            </Button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-muted-foreground">
              <Flame className="h-3.5 w-3.5 text-primary" />
              Popular:
            </span>
            {POPULAR_TAGS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => set({ search: f.search === t ? "" : t })}
                className={cn(
                  "rounded-full border px-3 py-1 font-medium transition-colors",
                  f.search === t ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-foreground/80 hover:border-primary hover:text-primary"
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </PublicContainer>
      </section>

      {/* ------------------------------ filters + results ------------------------------ */}
      <PublicContainer className="py-8">
        <div className="grid items-start gap-6 md:grid-cols-[250px_minmax(0,1fr)] lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-8">
          {/* Sticky sidebar: stays put while only the service cards scroll */}
          <aside className="sticky top-28 hidden self-start md:block">
            <div className="max-h-[calc(100vh-8rem)] overflow-y-auto overscroll-contain rounded-xl border border-border/80 bg-card p-5 [scrollbar-width:thin]">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-bold">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                  </span>
                  Filters
                  {chips.length > 0 && <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold leading-none text-primary-foreground">{chips.length}</span>}
                </h2>
                <button onClick={reset} disabled={chips.length === 0} className="text-xs font-semibold text-primary hover:underline disabled:pointer-events-none disabled:text-muted-foreground/60">
                  Reset all
                </button>
              </div>
              <FilterPanel f={{ ...f, price }} set={set} maxPrice={maxPrice} counts={counts} />
            </div>
          </aside>

          <div className="min-w-0">
            {/* toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                <span className="text-base font-extrabold text-foreground">{total}</span> service{total === 1 ? "" : "s"} found
                {f.locations.length > 0 && <> in <span className="font-semibold text-foreground">{f.locations.slice(0, 2).join(", ")}{f.locations.length > 2 ? ` +${f.locations.length - 2}` : ""}</span></>}
              </p>
              <div className="flex items-center gap-2">
                <Button variant="outline" className="h-9 gap-1.5 md:hidden" onClick={() => setMobileOpen(true)}>
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Filters{chips.length > 0 && ` (${chips.length})`}
                </Button>
                <Select value={f.sort} onValueChange={(v) => set({ sort: v as Sort })}>
                  <SelectTrigger className="h-9 w-[178px] rounded-lg bg-card text-xs font-semibold" aria-label="Sort by">
                    <span className="mr-1 text-muted-foreground">Sort:</span>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent align="end">
                    {(Object.keys(SORT_LABEL) as Sort[]).map((s) => (
                      <SelectItem key={s} value={s}>
                        {SORT_LABEL[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {chips.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {chips.map((c) => (
                  <button key={c.label} onClick={c.clear} className="group inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/5 px-3 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground">
                    {c.label}
                    <X className="h-3 w-3 opacity-70 group-hover:opacity-100" />
                  </button>
                ))}
                <button onClick={reset} className="text-xs font-medium text-muted-foreground underline-offset-2 hover:underline">
                  Clear all
                </button>
              </div>
            )}

            {/* results */}
            <div className="mt-6">
              {USE_BACKEND_CATALOG && live.isError && !live.data ? (
                <EmptyState
                  icon={SearchX}
                  title="We couldn't load services"
                  description={live.error instanceof Error ? live.error.message : "Something went wrong. Please try again."}
                  action={<Button onClick={() => live.refetch()} disabled={live.isFetching}>{live.isFetching ? "Retrying..." : "Try again"}</Button>}
                />
              ) : isLoading ? (
                <div className="grid gap-5 grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-[420px] animate-pulse rounded-xl bg-muted" />
                  ))}
                </div>
              ) : results.length === 0 ? (
                <div className="space-y-8">
                  <EmptyState
                    icon={SearchX}
                    title="No services match these filters"
                    description="Try a different area, clear a few filters, or post a custom request so verified providers can send you offers."
                    action={
                      <div className="flex flex-wrap justify-center gap-2">
                        <Button variant="outline" onClick={reset}>Clear all filters</Button>
                        <Button onClick={() => setReqOpen(true)}>Request this service</Button>
                      </div>
                    }
                  />
                  <div>
                    <p className="text-sm font-semibold">Popular searches</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {POPULAR_TAGS.map((t) => (
                        <button key={t} onClick={() => { reset(); set({ search: t }); }} className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-muted">
                          {t}
                        </button>
                      ))}
                    </div>
                    <p className="mt-6 text-sm font-semibold">Browse categories</p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                      {CATEGORY_INFO.map((c) => (
                        <button key={c.slug} onClick={() => { reset(); set({ category: c.name }); }} className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-left text-sm font-medium hover:bg-muted">
                          {c.name}
                          <ArrowRight className="h-4 w-4 text-muted-foreground" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid gap-5 grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
                    {(USE_BACKEND_CATALOG ? results : results.slice(0, visible)).map((s) => (
                      <ServiceCard key={s.id} service={s} location={f.locations.find((l) => providerMatchesLocation(s.provider.id, [l]) && l !== "Dhaka")} />
                    ))}
                  </div>
                  {(USE_BACKEND_CATALOG ? live.hasNextPage : visible < results.length) && (
                    <div className="mt-10 flex flex-col items-center gap-2">
                      <Button
                        variant="outline" size="lg" className="rounded-lg px-8"
                        disabled={USE_BACKEND_CATALOG && live.isFetchingNextPage}
                        onClick={() => (USE_BACKEND_CATALOG ? live.fetchNextPage() : setVisible((v) => v + PAGE_SIZE))}
                      >
                        {USE_BACKEND_CATALOG && live.isFetchingNextPage ? "Loading..." : "Load more services"}
                      </Button>
                      <p className="text-xs text-muted-foreground">
                        Showing {USE_BACKEND_CATALOG ? results.length : Math.min(visible, results.length)} of {total}
                      </p>
                    </div>
                  )}
                  {USE_BACKEND_CATALOG && live.isError && live.data && <p className="mt-4 text-center text-xs text-destructive">Could not load more. <button className="font-semibold underline" onClick={() => live.fetchNextPage()}>Retry</button></p>}
                </>
              )}
            </div>
          </div>
        </div>
      </PublicContainer>

      {/* mobile filters */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[320px] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
          <div className="mt-6">
            <FilterPanel f={{ ...f, price }} set={set} maxPrice={maxPrice} counts={counts} />
          </div>
          <div className="sticky bottom-0 -mx-6 mt-8 flex gap-2 border-t border-border bg-background px-6 py-4">
            <Button variant="outline" className="flex-1" onClick={reset}>
              Reset
            </Button>
            <Button className="flex-1" onClick={() => setMobileOpen(false)}>
              Show {total}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <RequestServiceDialog
        open={reqOpen}
        onOpenChange={setReqOpen}
        defaultTitle={f.search}
        defaultCategory={f.category !== "All" ? f.category : ""}
      />
    </div>
  );
}

"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import {
  ArrowRight, CheckCircle2, Clock, Eye, FolderPlus, ImageIcon, Inbox, LayoutGrid, Layers, PauseCircle, Plus, Search, Star, Trash2, Upload, X,
  ThumbsUp, XCircle, Loader2, RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ServiceTypeIcon } from "@/components/shared/ServiceTypeIcon";
import { categoriesApi } from "@/features/categories/api";

const CATEGORY_SUGGESTIONS: { name: string; subs: string[] }[] = [
  { name: "Appliances", subs: ["AC Repair & Servicing", "Refrigerator Repair", "Washing Machine Repair"] },
  { name: "Home Cleaning", subs: ["Full Home Deep Cleaning", "Sofa & Carpet Wash", "Kitchen Degreasing"] },
  { name: "Plumbing", subs: ["Pipe Leak Repair", "Tap & Basin Installation", "Water Tank Cleaning"] },
  { name: "Electrical", subs: ["Wiring & Short Circuit", "Fan & Light Installation", "IPS / Inverter Setup"] },
  { name: "Pest Control", subs: ["Cockroach Control", "Termite Treatment", "Mosquito Fogging"] },
];
const SUB_SUGGESTIONS = ["AC Repair", "Deep Cleaning", "Pipe Leak", "Wiring Fix", "Sofa Wash", "Fridge Repair", "Water Purifier"];
import { DashboardPage } from "@/components/customer/PageHeader";
import { useStored } from "@/data/provider/useStored";
import { CATEGORY_ACTIVE_KEY, CATEGORY_REQUEST_KEY, CURRENT_PROVIDER_ID, CategoryRequest, INITIAL_CATEGORY_REQUESTS } from "@/data/provider/businessData";
import { CATEGORY_INFO, formatDate, type CategoryInfo } from "@/data/customerData";
import { toCategoryInfo } from "@/features/categories/adapter";
import { useCreateCategoryRequest, useMyCategoryRequests, useProviderCategories, useToggleCategory } from "@/features/categories/hooks";
import { USE_BACKEND_CATEGORIES } from "@/lib/flags";
import { isOptimizable } from "@/lib/image";
import { getStoredServices, Service } from "@/data/servicesData";
import { cn } from "@/lib/utils";

type Filter = "all" | "on" | "off";

const escapeHtml = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** Requests are stored as HTML; the provider list shows plain text. */
const stripReason = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim() || "—";

const REQ_STYLE = {
  Pending: { icon: Clock, chip: "bg-amber-500/10 text-amber-600", dot: "bg-amber-500" },
  Approved: { icon: ThumbsUp, chip: "bg-emerald-500/10 text-emerald-600", dot: "bg-emerald-500" },
  Rejected: { icon: XCircle, chip: "bg-rose-500/10 text-rose-600", dot: "bg-rose-500" },
} as const;

export default function ServiceCategories() {
  const [services, setServices] = useState<Service[]>([]);
  const [dummyDisabled, setDisabled] = useStored<string[]>(CATEGORY_ACTIVE_KEY, []);
  const [dummyRequests, setRequests] = useStored<CategoryRequest[]>(CATEGORY_REQUEST_KEY, INITIAL_CATEGORY_REQUESTS);

  // Live mode (NEXT_PUBLIC_USE_BACKEND_CATEGORIES=true): categories, on/off switches and requests come from the API.
  const live = USE_BACKEND_CATEGORIES;
  const apiCats = useProviderCategories();
  const apiReqs = useMyCategoryRequests();
  const toggleCat = useToggleCategory();
  const createReq = useCreateCategoryRequest();
  const CATEGORY_LIST: (CategoryInfo & { id: string; subItems: { name: string; description?: string; icon?: string | null; image?: string | null }[] })[] = useMemo(
    () => (live
      ? (apiCats.data ?? []).map((c) => ({ ...toCategoryInfo(c), id: c.id, subItems: c.subCategories }))
      : CATEGORY_INFO.map((c) => ({ ...c, id: c.slug, subItems: c.subcategories.map((name) => ({ name, icon: null })) }))),
    [live, apiCats.data],
  );
  const disabled = useMemo(() => (live ? (apiCats.data ?? []).filter((c) => !c.enabled).map((c) => c.slug) : dummyDisabled), [live, apiCats.data, dummyDisabled]);
  const requests: (CategoryRequest & {
    note?: string | null;
    image?: string | null;
    icon?: string | null;
    targetCategoryName?: string | null;
    suggestedItems?: { name: string; icon?: string | null }[];
  })[] = useMemo(
    () => (live
      ? (apiReqs.data ?? []).map((r) => ({
          id: r.id, name: r.name, reason: stripReason(r.reason),
          status: ({ PENDING: "Pending", APPROVED: "Approved", REJECTED: "Rejected" } as const)[r.status],
          date: r.createdAt, note: r.reviewNote,
          image: r.image ?? null,
          icon: r.icon ?? null,
          targetCategoryName: r.targetCategory?.name ?? null,
          suggestedItems: r.suggestedItems?.length
            ? r.suggestedItems
            : (r.suggestedSubCategories ?? []).map((name) => ({ name, icon: null })),
        }))
      : dummyRequests),
    [live, apiReqs.data, dummyRequests],
  );
  const EMPTY_SLOTS = () => [
    { name: "", description: "", image: "" },
    { name: "", description: "", image: "" },
    { name: "", description: "", image: "" },
  ];
  const [detailCat, setDetailCat] = useState<(typeof CATEGORY_LIST)[number] | null>(null);
  const [open, setOpen] = useState(false);
  const [reqMode, setReqMode] = useState<"category" | "subcategory">("category");
  const [targetCategoryId, setTargetCategoryId] = useState("");
  const [name, setName] = useState("");
  const [catImage, setCatImage] = useState("");
  const [uploadingTarget, setUploadingTarget] = useState<"category" | "sub" | number | null>(null);
  const [subImage, setSubImage] = useState("");
  const [subSlots, setSubSlots] = useState<{ name: string; description: string; image: string }[]>(EMPTY_SLOTS);
  const [reason, setReason] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const openCategoryReq = () => {
    setReqMode("category"); setTargetCategoryId(""); setName(""); setCatImage(""); setSubSlots(EMPTY_SLOTS()); setReason(""); setOpen(true);
  };
  const openSubReq = (catId?: string) => {
    setReqMode("subcategory"); setTargetCategoryId(catId ?? CATEGORY_LIST[0]?.id ?? ""); setName(""); setSubImage(""); setReason(""); setOpen(true);
  };

  const uploadPhoto = async (file: File | undefined, target: "category" | "sub" | number) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return toast.error("Please choose a JPG, PNG or WebP image");
    if (file.size > 5 * 1024 * 1024) return toast.error("Image must be under 5 MB");
    setUploadingTarget(target);
    try {
      const { url } = await categoriesApi.uploadImage(file);
      if (target === "category") setCatImage(url);
      else if (target === "sub") setSubImage(url);
      else setSubSlots((prev) => prev.map((x, i) => (i === target ? { ...x, image: url } : x)));
      toast.success("Image uploaded");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Image upload failed");
    } finally {
      setUploadingTarget(null);
    }
  };

  const applyCategorySuggestion = (s: { name: string; subs: string[] }) => {
    setName(s.name);
    setSubSlots(s.subs.map((subName) => ({ name: subName, description: "", image: "" })));
  };

  const addSubSuggestion = (subName: string) => {
    setSubSlots((prev) => {
      if (prev.some((x) => x.name.trim().toLowerCase() === subName.toLowerCase())) return prev;
      const emptyIdx = prev.findIndex((x) => !x.name.trim());
      if (emptyIdx >= 0) return prev.map((x, i) => (i === emptyIdx ? { ...x, name: subName } : x));
      if (prev.length >= 10) return prev;
      return [...prev, { name: subName, description: "", image: "" }];
    });
  };

  useEffect(() => setServices(getStoredServices().filter((s) => s.provider.id === CURRENT_PROVIDER_ID)), []);

  const stats = (cat: string) => {
    const list = services.filter((s) => s.category === cat);
    const avg = list.length ? list.reduce((a, s) => a + s.rating, 0) / list.length : 0;
    return { count: list.length, avg };
  };

  const enabledCount = CATEGORY_LIST.filter((c) => !disabled.includes(c.slug)).length;
  const totalServices = CATEGORY_LIST.reduce((n, c) => n + stats(c.name).count, 0);
  const rated = services.filter((s) => s.rating);
  const avgRating = rated.length ? rated.reduce((a, s) => a + s.rating, 0) / rated.length : 0;

  const counts: Record<Filter, number> = { all: CATEGORY_LIST.length, on: enabledCount, off: CATEGORY_LIST.length - enabledCount };

  const visible = useMemo(() => {
    const q = query.toLowerCase().trim();
    return CATEGORY_LIST.filter((c) => {
      const on = !disabled.includes(c.slug);
      if (filter === "on" && !on) return false;
      if (filter === "off" && on) return false;
      return !q || c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q) || c.subcategories.some((s) => s.toLowerCase().includes(q));
    });
  }, [query, filter, disabled, CATEGORY_LIST]);

  const send = () => {
    if (name.trim().length < 2) return toast.error(reqMode === "subcategory" ? "Enter a service type name" : "Enter a category name");
    if (reqMode === "subcategory" && !targetCategoryId) return toast.error("Choose a parent category");
    const imgTrimmed = (reqMode === "subcategory" ? subImage : catImage).trim();
    if (imgTrimmed && !/^https:\/\/\S+$/i.test(imgTrimmed)) {
      return toast.error("Image link must start with https://");
    }
    const suggestedItems = reqMode === "category"
      ? subSlots
          .map((s) => ({ name: s.name.trim(), description: s.description.trim(), image: s.image.trim() || null }))
          .filter((s) => s.name.length >= 2)
      : undefined;
    if (live) {
      createReq.mutate(
        {
          name: name.trim(),
          reason: reason.trim() ? `<p>${escapeHtml(reason.trim())}</p>` : "",
          ...(reqMode === "subcategory"
            ? { targetCategoryId, image: imgTrimmed || null }
            : { image: imgTrimmed || null, suggestedItems }),
        },
        { onSuccess: () => { setOpen(false); setName(""); setCatImage(""); setSubImage(""); setSubSlots(EMPTY_SLOTS()); setReason(""); } },
      );
      return;
    }
    setRequests((p) => [{ id: `cr-${Date.now()}`, name: name.trim(), reason: reason.trim() || "—", status: "Pending", date: "2026-11-26" }, ...p]);
    setOpen(false); setName(""); setCatImage(""); setSubImage(""); setSubSlots(EMPTY_SLOTS()); setReason("");
    toast.success("Request sent to ServiceHub admin");
  };

  const STATS = [
    { icon: LayoutGrid, label: "Categories", value: String(CATEGORY_LIST.length) },
    { icon: CheckCircle2, label: "Enabled", value: String(enabledCount) },
    { icon: Layers, label: "Your services", value: String(totalServices) },
    { icon: Star, label: "Average rating", value: avgRating ? avgRating.toFixed(1) : "—" },
  ];

  if (live && (apiCats.isLoading || apiReqs.isLoading)) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-8 w-52 animate-pulse rounded bg-muted" />
            <div className="h-4 w-80 animate-pulse rounded bg-muted" />
          </div>
          <div className="h-9 w-36 animate-pulse rounded-md bg-muted" />
        </div>
        <div className="h-10 w-full animate-pulse rounded-md bg-muted" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-md border border-border/80 bg-card">
              <div className="h-36 w-full animate-pulse bg-muted" />
              <div className="space-y-2 p-4">
                <div className="h-5 w-36 animate-pulse rounded bg-muted" />
                <div className="h-4 w-full animate-pulse rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (live && apiCats.isError) {
    return (
      <DashboardPage>
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <h3 className="text-lg font-bold text-foreground">We could not load your categories</h3>
          <p className="mt-1 text-sm text-muted-foreground">{apiCats.error instanceof Error ? apiCats.error.message : "Please check your connection and try again."}</p>
          <Button variant="outline" className="mt-5 h-10 gap-2 rounded-xl" onClick={() => apiCats.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button>
        </div>
      </DashboardPage>
    );
  }

  return (
    <DashboardPage>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Service Categories</h1>
          <p className="mt-1 text-sm text-muted-foreground">Choose the categories you work in, and request new ones.{live && " Turning a category off only stops you adding new services to it — your existing services stay as they are."}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {live && CATEGORY_LIST.length > 0 && (
            <Button variant="outline" className="h-10 gap-2 rounded-lg px-4 text-xs font-semibold" onClick={() => openSubReq()}>
              <Plus className="h-4 w-4" />Request service type
            </Button>
          )}
          <Button className="h-10 gap-2 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900" onClick={openCategoryReq}>
            <FolderPlus className="h-4 w-4" />Request category
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.label} className="flex items-center gap-3.5 rounded-lg border border-border/80 bg-card p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground"><s.icon className="h-5 w-5" /></span>
            <div>
              <p className="text-2xl font-bold leading-none text-foreground tabular-nums">{s.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-lg border border-border/80 bg-card p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative lg:w-96">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search categories or sub-services..." aria-label="Search categories" className="h-10 rounded-lg bg-muted/30 pl-10 pr-10 text-sm focus-visible:bg-background" />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {([["all", "All"], ["on", "Enabled"], ["off", "Disabled"]] as const).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setFilter(id)}
              className={cn("inline-flex shrink-0 items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                filter === id ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900" : "border-border/80 bg-background text-muted-foreground hover:border-slate-400 dark:hover:border-slate-600 hover:text-foreground")}>
              {label}
              <span className={cn("rounded-md px-1.5 py-0.5 text-[11px] leading-none", filter === id ? "bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-900" : "bg-muted")}>{counts[id]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Category grid */}
      {visible.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-card p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-muted text-muted-foreground"><Search className="h-6 w-6" /></div>
          <h3 className="mt-4 text-lg font-bold text-foreground">No categories found</h3>
          <p className="mt-1 text-sm text-muted-foreground">Try a different search or filter.</p>
          <Button variant="outline" className="mt-5 h-10 rounded-lg" onClick={() => { setQuery(""); setFilter("all"); }}>Reset filters</Button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((c) => {
            const { count, avg } = stats(c.name);
            const on = !disabled.includes(c.slug);
            return (
              <article key={c.slug} className={cn("group flex flex-col overflow-hidden rounded-lg border bg-card transition-colors", on ? "border-border/80 hover:border-border" : "border-dashed border-border")}>
                <div className="relative h-44 overflow-hidden bg-muted">
                  <Image src={c.image} alt={c.name} fill unoptimized={!isOptimizable(c.image)} sizes="(max-width:768px) 100vw, 33vw" className={cn("object-cover transition-transform duration-500 group-hover:scale-105", !on && "grayscale")} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <span className={cn("absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold backdrop-blur", on ? "bg-emerald-600 text-white" : "bg-background/90 text-muted-foreground")}>
                    {on ? <CheckCircle2 className="h-3.5 w-3.5" /> : <PauseCircle className="h-3.5 w-3.5" />}{on ? "Enabled" : "Disabled"}
                  </span>
                  <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
                    <h3 className="text-lg font-bold tracking-tight text-white">{c.name}</h3>
                    <Switch checked={on} onCheckedChange={(v) => { if (live) return toggleCat.mutate({ id: c.id, enabled: v }); setDisabled((p) => (v ? p.filter((x) => x !== c.slug) : [...p, c.slug])); toast.success(`${c.name} ${v ? "enabled" : "disabled"}`); }} aria-label={`Toggle ${c.name}`} />
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{c.description}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {c.subItems.map((s) => (
                      <span key={s.name} className="inline-flex items-center gap-1.5 rounded-md border border-border/70 bg-muted/40 px-2.5 py-1 text-xs font-medium text-foreground/85">
                        <ServiceTypeIcon name={s.icon} className="h-3.5 w-3.5 text-muted-foreground" />
                        {s.name}
                      </span>
                    ))}
                    {live && (
                      <button
                        type="button"
                        onClick={() => openSubReq(c.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-dashed border-border px-2.5 py-1 text-xs font-semibold text-foreground/80 transition-colors hover:border-slate-400 hover:bg-muted/40"
                      >
                        <Plus className="h-3 w-3" />Request type
                      </button>
                    )}
                  </div>

                  <div className="mt-auto grid grid-cols-2 gap-3 pt-5">
                    <div className="rounded-lg bg-muted/40 p-3">
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Layers className="h-3.5 w-3.5" />Services</p>
                      <p className="mt-0.5 text-lg font-bold text-foreground tabular-nums">{count}</p>
                    </div>
                    <div className="rounded-lg bg-muted/40 p-3">
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Star className="h-3.5 w-3.5" />Rating</p>
                      <p className="mt-0.5 flex items-center gap-1 text-lg font-bold text-foreground tabular-nums">
                        {avg ? <><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{avg.toFixed(1)}</> : <span className="text-sm font-medium text-muted-foreground">No ratings</span>}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-border/60 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-9 gap-1.5 rounded-lg text-xs font-semibold"
                      onClick={() => setDetailCat(c)}
                    >
                      <Eye className="h-3.5 w-3.5" />View Details
                    </Button>
                    <Button asChild className="h-9 gap-1.5 rounded-lg bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900">
                      <Link href={live ? `/provider/p_services?categoryId=${encodeURIComponent(c.id)}` : "/provider/p_services"}>
                        My Services <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Requests */}
      <section className="overflow-hidden rounded-lg border border-border/80 bg-card">
        <div className="flex flex-col gap-3 border-b border-border/60 bg-muted/25 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground"><Inbox className="h-5 w-5" /></span>
            <div>
              <h2 className="text-base font-bold tracking-tight text-foreground">Category requests</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">New categories are reviewed by the ServiceHub team.</p>
            </div>
          </div>
          <span className="w-fit rounded-md border border-border/80 bg-background px-2.5 py-1 text-xs font-semibold text-muted-foreground">{requests.length} total</span>
        </div>

        <div className="p-5 sm:p-6">
          {requests.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-sm text-muted-foreground">No requests yet.</p>
              <Button variant="outline" className="mt-4 h-9 gap-2 rounded-lg text-xs font-semibold" onClick={() => setOpen(true)}><FolderPlus className="h-4 w-4" />Request a category</Button>
            </div>
          ) : (
            <ul className="space-y-3">
              {requests.map((r) => {
                const st = REQ_STYLE[r.status];
                const Icon = st.icon;
                return (
                  <li key={r.id} className="flex flex-col gap-3 rounded-lg border border-border/80 bg-background p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3.5">
                      <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", st.chip)}><Icon className="h-5 w-5" /></span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          {r.icon && <ServiceTypeIcon name={r.icon} className="h-4 w-4 text-muted-foreground" />}
                          <p className="text-sm font-semibold text-foreground">{r.name}</p>
                          <span className="rounded-md border border-border bg-muted/50 px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                            {r.targetCategoryName ? `Service Type · ${r.targetCategoryName}` : "New Category"}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">{r.reason}</p>
                        {r.suggestedItems && r.suggestedItems.length > 0 && (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-medium text-muted-foreground">Suggested service types:</span>
                            {r.suggestedItems.map((sub) => (
                              <span key={sub.name} className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-foreground/80">
                                <ServiceTypeIcon name={sub.icon} className="h-3 w-3 text-muted-foreground" />
                                {sub.name}
                              </span>
                            ))}
                          </div>
                        )}
                        {r.status === "Rejected" && r.note && <p className="mt-1 text-sm font-medium text-rose-600">Reason from ServiceHub: {r.note}</p>}
                        {r.status === "Approved" && live && (
                          <p className="mt-1 text-sm font-medium text-emerald-600">
                            {r.targetCategoryName
                              ? `Approved — service type is now live under ${r.targetCategoryName}.`
                              : "Approved — the category is live. You can add services to it now."}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 sm:flex-col sm:items-end sm:gap-1.5">
                      <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold", st.chip)}><span className={cn("h-1.5 w-1.5 rounded-full", st.dot)} />{r.status}</span>
                      <span className="text-xs text-muted-foreground">{formatDate(r.date)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <Dialog open={!!detailCat} onOpenChange={(v) => !v && setDetailCat(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-md p-0 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden sm:max-w-2xl">
          {detailCat && (() => {
            const on = !disabled.includes(detailCat.slug);
            const { count, avg } = stats(detailCat.name);
            return (
              <>
                <div className="relative h-52 w-full overflow-hidden bg-muted">
                  <Image
                    src={detailCat.image}
                    alt={detailCat.name}
                    fill
                    unoptimized={!isOptimizable(detailCat.image)}
                    sizes="(max-width:768px) 100vw, 768px"
                    className={cn("object-cover", !on && "grayscale")}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10" />
                  <span className={cn("absolute left-6 top-5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold backdrop-blur", on ? "bg-emerald-500/90 text-white" : "bg-background/90 text-muted-foreground")}>
                    {on ? <CheckCircle2 className="h-3.5 w-3.5" /> : <PauseCircle className="h-3.5 w-3.5" />}
                    {on ? "Enabled" : "Disabled"}
                  </span>
                  <div className="absolute inset-x-6 bottom-5 text-white">
                    <DialogHeader className="text-left">
                      <DialogTitle className="text-2xl font-extrabold tracking-tight text-white">{detailCat.name}</DialogTitle>
                      <DialogDescription className="text-xs text-white/80">
                        {detailCat.subItems.length} Service Type{detailCat.subItems.length === 1 ? "" : "s"} · {count} Service{count === 1 ? "" : "s"}{avg ? ` · ${avg.toFixed(1)} ★` : ""}
                      </DialogDescription>
                    </DialogHeader>
                  </div>
                </div>

                <div className="space-y-5 p-6">
                  <div className="rounded-md border border-border/80 bg-muted/20 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Category Description</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-foreground/90">{detailCat.description}</p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        Service Types ({detailCat.subItems.length})
                      </p>
                      {live && (
                        <button
                          type="button"
                          onClick={() => {
                            const id = detailCat.id;
                            setDetailCat(null);
                            openSubReq(id);
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                        >
                          <Plus className="h-3.5 w-3.5" />Request service type
                        </button>
                      )}
                    </div>

                    {detailCat.subItems.length === 0 ? (
                      <p className="rounded-md border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                        No service types available under this category yet.
                      </p>
                    ) : (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {detailCat.subItems.map((sub) => (
                          <div key={sub.name} className="flex items-start gap-3 rounded-md border border-border/80 bg-card p-3.5">
                            <div className="relative flex h-14 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-muted/40">
                              {sub.image ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={sub.image} alt={sub.name} className="h-full w-full object-cover" />
                              ) : (
                                <ServiceTypeIcon name={sub.icon} className="h-5 w-5 text-primary" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-bold text-foreground">{sub.name}</p>
                              <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
                                {sub.description || "Services available under this service type."}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <DialogFooter className="gap-2 border-t border-border/60 pt-4 sm:gap-2">
                    <Button variant="outline" className="h-9 rounded-md px-4 text-xs font-semibold" onClick={() => setDetailCat(null)}>Close</Button>
                    <Button asChild className="h-9 gap-1.5 rounded-md px-5 text-xs font-semibold">
                      <Link href={live ? `/provider/p_services?categoryId=${encodeURIComponent(detailCat.id)}` : "/provider/p_services"}>
                        View My Services <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </DialogFooter>
                </div>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-md [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden sm:max-w-2xl">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-foreground"><FolderPlus className="h-5 w-5" /></div>
              <div>
                <DialogTitle className="text-lg font-bold">
                  {reqMode === "subcategory" ? "Request a new service type" : "Request a new category"}
                </DialogTitle>
                <DialogDescription>
                  {reqMode === "subcategory"
                    ? "Need a specific service type inside an existing category? Add a name and photo."
                    : "Add a category name, cover photo, and up to 3+ service types. Pick a suggestion or type manually."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {live && CATEGORY_LIST.length > 0 && (
            <div className="grid grid-cols-2 gap-1.5 rounded-md bg-muted p-1">
              <button
                type="button"
                onClick={() => setReqMode("category")}
                className={cn("rounded-sm py-2 text-xs font-semibold transition-colors", reqMode === "category" ? "bg-background text-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                New Category
              </button>
              <button
                type="button"
                onClick={() => { setReqMode("subcategory"); if (!targetCategoryId) setTargetCategoryId(CATEGORY_LIST[0]?.id ?? ""); }}
                className={cn("rounded-sm py-2 text-xs font-semibold transition-colors", reqMode === "subcategory" ? "bg-background text-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                New Service Type
              </button>
            </div>
          )}

          <div className="space-y-5">
            {reqMode === "category" ? (
              <>
                <div className="rounded-md border border-border/80 bg-muted/20 p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">1. Category Details</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-muted-foreground">Quick fill:</span>
                      {CATEGORY_SUGGESTIONS.map((s) => (
                        <button
                          key={s.name}
                          type="button"
                          onClick={() => applyCategorySuggestion(s)}
                          className={cn(
                            "rounded-md border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                            name === s.name ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900" : "border-border bg-background text-muted-foreground hover:border-slate-400 dark:hover:border-slate-600 hover:text-foreground",
                          )}
                        >
                          {s.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-[1fr_280px]">
                    <div className="space-y-1.5">
                      <label htmlFor="cat-name" className="block text-xs font-semibold text-foreground">Category name *</label>
                      <Input
                        id="cat-name"
                        maxLength={60}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Type manually, e.g. Solar Panel Cleaning"
                        className="h-9 rounded-md bg-background text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-foreground">
                        Category image <span className="font-normal text-muted-foreground">(optional)</span>
                      </label>
                      <div className="flex items-center gap-2.5">
                        <div className="relative flex h-9 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-dashed border-border bg-background">
                          {catImage && /^https:\/\/\S+$/i.test(catImage.trim()) ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={catImage.trim()} alt="Category preview" className="h-full w-full object-cover" />
                          ) : (
                            <ImageIcon className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                        <label className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-semibold hover:bg-muted">
                          {uploadingTarget === "category" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                          {catImage ? "Change photo" : "Upload photo"}
                          <input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={uploadingTarget !== null} onChange={(e) => void uploadPhoto(e.target.files?.[0], "category")} />
                        </label>
                        {catImage && (
                          <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0 rounded-md text-muted-foreground hover:text-destructive" onClick={() => setCatImage("")} aria-label="Remove category image">
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {live && (
                  <div className="rounded-md border border-border/80 bg-muted/20 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">2. Service Types (Sub-categories)</span>
                      {subSlots.length < 10 && (
                        <button
                          type="button"
                          onClick={() => setSubSlots((s) => [...s, { name: "", description: "", image: "" }])}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                        >
                          <Plus className="h-3.5 w-3.5" />Add another
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-muted-foreground">Suggestions:</span>
                      {SUB_SUGGESTIONS.map((sub) => (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => addSubSuggestion(sub)}
                          className="rounded-md border border-border bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-slate-400 dark:hover:border-slate-600 hover:text-primary"
                        >
                          + {sub}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-2.5">
                      {subSlots.map((slot, idx) => (
                        <div key={idx} className="space-y-2 rounded-md border border-border/80 bg-background p-3">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <Input
                              maxLength={60}
                              value={slot.name}
                              onChange={(e) => setSubSlots((prev) => prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))}
                              placeholder={`Service type ${idx + 1} (type manually)`}
                              className="h-9 flex-1 rounded-md text-sm"
                            />
                            <div className="flex items-center gap-2">
                              <div className="relative flex h-9 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-dashed border-border bg-muted/30">
                                {slot.image ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={slot.image} alt={slot.name || "Preview"} className="h-full w-full object-cover" />
                                ) : (
                                  <ImageIcon className="h-4 w-4 text-muted-foreground" />
                                )}
                              </div>
                              <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-muted/30 px-3 text-xs font-semibold hover:bg-muted">
                                {uploadingTarget === idx ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                                {slot.image ? "Replace" : "Upload image"}
                                <input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={uploadingTarget !== null} onChange={(e) => void uploadPhoto(e.target.files?.[0], idx)} />
                              </label>
                              {slot.image && (
                                <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0 rounded-md text-muted-foreground hover:text-destructive" onClick={() => setSubSlots((prev) => prev.map((x, i) => (i === idx ? { ...x, image: "" } : x)))} aria-label="Remove image">
                                  <X className="h-4 w-4" />
                                </Button>
                              )}
                              {subSlots.length > 1 && (
                                <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0 rounded-md text-muted-foreground hover:text-destructive" onClick={() => setSubSlots((prev) => prev.filter((_, i) => i !== idx))} aria-label="Remove row">
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                          <Input
                            maxLength={500}
                            value={slot.description}
                            onChange={(e) => setSubSlots((prev) => prev.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x)))}
                            placeholder={`Short description for service type ${idx + 1} (optional)`}
                            className="h-9 rounded-md bg-muted/20 text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-4 rounded-md border border-border/80 bg-muted/20 p-4">
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-foreground">Parent category *</label>
                    <Select value={targetCategoryId} onValueChange={setTargetCategoryId}>
                      <SelectTrigger className="h-9 rounded-md bg-background text-sm"><SelectValue placeholder="Choose a category" /></SelectTrigger>
                      <SelectContent>
                        {CATEGORY_LIST.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="cat-name" className="block text-xs font-semibold text-foreground">Service type name *</label>
                    <Input
                      id="cat-name"
                      maxLength={60}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Microwave Oven Repair"
                      className="h-9 rounded-md bg-background text-sm"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-muted-foreground">Suggestions:</span>
                  {SUB_SUGGESTIONS.map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setName(sub)}
                      className={cn(
                        "rounded-md border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                        name === sub ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900" : "border-border bg-background text-muted-foreground hover:border-slate-400 dark:hover:border-slate-600 hover:text-foreground",
                      )}
                    >
                      {sub}
                    </button>
                  ))}
                </div>
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-foreground">
                    Service type image <span className="font-normal text-muted-foreground">(optional)</span>
                  </label>
                  {subImage ? (
                    <div className="flex flex-col gap-3 rounded-md border border-border/80 bg-background p-3 sm:flex-row sm:items-center">
                      <div className="relative h-24 w-36 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={subImage} alt="Service type preview" className="h-full w-full object-cover" />
                      </div>
                      <div className="flex flex-1 flex-wrap items-center gap-2">
                        <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-semibold hover:bg-muted">
                          {uploadingTarget === "sub" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                          Replace photo
                          <input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={uploadingTarget !== null} onChange={(e) => void uploadPhoto(e.target.files?.[0], "sub")} />
                        </label>
                        <Button type="button" variant="ghost" size="sm" className="h-9 rounded-md text-xs text-rose-600 hover:bg-rose-500/10" onClick={() => setSubImage("")}>
                          Remove
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-dashed border-border bg-background px-4 py-3 text-xs transition-colors hover:bg-muted/40">
                      <span className="flex items-center gap-2.5 font-medium text-foreground">
                        {uploadingTarget === "sub" ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : <Upload className="h-4 w-4 text-muted-foreground" />}
                        {uploadingTarget === "sub" ? "Uploading photo..." : "Upload photo"}
                      </span>
                      <span className="text-[11px] text-muted-foreground">JPG, PNG, WEBP</span>
                      <input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={uploadingTarget !== null} onChange={(e) => void uploadPhoto(e.target.files?.[0], "sub")} />
                    </label>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="cat-reason" className="block text-xs font-semibold text-foreground">Why do you need it?</label>
              <Textarea id="cat-reason" maxLength={1500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Briefly describe the demand or your experience." className="min-h-[85px] rounded-md text-sm" />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" className="h-9 rounded-md px-4 text-xs font-semibold" onClick={() => setOpen(false)}>Cancel</Button>
            <Button className="h-9 gap-1.5 rounded-md px-5 text-xs font-semibold" disabled={createReq.isPending || uploadingTarget !== null} onClick={send}>{createReq.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}Send request</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardPage>
  );
}

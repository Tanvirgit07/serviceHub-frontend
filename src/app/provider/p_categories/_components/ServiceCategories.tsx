"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import {
  ArrowRight, CheckCircle2, Clock, FolderPlus, Inbox, LayoutGrid, Layers, PauseCircle, Search, Star, X,
  ThumbsUp, XCircle, Loader2, RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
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
  const CATEGORY_LIST: (CategoryInfo & { id: string })[] = useMemo(
    () => (live ? (apiCats.data ?? []).map((c) => ({ ...toCategoryInfo(c), id: c.id })) : CATEGORY_INFO.map((c) => ({ ...c, id: c.slug }))),
    [live, apiCats.data],
  );
  const disabled = useMemo(() => (live ? (apiCats.data ?? []).filter((c) => !c.enabled).map((c) => c.slug) : dummyDisabled), [live, apiCats.data, dummyDisabled]);
  const requests: (CategoryRequest & { note?: string | null })[] = useMemo(
    () => (live
      ? (apiReqs.data ?? []).map((r) => ({ id: r.id, name: r.name, reason: stripReason(r.reason), status: ({ PENDING: "Pending", APPROVED: "Approved", REJECTED: "Rejected" } as const)[r.status], date: r.createdAt, note: r.reviewNote }))
      : dummyRequests),
    [live, apiReqs.data, dummyRequests],
  );
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [reason, setReason] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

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
    if (name.trim().length < 3) return toast.error("Enter a category name");
    if (live) {
      createReq.mutate({ name: name.trim(), reason: reason.trim() ? `<p>${escapeHtml(reason.trim())}</p>` : "" }, { onSuccess: () => { setOpen(false); setName(""); setReason(""); } });
      return;
    }
    setRequests((p) => [{ id: `cr-${Date.now()}`, name: name.trim(), reason: reason.trim() || "—", status: "Pending", date: "2026-11-26" }, ...p]);
    setOpen(false); setName(""); setReason("");
    toast.success("Request sent to ServiceHub admin");
  };

  const STATS = [
    { icon: LayoutGrid, label: "Categories", value: String(CATEGORY_LIST.length) },
    { icon: CheckCircle2, label: "Enabled", value: String(enabledCount) },
    { icon: Layers, label: "Your services", value: String(totalServices) },
    { icon: Star, label: "Average rating", value: avgRating ? avgRating.toFixed(1) : "—" },
  ];

  if (live && (apiCats.isLoading || apiReqs.isLoading)) {
    return <DashboardPage><div className="flex items-center justify-center gap-3 py-24 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" />Loading categories…</div></DashboardPage>;
  }
  if (live && apiCats.isError) {
    return (
      <DashboardPage>
        <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center">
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
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Service Categories</h1>
          <p className="mt-1 text-sm text-muted-foreground">Choose the categories you work in, and request new ones.{live && " Turning a category off only stops you adding new services to it — your existing services stay as they are."}</p>
        </div>
        <Button className="h-11 gap-2 rounded-xl px-5 text-sm font-semibold shadow-sm" onClick={() => setOpen(true)}>
          <FolderPlus className="h-4 w-4" />Request category
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.label} className="flex items-center gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-2xs sm:p-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><s.icon className="h-5 w-5" /></span>
            <div>
              <p className="text-2xl font-extrabold leading-none text-foreground">{s.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-3xl border border-border/70 bg-card p-4 shadow-2xs sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative lg:w-96">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search categories or sub-services..." aria-label="Search categories" className="h-12 rounded-xl bg-muted/30 pl-11 pr-11 text-sm" />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {([["all", "All"], ["on", "Enabled"], ["off", "Disabled"]] as const).map(([id, label]) => (
            <button key={id} type="button" onClick={() => setFilter(id)}
              className={cn("inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all",
                filter === id ? "border-primary bg-primary text-primary-foreground shadow-sm" : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground")}>
              {label}
              <span className={cn("rounded-full px-2 py-0.5 text-xs leading-none", filter === id ? "bg-primary-foreground/20" : "bg-muted")}>{counts[id]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Category grid */}
      {visible.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground"><Search className="h-7 w-7" /></div>
          <h3 className="mt-4 text-lg font-bold text-foreground">No categories found</h3>
          <p className="mt-1 text-sm text-muted-foreground">Try a different search or filter.</p>
          <Button variant="outline" className="mt-5 h-10 rounded-xl" onClick={() => { setQuery(""); setFilter("all"); }}>Reset filters</Button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((c) => {
            const { count, avg } = stats(c.name);
            const on = !disabled.includes(c.slug);
            return (
              <article key={c.slug} className={cn("group flex flex-col overflow-hidden rounded-3xl border bg-card shadow-2xs transition-all duration-300 hover:-translate-y-1 hover:shadow-xl", on ? "border-border/70 hover:border-primary/40" : "border-dashed border-border")}>
                <div className="relative h-44 overflow-hidden">
                  <Image src={c.image} alt={c.name} fill unoptimized={!isOptimizable(c.image)} sizes="(max-width:768px) 100vw, 33vw" className={cn("object-cover transition-transform duration-700 group-hover:scale-110", !on && "grayscale")} />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <span className={cn("absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold backdrop-blur", on ? "bg-emerald-500/90 text-white" : "bg-background/90 text-muted-foreground")}>
                    {on ? <CheckCircle2 className="h-3.5 w-3.5" /> : <PauseCircle className="h-3.5 w-3.5" />}{on ? "Enabled" : "Disabled"}
                  </span>
                  <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
                    <h3 className="text-xl font-extrabold tracking-tight text-white">{c.name}</h3>
                    <Switch checked={on} onCheckedChange={(v) => { if (live) return toggleCat.mutate({ id: c.id, enabled: v }); setDisabled((p) => (v ? p.filter((x) => x !== c.slug) : [...p, c.slug])); toast.success(`${c.name} ${v ? "enabled" : "disabled"}`); }} aria-label={`Toggle ${c.name}`} />
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <p className="text-sm leading-relaxed text-muted-foreground">{c.description}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {c.subcategories.map((s) => <span key={s} className="rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-xs font-medium text-foreground/80">{s}</span>)}
                  </div>

                  <div className="mt-auto grid grid-cols-2 gap-3 pt-5">
                    <div className="rounded-2xl bg-muted/40 p-3">
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Layers className="h-3.5 w-3.5" />Services</p>
                      <p className="mt-0.5 text-lg font-extrabold text-foreground">{count}</p>
                    </div>
                    <div className="rounded-2xl bg-muted/40 p-3">
                      <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Star className="h-3.5 w-3.5" />Rating</p>
                      <p className="mt-0.5 flex items-center gap-1 text-lg font-extrabold text-foreground">
                        {avg ? <><Star className="h-4 w-4 fill-amber-400 text-amber-400" />{avg.toFixed(1)}</> : <span className="text-sm font-medium text-muted-foreground">No ratings</span>}
                      </p>
                    </div>
                  </div>

                  <Link href="/provider/p_services" className="mt-4 inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-primary">
                    Manage services <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Requests */}
      <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
        <div className="flex flex-col gap-3 border-b border-border/60 bg-muted/30 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Inbox className="h-5 w-5" /></span>
            <div>
              <h2 className="text-lg font-bold tracking-tight text-foreground">Category requests</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">New categories are reviewed by the ServiceHub team.</p>
            </div>
          </div>
          <span className="w-fit rounded-full bg-background px-3 py-1 text-xs font-semibold text-muted-foreground ring-1 ring-border">{requests.length} total</span>
        </div>

        <div className="p-6 sm:p-8">
          {requests.length === 0 ? (
            <div className="py-6 text-center">
              <p className="text-sm text-muted-foreground">No requests yet.</p>
              <Button variant="outline" className="mt-4 h-10 gap-2 rounded-xl" onClick={() => setOpen(true)}><FolderPlus className="h-4 w-4" />Request a category</Button>
            </div>
          ) : (
            <ul className="space-y-3">
              {requests.map((r) => {
                const st = REQ_STYLE[r.status];
                const Icon = st.icon;
                return (
                  <li key={r.id} className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-background p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div className="flex items-start gap-4">
                      <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", st.chip)}><Icon className="h-5 w-5" /></span>
                      <div>
                        <p className="text-base font-semibold text-foreground">{r.name}</p>
                        <p className="mt-0.5 text-sm text-muted-foreground">{r.reason}</p>
                        {r.status === "Rejected" && r.note && <p className="mt-1 text-sm font-medium text-rose-600">Reason from ServiceHub: {r.note}</p>}
                        {r.status === "Approved" && live && <p className="mt-1 text-sm font-medium text-emerald-600">Approved — the category is live. You can add services to it now.</p>}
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

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-2xl sm:max-w-lg">
          <DialogHeader>
            <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><FolderPlus className="h-5 w-5" /></div>
            <DialogTitle className="text-lg font-bold">Request a new category</DialogTitle>
            <DialogDescription>Tell us what service you want to offer. We usually reply within 2 business days.</DialogDescription>
          </DialogHeader>
          <div className="space-y-5">
            <div className="space-y-2">
              <label htmlFor="cat-name" className="text-sm font-semibold text-foreground">Category name</label>
              <Input id="cat-name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Solar Panel Cleaning" className="h-12 rounded-xl text-sm" />
            </div>
            <div className="space-y-2">
              <label htmlFor="cat-reason" className="text-sm font-semibold text-foreground">Why do you need it?</label>
              <Textarea id="cat-reason" maxLength={1500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Briefly describe the demand or your experience." className="min-h-[110px] rounded-xl text-sm" />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" className="h-11 rounded-xl" onClick={() => setOpen(false)}>Cancel</Button>
            <Button className="h-11 gap-2 rounded-xl px-6" disabled={createReq.isPending} onClick={send}>{createReq.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Send request</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardPage>
  );
}

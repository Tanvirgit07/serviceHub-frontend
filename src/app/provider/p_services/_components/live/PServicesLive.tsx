"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Briefcase, ChevronLeft, ChevronRight, Clock, Eye, LayoutGrid, List as ListIcon, Loader2, MoreVertical, Pencil, PlusCircle, Search,
  Send, ShoppingBag, Star, Trash2, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { stripHtml } from "@/lib/richText";
import { cn } from "@/lib/utils";
import { useProviderCategories } from "@/features/categories/hooks";
import type { OwnerService, ProviderServicesQuery, ServiceStatus } from "@/features/services/api/provider.api";
import { useProviderServices, useSetAvailability, useSubmitForReview } from "@/features/services/hook/useProviderServices";
import { DeleteServiceDialog, LoadError, StatusBadge, fmtDate, fmtDuration, isReturnedDraft, money, useVerification, VerifyBanner } from "./shared";

type Tab = "ALL" | ServiceStatus;
type Sort = "newest" | "price-asc" | "price-desc" | "title";
const TABS: { id: Tab; label: string }[] = [
  { id: "ALL", label: "All" },
  { id: "DRAFT", label: "Drafts" },
  { id: "PENDING_APPROVAL", label: "Under review" },
  { id: "PUBLISHED", label: "Published" },
  { id: "SUSPENDED", label: "Suspended" },
];
const SORTS: Record<Sort, Pick<ProviderServicesQuery, "sortBy" | "sortOrder">> = {
  newest: { sortBy: "createAt", sortOrder: "desc" },
  "price-asc": { sortBy: "price", sortOrder: "asc" },
  "price-desc": { sortBy: "price", sortOrder: "desc" },
  title: { sortBy: "title", sortOrder: "asc" },
};
const LIMIT = 12;

export default function PServicesLive() {
  const searchParams = useSearchParams();
  const initialCategoryId = searchParams.get("categoryId") || "ALL";
  const [tab, setTab] = useState<Tab>("ALL");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [categoryId, setCategoryId] = useState(initialCategoryId);
  const [sort, setSort] = useState<Sort>("newest");
  const [view, setView] = useState<"list" | "grid">("list");
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<OwnerService | null>(null);

  useEffect(() => {
    const paramCat = searchParams.get("categoryId");
    if (paramCat) {
      setCategoryId(paramCat);
      setPage(1);
    }
  }, [searchParams]);

  useEffect(() => { const t = setTimeout(() => { setDebounced(search.trim()); setPage(1); }, 350); return () => clearTimeout(t); }, [search]);

  const query: ProviderServicesQuery = {
    page, limit: LIMIT, ...SORTS[sort],
    ...(tab !== "ALL" ? { status: tab } : {}),
    ...(debounced ? { search: debounced } : {}),
    ...(categoryId !== "ALL" ? { categoryId } : {}),
  };
  const { data, isLoading, isError, error, refetch, isFetching } = useProviderServices(query);
  const categories = useProviderCategories();
  const verification = useVerification();
  const availability = useSetAvailability();
  const submit = useSubmitForReview();
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const items = data?.items ?? [];
  const meta = data?.meta;
  const counts = meta?.counts ?? {};
  const totalAll = (["DRAFT", "PENDING_APPROVAL", "PUBLISHED", "SUSPENDED"] as const).reduce((n, k) => n + (counts[k] ?? 0), 0);
  const countOf = (t: Tab) => (t === "ALL" ? totalAll : counts[t] ?? 0);
  const hasFilters = debounced !== "" || categoryId !== "ALL" || tab !== "ALL";
  const reset = () => { setSearch(""); setDebounced(""); setCategoryId("ALL"); setTab("ALL"); setPage(1); };
  const categoryOptions = useMemo(() => categories.data ?? [], [categories.data]);

  const sendForReview = (s: OwnerService) => { setSubmittingId(s.id); submit.mutate(s.id, { onSettled: () => setSubmittingId(null) }); };

  const ServiceActionsMenu = ({ s }: { s: OwnerService }) => {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
      if (!open) return;
      const onDown = (e: MouseEvent) => {
        if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") setOpen(false);
      };
      document.addEventListener("mousedown", onDown);
      document.addEventListener("keydown", onKey);
      return () => {
        document.removeEventListener("mousedown", onDown);
        document.removeEventListener("keydown", onKey);
      };
    }, [open]);

    return (
      <div ref={ref} className="relative">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="More service actions"
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => setOpen((v) => !v)}
          className="h-9 w-9 rounded-lg border border-border/80 bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <MoreVertical className="h-4 w-4" />
        </Button>

        {open && (
          <div
            role="menu"
            className="absolute right-0 top-10 z-30 w-48 rounded-lg border border-border bg-card p-1 shadow-md"
          >
            <Link
              href={`/provider/p_services/${s.id}`}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
            >
              <Eye className="h-3.5 w-3.5 text-muted-foreground" />
              View details
            </Link>
            {s.status !== "SUSPENDED" && (
              <Link
                href={`/provider/p_services/edit/${s.id}`}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
              >
                <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                {isReturnedDraft(s) ? "Fix & resubmit" : "Edit service"}
              </Link>
            )}
            {s.status === "DRAFT" && !isReturnedDraft(s) && (
              <button
                type="button"
                role="menuitem"
                disabled={verification.state === "unverified" || submittingId === s.id}
                onClick={() => {
                  setOpen(false);
                  sendForReview(s);
                }}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
              >
                {submittingId === s.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5 text-muted-foreground" />}
                Submit for review
              </button>
            )}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                setToDelete(s);
              }}
              className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete service
            </button>
          </div>
        )}
      </div>
    );
  };

  const Thumb = ({ s, className }: { s: OwnerService; className: string }) => (
    <div className={cn("relative shrink-0 overflow-hidden bg-muted", className)}>
      {s.images[0] ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={s.images[0].url} alt={s.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-muted-foreground"><Briefcase className="h-7 w-7" /><span className="text-[11px]">No photo yet</span></div>
      )}
    </div>
  );

  const Meta = ({ s }: { s: OwnerService }) => (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {s.ratingCount > 0 ? <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{s.ratingAvg.toFixed(1)} ({s.ratingCount})</span> : <span>No reviews yet</span>}
      <span className="inline-flex items-center gap-1"><ShoppingBag className="h-3.5 w-3.5" />{s.ordersCount} {s.ordersCount === 1 ? "order" : "orders"}</span>
      {s.duration ? <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{fmtDuration(s.duration)}</span> : null}
    </div>
  );

  const Note = ({ s }: { s: OwnerService }) => {
    if (isReturnedDraft(s) && s.flagReason) return <p className="line-clamp-2 rounded-lg bg-destructive/5 px-3 py-2 text-xs text-destructive"><span className="font-bold">Needs your attention: </span>{stripHtml(s.flagReason)}</p>;
    if (s.status === "SUSPENDED") return <p className="line-clamp-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300"><span className="font-bold">Suspended{s.flagReason ? ": " : ""}</span>{stripHtml(s.flagReason)}</p>;
    if (s.status === "PENDING_APPROVAL") return <p className="text-xs text-sky-700 dark:text-sky-400">Our team is reviewing this service.</p>;
    return null;
  };

  const Toggle = ({ s }: { s: OwnerService }) => (
    <div
      className="flex h-9 items-center gap-2 rounded-lg border border-border/80 bg-muted/30 px-2.5"
      title={s.availability ? "Open for bookings" : "Paused"}
    >
      <Switch checked={s.availability} onCheckedChange={(v) => availability.mutate({ id: s.id, availability: v })} aria-label={`Accept bookings for ${s.title}`} />
      <span className="text-xs font-medium text-foreground">{s.availability ? "Active" : "Paused"}</span>
    </div>
  );

  return (
    <div className="p-6">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">My Services</h1>
            <p className="mt-1 text-sm text-muted-foreground">Create, review and manage the services customers can book from you.</p>
          </div>
          <Button asChild className="h-10 gap-2 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900">
            <Link href="/provider/p_services/create"><PlusCircle className="h-4 w-4" />Add New Service</Link>
          </Button>
        </div>

        {verification.state === "unverified" && <VerifyBanner status={verification.status} />}

        <div className="space-y-4 rounded-xl border border-border/80 bg-card p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="text" placeholder="Search by service title..." value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search services"
                className="h-10 rounded-lg border-border/80 bg-muted/30 pl-10 pr-10 text-sm focus-visible:bg-background" />
              {search && (
                <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Select value={categoryId} onValueChange={(v) => { setCategoryId(v); setPage(1); }}>
                <SelectTrigger aria-label="Filter by category" className="h-10 w-[170px] rounded-lg text-sm"><SelectValue placeholder="Category" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All categories</SelectItem>
                  {categoryOptions.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={sort} onValueChange={(v) => { setSort(v as Sort); setPage(1); }}>
                <SelectTrigger aria-label="Sort services" className="h-10 w-[185px] rounded-lg text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest first</SelectItem>
                  <SelectItem value="price-asc">Price: Low to High</SelectItem>
                  <SelectItem value="price-desc">Price: High to Low</SelectItem>
                  <SelectItem value="title">Title A to Z</SelectItem>
                </SelectContent>
              </Select>
              <div className="hidden h-10 items-center rounded-lg border border-border/80 bg-muted/30 p-1 sm:flex">
                {([["list", ListIcon], ["grid", LayoutGrid]] as const).map(([id, Icon]) => (
                  <button key={id} type="button" onClick={() => setView(id)} aria-label={`${id} view`}
                    className={cn("flex h-8 w-8 items-center justify-center rounded-md transition-colors", view === id ? "bg-card text-foreground" : "text-muted-foreground hover:text-foreground")}>
                    <Icon className="h-4 w-4" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {TABS.map((t) => (
                <button key={t.id} type="button" onClick={() => { setTab(t.id); setPage(1); }}
                  className={cn("inline-flex shrink-0 items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                    tab === t.id ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900" : "border-border/80 bg-background text-muted-foreground hover:border-slate-400 dark:hover:border-slate-600 hover:text-foreground")}>
                  {t.label}
                  <span className={cn("rounded-md px-1.5 py-0.5 text-[11px] leading-none", tab === t.id ? "bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-900" : "bg-muted")}>{countOf(t.id)}</span>
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              {isFetching && !isLoading && <Loader2 className="mr-2 inline h-3.5 w-3.5 animate-spin" />}
              {meta ? <>Showing <span className="font-bold text-foreground">{items.length}</span> of {meta.total}</> : null}
              {hasFilters && <button type="button" onClick={reset} className="ml-3 inline-flex items-center gap-1 font-semibold text-foreground hover:underline"><X className="h-3.5 w-3.5" />Clear filters</button>}
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </div>
        ) : isError ? (
          <LoadError message={(error as Error)?.message} onRetry={() => refetch()} />
        ) : items.length === 0 ? (
          <div className="space-y-4 rounded-xl border border-dashed border-border/80 bg-card p-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-muted text-muted-foreground"><Briefcase className="h-6 w-6" /></div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-foreground">{hasFilters ? "No services match" : "You have no services yet"}</h3>
              <p className="mx-auto max-w-sm text-sm text-muted-foreground">
                {hasFilters ? "Try a different search or clear the filters." : "Add your first service. It only takes a few minutes, and you can save it as a draft and finish later."}
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              {hasFilters && <Button variant="outline" onClick={reset} className="h-10 rounded-lg">Clear filters</Button>}
              <Button asChild className="h-10 gap-2 rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"><Link href="/provider/p_services/create"><PlusCircle className="h-4 w-4" />Add New Service</Link></Button>
            </div>
          </div>
        ) : view === "grid" ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((s) => (
              <div key={s.id} className="group flex flex-col overflow-hidden rounded-xl border border-border/80 bg-card transition-colors hover:border-border">
                <div className="relative">
                  <Thumb s={s} className="aspect-[16/10] w-full" />
                  <StatusBadge status={s.status} className="absolute left-3.5 top-3.5 backdrop-blur" />
                  {s.category && <span className="absolute right-3.5 top-3.5 rounded-md bg-background/90 px-2.5 py-1 text-[11px] font-semibold text-foreground backdrop-blur">{s.category.name}</span>}
                </div>
                <div className="flex flex-1 flex-col gap-2 p-5">
                  <Link href={`/provider/p_services/${s.id}`} className="line-clamp-1 text-base font-bold text-foreground hover:text-primary" title={s.title}>{s.title}</Link>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{stripHtml(s.description)}</p>
                  <Meta s={s} />
                  <Note s={s} />
                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-border/60 pt-4">
                    <div><p className="text-[11px] font-medium text-muted-foreground">Rate</p><p className="text-xl font-extrabold tracking-tight text-foreground">{money(s.price)}</p></div>
                    <div className="flex items-center gap-2.5"><Toggle s={s} /><ServiceActionsMenu s={s} /></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((s) => (
              <div key={s.id} className="group flex flex-col gap-4 rounded-xl border border-border/80 bg-card p-4 transition-colors hover:border-border md:flex-row md:items-center">
                <Thumb s={s} className="h-40 w-full rounded-lg md:h-24 md:w-36" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={s.status} />
                    {s.category && <span className="rounded-md bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-foreground">{s.category.name}{s.subCategory ? ` / ${s.subCategory.name}` : ""}</span>}
                    <span className="text-xs text-muted-foreground">{fmtDate(s.createAt)}</span>
                  </div>
                  <Link href={`/provider/p_services/${s.id}`} className="block truncate text-base font-bold text-foreground transition-colors hover:text-primary sm:text-lg" title={s.title}>{s.title}</Link>
                  <p className="line-clamp-1 max-w-2xl text-sm text-muted-foreground">{stripHtml(s.description)}</p>
                  <Meta s={s} />
                  <Note s={s} />
                </div>
                <div className="flex shrink-0 items-center justify-between gap-4 border-t border-border/60 pt-3 md:justify-end md:border-l md:border-t-0 md:border-border/60 md:pl-5 md:pt-0">
                  <div className="md:text-right">
                    <p className="text-[11px] font-medium text-muted-foreground">Starting rate</p>
                    <p className="text-lg font-bold tabular-nums tracking-tight text-foreground">{money(s.price)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Toggle s={s} />
                    <ServiceActionsMenu s={s} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {meta && meta.totalPages > 1 && (
          <div className="flex flex-col items-center justify-between gap-3 pt-2 sm:flex-row">
            <p className="text-xs text-muted-foreground">
              Page <span className="font-semibold text-foreground">{meta.page}</span> of{" "}
              <span className="font-semibold text-foreground">{meta.totalPages}</span>
              {" · "}
              <span className="tabular-nums">{meta.total}</span> total
            </p>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="icon"
                aria-label="Previous page"
                className="h-9 w-9 rounded-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              {Array.from({ length: meta.totalPages }, (_, i) => i + 1)
                .filter((p) => p === 1 || p === meta.totalPages || Math.abs(p - meta.page) <= 1)
                .reduce<(number | "...")[]>((acc, p, idx, arr) => {
                  if (idx > 0 && p - arr[idx - 1]! > 1) acc.push("...");
                  acc.push(p);
                  return acc;
                }, [])
                .map((item, idx) =>
                  item === "..." ? (
                    <span key={`dots-${idx}`} className="flex h-9 w-9 items-center justify-center text-xs text-muted-foreground">
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setPage(item)}
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-sm text-xs font-semibold transition-colors",
                        item === meta.page
                          ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                          : "border border-border/80 bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      {item}
                    </button>
                  ),
                )}
              <Button
                variant="outline"
                size="icon"
                aria-label="Next page"
                className="h-9 w-9 rounded-sm"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      <DeleteServiceDialog service={toDelete} onClose={() => setToDelete(null)} />
    </div>
  );
}

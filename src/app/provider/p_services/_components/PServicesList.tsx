"use client";

import { stripHtml } from "@/lib/richText";
import React, { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  PlusCircle,
  Search,
  Eye,
  Pencil,
  Trash2,
  X,
  AlertCircle,
  Briefcase,
  Calendar,
  Loader2,
  RefreshCw,
  Star,
  ShoppingBag,
  CheckCircle2,
  PauseCircle,
  DollarSign,
  Clock,
  LayoutGrid,
  List as ListIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Service } from "@/features/services/api/services.api";
import type { DemoService } from "@/data/provider/servicesDemo";
import {
  useMyServices,
  useDeleteService,
  useToggleAvailability,
} from "@/features/services/hook/useServices";
import { cn } from "@/lib/utils";

type Status = "ALL" | "ACTIVE" | "INACTIVE";
type Sort = "newest" | "price-asc" | "price-desc" | "popular";

const STATUS_TABS: { id: Status; label: string }[] = [
  { id: "ALL", label: "All" },
  { id: "ACTIVE", label: "Active" },
  { id: "INACTIVE", label: "Paused" },
];

const fmtDate = (d?: string) =>
  d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "";

export default function PServicesList() {
  const { data, isLoading, isError, error, refetch } = useMyServices();
  const services = useMemo(() => (Array.isArray(data) ? (data as DemoService[]) : []), [data]);
  const { mutate: deleteService, isPending: isDeleting } = useDeleteService();
  const { mutate: toggleAvailability } = useToggleAvailability();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<Status>("ALL");
  const [category, setCategory] = useState("ALL");
  const [sortBy, setSortBy] = useState<Sort>("newest");
  const [view, setView] = useState<"list" | "grid">("list");
  const [serviceToDelete, setServiceToDelete] = useState<Service | null>(null);

  const activeCount = useMemo(() => services.filter((s) => s.availability).length, [services]);
  const inactiveCount = services.length - activeCount;
  const categories = useMemo(
    () => Array.from(new Set(services.map((s) => s.category).filter(Boolean))) as string[],
    [services]
  );
  const totalBookings = useMemo(() => services.reduce((n, s) => n + (s.bookings ?? 0), 0), [services]);
  const avgPrice = services.length ? services.reduce((n, s) => n + (Number(s.price) || 0), 0) / services.length : 0;

  const counts: Record<Status, number> = { ALL: services.length, ACTIVE: activeCount, INACTIVE: inactiveCount };

  const filteredServices = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return services
      .filter((s) => {
        const matchesSearch =
          !q ||
          s.title.toLowerCase().includes(q) ||
          stripHtml(s.description).toLowerCase().includes(q) ||
          (s.category ?? "").toLowerCase().includes(q);
        const matchesStatus =
          statusFilter === "ALL" || (statusFilter === "ACTIVE" ? s.availability : !s.availability);
        const matchesCategory = category === "ALL" || s.category === category;
        return matchesSearch && matchesStatus && matchesCategory;
      })
      .sort((a, b) => {
        if (sortBy === "price-asc") return (Number(a.price) || 0) - (Number(b.price) || 0);
        if (sortBy === "price-desc") return (Number(b.price) || 0) - (Number(a.price) || 0);
        if (sortBy === "popular") return (b.bookings ?? 0) - (a.bookings ?? 0);
        return (new Date(b.createAt).getTime() || 0) - (new Date(a.createAt).getTime() || 0);
      });
  }, [services, searchQuery, statusFilter, category, sortBy]);

  const hasFilters = searchQuery !== "" || statusFilter !== "ALL" || category !== "ALL";
  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("ALL");
    setCategory("ALL");
  };

  const handleToggle = (service: Service) =>
    toggleAvailability({ id: service.id, availability: !service.availability });

  const confirmDelete = () => {
    if (!serviceToDelete) return;
    deleteService(serviceToDelete.id, { onSuccess: () => setServiceToDelete(null) });
  };

  if (isError) {
    return (
      <div className="p-6">
        <div className="rounded-3xl border border-destructive/20 bg-destructive/5 p-10 text-center space-y-3">
          <AlertCircle className="h-9 w-9 text-destructive mx-auto" />
          <h3 className="text-lg font-bold text-foreground">Failed to load services</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            {error?.message || "Could not retrieve your service listings."}
          </p>
          <Button variant="outline" onClick={() => refetch()} className="gap-2 rounded-xl">
            <RefreshCw className="h-4 w-4" />
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  const STATS = [
    { icon: Briefcase, label: "Total services", value: String(services.length) },
    { icon: CheckCircle2, label: "Active now", value: String(activeCount) },
    { icon: PauseCircle, label: "Paused", value: String(inactiveCount) },
    { icon: ShoppingBag, label: "Total bookings", value: String(totalBookings) },
    { icon: DollarSign, label: "Average rate", value: `$${avgPrice.toFixed(0)}` },
  ];

  const ActionButtons = ({ service }: { service: Service }) => (
    <div className="flex items-center gap-1">
      <Button asChild variant="ghost" size="icon" className="h-9 w-9 rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground" title="View details">
        <Link href={`/provider/p_services/${service.id}`}><Eye className="h-4 w-4" /></Link>
      </Button>
      <Button asChild variant="ghost" size="icon" className="h-9 w-9 rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground" title="Edit service">
        <Link href={`/provider/p_services/edit/${service.id}`}><Pencil className="h-4 w-4" /></Link>
      </Button>
      <Button variant="ghost" size="icon" onClick={() => setServiceToDelete(service)} className="h-9 w-9 rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive" title="Delete service">
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );

  const Thumb = ({ s, className }: { s: DemoService; className: string }) => (
    <div className={cn("relative shrink-0 overflow-hidden bg-muted", className)}>
      {s.imageUrl ? (
        <Image src={s.imageUrl} alt={s.title} fill sizes="240px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-muted-foreground"><Briefcase className="h-7 w-7" /></div>
      )}
    </div>
  );

  return (
    <div className="p-6">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">My Services</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage your service listings, pricing and live booking availability.
            </p>
          </div>
          <Button asChild className="h-11 gap-2 rounded-xl px-5 text-sm font-semibold shadow-sm">
            <Link href="/provider/p_services/create"><PlusCircle className="h-4 w-4" />Add New Service</Link>
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {STATS.map((s) => (
            <div key={s.label} className="rounded-2xl border border-border/70 bg-card p-4 shadow-2xs">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><s.icon className="h-5 w-5" /></span>
              <p className="mt-3 text-2xl font-extrabold leading-none text-foreground">{s.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="space-y-4 rounded-3xl border border-border/70 bg-card p-4 shadow-2xs sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search by title, category or description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search services"
                className="h-12 rounded-xl border-border/70 bg-muted/30 pl-11 pr-11 text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Category + sort (shadcn Select) */}
            <div className="flex flex-wrap items-center gap-3">
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger aria-label="Filter by category" className="h-12 w-[170px] rounded-xl text-sm"><SelectValue placeholder="Category" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All categories</SelectItem>
                  {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={(v) => setSortBy(v as Sort)}>
                <SelectTrigger aria-label="Sort services" className="h-12 w-[190px] rounded-xl text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest first</SelectItem>
                  <SelectItem value="popular">Most booked</SelectItem>
                  <SelectItem value="price-asc">Price: Low to High</SelectItem>
                  <SelectItem value="price-desc">Price: High to Low</SelectItem>
                </SelectContent>
              </Select>

              <div className="hidden items-center rounded-xl border border-border/70 bg-muted/30 p-1 sm:flex">
                {([["list", ListIcon], ["grid", LayoutGrid]] as const).map(([id, Icon]) => (
                  <button key={id} type="button" onClick={() => setView(id)} aria-label={`${id} view`}
                    className={cn("flex h-10 w-10 items-center justify-center rounded-lg transition-all", view === id ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground")}>
                    <Icon className="h-4 w-4" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Status tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {STATUS_TABS.map((t) => (
                <button key={t.id} type="button" onClick={() => setStatusFilter(t.id)}
                  className={cn("inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all",
                    statusFilter === t.id ? "border-primary bg-primary text-primary-foreground shadow-sm" : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground")}>
                  {t.label}
                  <span className={cn("rounded-full px-2 py-0.5 text-xs leading-none", statusFilter === t.id ? "bg-primary-foreground/20" : "bg-muted")}>{counts[t.id]}</span>
                </button>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-bold text-foreground">{filteredServices.length}</span> of {services.length}
              {hasFilters && (
                <button type="button" onClick={resetFilters} className="ml-3 inline-flex items-center gap-1 font-semibold text-primary hover:underline">
                  <X className="h-3.5 w-3.5" />Clear filters
                </button>
              )}
            </p>
          </div>
        </div>

        {/* Services */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Loading your services...</p>
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="space-y-4 rounded-3xl border border-dashed border-border/80 bg-card p-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Briefcase className="h-7 w-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-foreground">No services found</h3>
              <p className="mx-auto max-w-sm text-sm text-muted-foreground">
                {hasFilters
                  ? "No services match your current search or filters."
                  : "You haven't created any service offerings yet. Start listing your services to accept customer bookings."}
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              {hasFilters && <Button variant="outline" onClick={resetFilters} className="h-10 rounded-xl">Reset filters</Button>}
              <Button asChild className="h-10 gap-2 rounded-xl">
                <Link href="/provider/p_services/create"><PlusCircle className="h-4 w-4" />Add New Service</Link>
              </Button>
            </div>
          </div>
        ) : view === "grid" ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {filteredServices.map((s) => (
              <div key={s.id} className="group flex flex-col overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg">
                <div className="relative">
                  <Thumb s={s} className="aspect-[16/10] w-full" />
                  <span className={cn("absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold backdrop-blur", s.availability ? "bg-emerald-500/90 text-white" : "bg-background/90 text-muted-foreground")}>
                    <span className={cn("h-1.5 w-1.5 rounded-full", s.availability ? "bg-white" : "bg-muted-foreground")} />{s.availability ? "Active" : "Paused"}
                  </span>
                  {s.category && <span className="absolute right-4 top-4 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold text-foreground backdrop-blur">{s.category}</span>}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <Link href={`/provider/p_services/edit/${s.id}`} className="line-clamp-1 text-base font-bold text-foreground hover:text-primary" title={s.title}>{s.title}</Link>
                  <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{stripHtml(s.description)}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    {s.rating !== undefined && <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{s.rating}</span>}
                    {s.bookings !== undefined && <span className="inline-flex items-center gap-1"><ShoppingBag className="h-3.5 w-3.5" />{s.bookings} bookings</span>}
                    {s.duration && <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{s.duration}</span>}
                  </div>
                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-border/60 pt-4">
                    <div>
                      <p className="text-[11px] font-medium text-muted-foreground">Rate</p>
                      <p className="text-xl font-extrabold tracking-tight text-foreground">${Number(s.price).toFixed(2)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch checked={s.availability} onCheckedChange={() => handleToggle(s)} aria-label={`Toggle ${s.title}`} />
                      <ActionButtons service={s} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredServices.map((s) => (
              <div key={s.id} className="group flex flex-col gap-4 rounded-3xl border border-border/70 bg-card p-4 shadow-2xs transition-all hover:border-primary/40 hover:shadow-md md:flex-row md:items-center">
                <Thumb s={s} className="h-40 w-full rounded-2xl md:h-24 md:w-36" />

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider", s.availability ? "bg-emerald-500/10 text-emerald-600" : "bg-muted text-muted-foreground")}>
                      <span className={cn("h-1.5 w-1.5 rounded-full", s.availability ? "bg-emerald-500" : "bg-muted-foreground")} />{s.availability ? "Active" : "Paused"}
                    </span>
                    {s.category && <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">{s.category}</span>}
                    {s.createAt && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Calendar className="h-3 w-3" />{fmtDate(s.createAt)}</span>}
                  </div>
                  <Link href={`/provider/p_services/edit/${s.id}`} className="block truncate text-base font-bold text-foreground transition-colors hover:text-primary sm:text-lg" title={s.title}>{s.title}</Link>
                  <p className="line-clamp-1 max-w-2xl text-sm text-muted-foreground">{stripHtml(s.description)}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    {s.rating !== undefined && <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{s.rating} rating</span>}
                    {s.bookings !== undefined && <span className="inline-flex items-center gap-1"><ShoppingBag className="h-3.5 w-3.5" />{s.bookings} bookings</span>}
                    {s.duration && <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{s.duration}</span>}
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-5 border-t border-border/50 pt-3 md:justify-end md:border-t-0 md:pt-0">
                  <div className="md:text-right">
                    <p className="text-[11px] font-medium text-muted-foreground">Rate</p>
                    <p className="text-xl font-extrabold tracking-tight text-foreground">${Number(s.price).toFixed(2)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Switch checked={s.availability} onCheckedChange={() => handleToggle(s)} aria-label={`Toggle ${s.title}`} />
                    <ActionButtons service={s} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(serviceToDelete)} onOpenChange={(open) => !open && setServiceToDelete(null)}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
              <AlertCircle className="h-5 w-5" />
            </div>
            <DialogTitle className="text-lg font-bold">Delete service offering</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Are you sure you want to remove &quot;{serviceToDelete?.title}&quot; from your catalog? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 border-t border-border/60 pt-4 sm:gap-0">
            <Button variant="outline" onClick={() => setServiceToDelete(null)} className="rounded-xl" disabled={isDeleting}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete} className="rounded-xl" disabled={isDeleting}>
              {isDeleting ? "Deleting..." : "Delete service"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

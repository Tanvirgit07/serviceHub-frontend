"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Briefcase, Calendar, ChevronLeft, ChevronRight, Clock, Eye, Hourglass, MapPin, PackageCheck, Phone, Search, User, UserCheck, X, CalendarClock, ShoppingBag, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useProviderOrders } from "@/features/provider-orders/hooks";
import type { ApiOrderStatus, ApiPaymentStatus, OrderSort } from "@/features/provider-orders/api";
import { OrderActions, PageError, PAYMENT_LABELS, PaymentBadge, Skel, StatusChip, addressLine, fmtDay, money, orderNo } from "@/features/provider-orders/shared";

type Tab = "ALL" | ApiOrderStatus;
const TABS: { id: Tab; label: string }[] = [
  { id: "ALL", label: "All" }, { id: "PENDING", label: "Pending" }, { id: "CONFIRMED", label: "Confirmed" }, { id: "IN_PROGRESS", label: "In progress" },
  { id: "COMPLETED", label: "Completed" }, { id: "CANCELLED", label: "Cancelled" }, { id: "NO_SHOW", label: "No-show" },
];
const SORTS: { id: OrderSort; label: string }[] = [
  { id: "newest", label: "Booked: Newest first" }, { id: "oldest", label: "Booked: Oldest first" },
  { id: "scheduled_asc", label: "Job date: Soonest first" }, { id: "scheduled_desc", label: "Job date: Latest first" },
  { id: "total_desc", label: "Amount: High to low" }, { id: "total_asc", label: "Amount: Low to high" },
];
const LIMIT = 10;
const ANY = "ALL";

export default function POrdersLive() {
  const [tab, setTab] = useState<Tab>("ALL");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<OrderSort>("newest");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [pay, setPay] = useState<ApiPaymentStatus | typeof ANY>(ANY);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchText.trim()); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [searchText]);

  const { data, isLoading, isError, error, refetch, isFetching } = useProviderOrders({
    page, limit: LIMIT, search, sort, from, to,
    status: tab === "ALL" ? undefined : tab, paymentStatus: pay === ANY ? "" : pay,
  });

  const counts = data?.meta.counts;
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0;
  const hasFilters = tab !== "ALL" || search !== "" || from !== "" || to !== "" || pay !== ANY;
  const reset = () => { setTab("ALL"); setSearchText(""); setSearch(""); setFrom(""); setTo(""); setPay(ANY); setPage(1); };
  const pick = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };

  if (isError && !data) return <div className="p-6"><PageError message={(error as Error)?.message} onRetry={() => refetch()} /></div>;

  const STATS = [
    { icon: ShoppingBag, label: "All bookings", value: total },
    { icon: Hourglass, label: "Need your answer", value: counts?.PENDING ?? 0 },
    { icon: CalendarClock, label: "Confirmed jobs", value: counts?.CONFIRMED ?? 0 },
    { icon: CheckCircle2, label: "Completed jobs", value: counts?.COMPLETED ?? 0 },
  ];
  const orders = data?.items ?? [];
  const meta = data?.meta;

  return (
    <div className="p-6">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Service Bookings</h1>
            <p className="mt-1 text-sm text-muted-foreground">Answer new booking requests, follow your jobs and mark them done.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {(counts?.PENDING ?? 0) > 0 && (
              <button type="button" onClick={() => { setTab("PENDING"); setPage(1); }} className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-sm font-semibold text-amber-700 transition-colors hover:bg-amber-500/20 dark:text-amber-400">
                <Hourglass className="h-4 w-4" />{counts!.PENDING} new {counts!.PENDING === 1 ? "request needs" : "requests need"} your answer
              </button>
            )}
            <Button asChild variant="outline" className="h-11 gap-2 rounded-xl px-5 text-sm font-semibold"><Link href="/provider/p_calendar"><Calendar className="h-4 w-4" />Booking calendar</Link></Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="flex items-center gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-2xs sm:p-5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><s.icon className="h-5 w-5" /></span>
              <div>
                {isLoading ? <Skel className="h-7 w-10" /> : <p className="text-2xl font-extrabold leading-none text-foreground">{s.value}</p>}
                <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-4 rounded-3xl border border-border/70 bg-card p-4 shadow-2xs sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input type="text" placeholder="Search by order number, service, customer name or email..." value={searchText} onChange={(e) => setSearchText(e.target.value)} aria-label="Search bookings" className="h-12 rounded-xl border-border/70 bg-muted/30 pl-11 pr-11 text-sm" />
              {searchText && (
                <button type="button" onClick={() => setSearchText("")} aria-label="Clear search" className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"><X className="h-4 w-4" /></button>
              )}
            </div>
            <Select value={sort} onValueChange={pick<OrderSort>(setSort) as (v: string) => void}>
              <SelectTrigger aria-label="Sort bookings" className="h-12 w-full rounded-xl text-sm lg:w-[230px]"><SelectValue /></SelectTrigger>
              <SelectContent>{SORTS.map((s) => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]">
            <label className="space-y-1 text-xs font-semibold text-muted-foreground">Job date from
              <Input type="date" value={from} max={to || undefined} onChange={(e) => pick(setFrom)(e.target.value)} className="h-11 rounded-xl text-sm font-normal text-foreground" />
            </label>
            <label className="space-y-1 text-xs font-semibold text-muted-foreground">Job date to
              <Input type="date" value={to} min={from || undefined} onChange={(e) => pick(setTo)(e.target.value)} className="h-11 rounded-xl text-sm font-normal text-foreground" />
            </label>
            <div className="space-y-1 text-xs font-semibold text-muted-foreground">Payment
              <Select value={pay} onValueChange={pick(setPay) as (v: string) => void}>
                <SelectTrigger aria-label="Payment status" className="h-11 w-full rounded-xl text-sm font-normal"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={ANY}>Any payment status</SelectItem>
                  {(Object.keys(PAYMENT_LABELS) as ApiPaymentStatus[]).map((k) => <SelectItem key={k} value={k}>{PAYMENT_LABELS[k]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {hasFilters && <Button variant="ghost" onClick={reset} className="h-11 self-end rounded-xl text-sm font-semibold text-primary"><X className="mr-1 h-4 w-4" />Clear filters</Button>}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {TABS.map((t) => {
              const n = t.id === "ALL" ? total : counts?.[t.id] ?? 0;
              return (
                <button key={t.id} type="button" onClick={() => { setTab(t.id); setPage(1); }}
                  className={cn("inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all",
                    tab === t.id ? "border-primary bg-primary text-primary-foreground shadow-sm" : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground")}>
                  {t.label}
                  <span className={cn("rounded-full px-2 py-0.5 text-xs leading-none", tab === t.id ? "bg-primary-foreground/20" : "bg-muted")}>{n}</span>
                </button>
              );
            })}
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-4">{[0, 1, 2].map((i) => <Skel key={i} className="h-40 rounded-3xl" />)}</div>
        ) : orders.length === 0 ? (
          <div className="space-y-4 rounded-3xl border border-dashed border-border/80 bg-card p-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground"><PackageCheck className="h-7 w-7" /></div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-foreground">{hasFilters ? "No bookings match your filters" : "No bookings yet"}</h3>
              <p className="mx-auto max-w-sm text-sm text-muted-foreground">{hasFilters ? "Try a different search, date range or status." : "When customers book your services, their requests will show up here."}</p>
            </div>
            {hasFilters && <Button variant="outline" onClick={reset} className="h-10 rounded-xl">Reset filters</Button>}
          </div>
        ) : (
          <div className={cn("space-y-4 transition-opacity", isFetching && "opacity-70")}>
            {orders.map((o) => (
              <div key={o.id} className="group overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg">
                <div className="flex flex-col gap-5 p-4 sm:p-5 lg:flex-row lg:items-center">
                  <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-2xl bg-muted lg:h-28 lg:w-40">
                    {o.service.image ? <Image src={o.service.image} alt={o.service.title} fill sizes="(max-width:1024px) 100vw, 160px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                      : <div className="flex h-full w-full items-center justify-center text-primary"><Briefcase className="h-8 w-8" /></div>}
                    {o.service.category && <span className="absolute left-2.5 top-2.5 rounded-full bg-background/90 px-2.5 py-0.5 text-xs font-semibold text-foreground backdrop-blur">{o.service.category.name}</span>}
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-foreground">{orderNo(o.number)}</span>
                      <StatusChip status={o.status} />
                      {o.pendingReschedule && <span className="rounded-full bg-sky-500/10 px-2.5 py-1 text-xs font-bold text-sky-600">Time change requested</span>}
                    </div>
                    <Link href={`/provider/p_orders/${o.id}`} className="block truncate text-lg font-bold text-foreground transition-colors hover:text-primary" title={o.service.title}>{o.service.title}</Link>
                    <div className="grid gap-x-6 gap-y-1.5 text-sm text-muted-foreground sm:grid-cols-2">
                      <span className="flex items-center gap-2"><User className="h-4 w-4 shrink-0" /><span className="truncate font-medium text-foreground">{o.customer.name}</span></span>
                      {o.customer.phone && <span className="flex items-center gap-2"><Phone className="h-4 w-4 shrink-0" />{o.customer.phone}</span>}
                      {o.date && (
                        <span className="flex flex-wrap items-center gap-x-2"><Calendar className="h-4 w-4 shrink-0 text-primary" />{fmtDay(o.date)}
                          {o.slot && <span className="flex items-center gap-1 text-xs"><Clock className="h-3.5 w-3.5" />{o.slot}</span>}
                        </span>
                      )}
                      {o.address && <span className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0" /><span className="truncate">{addressLine(o.address)}</span></span>}
                      {o.assignedStaff && <span className="flex items-center gap-2"><UserCheck className="h-4 w-4 shrink-0" />Assigned to {o.assignedStaff.name}</span>}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col gap-3 border-t border-border/50 pt-4 lg:w-[290px] lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                    <div className="flex items-end justify-between">
                      <div><p className="text-xs font-medium text-muted-foreground">Order total</p><p className="text-2xl font-extrabold tracking-tight text-foreground">{money(o.total)}</p></div>
                      <PaymentBadge status={o.paymentStatus} />
                    </div>
                    <div>
                      <OrderActions order={o} />
                      <Button asChild variant="outline" size="sm" className="mt-2 h-10 gap-1.5 rounded-xl px-3.5 text-sm"><Link href={`/provider/p_orders/${o.id}`}><Eye className="h-4 w-4" />Open details</Link></Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {meta && meta.totalPages > 1 && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card px-4 py-3">
            <p className="text-sm text-muted-foreground">Page <b className="text-foreground">{meta.page}</b> of {meta.totalPages} · {meta.total} bookings</p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1 || isFetching} onClick={() => setPage((p) => p - 1)} className="h-10 gap-1 rounded-xl"><ChevronLeft className="h-4 w-4" />Previous</Button>
              <Button variant="outline" size="sm" disabled={page >= meta.totalPages || isFetching} onClick={() => setPage((p) => p + 1)} className="h-10 gap-1 rounded-xl">Next<ChevronRight className="h-4 w-4" /></Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

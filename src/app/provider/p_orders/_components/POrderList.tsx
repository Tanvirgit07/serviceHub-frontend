"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Search,
  Calendar,
  User,
  Phone,
  MapPin,
  CheckCircle2,
  XCircle,
  Check,
  X,
  Eye,
  PackageCheck,
  Clock,
  Loader2,
  ShoppingBag,
  DollarSign,
  Hourglass,
  Briefcase,
  CalendarClock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useProviderOrdersData, type OrderStatus, type UiOrder } from "@/data/provider/ordersDemo";
import { formatDate } from "@/data/customerData";
import { cn } from "@/lib/utils";

type Filter = "ALL" | OrderStatus;
type Sort = "newest" | "oldest" | "amount-high" | "amount-low";

const STATUS_STYLE: Record<OrderStatus, { label: string; chip: string; dot: string; icon: React.ElementType }> = {
  PENDING: { label: "Pending action", chip: "bg-amber-500/10 text-amber-600 dark:text-amber-400", dot: "bg-amber-500 animate-pulse", icon: Hourglass },
  CONFIRMED: { label: "Confirmed", chip: "bg-blue-500/10 text-blue-600 dark:text-blue-400", dot: "bg-blue-500", icon: CheckCircle2 },
  COMPLETED: { label: "Completed", chip: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400", dot: "bg-emerald-500", icon: CheckCircle2 },
  CANCELLED: { label: "Cancelled", chip: "bg-rose-500/10 text-rose-600 dark:text-rose-400", dot: "bg-rose-500", icon: XCircle },
};

const TABS: { id: Filter; label: string }[] = [
  { id: "ALL", label: "All" },
  { id: "PENDING", label: "Pending" },
  { id: "CONFIRMED", label: "Confirmed" },
  { id: "COMPLETED", label: "Completed" },
  { id: "CANCELLED", label: "Cancelled" },
];

function StatusChip({ status, className }: { status: OrderStatus; className?: string }) {
  const s = STATUS_STYLE[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold", s.chip, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", s.dot)} />
      {s.label}
    </span>
  );
}

export default function POrderList() {
  const { orders, isLoading, setStatus, isPending: isUpdating } = useProviderOrdersData();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<Filter>("ALL");
  const [sortBy, setSortBy] = useState<Sort>("newest");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedOrder = orders.find((o) => o.id === selectedId) ?? null;

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { ALL: orders.length, PENDING: 0, CONFIRMED: 0, COMPLETED: 0, CANCELLED: 0 };
    orders.forEach((o) => { c[o.status] += 1; });
    return c;
  }, [orders]);

  const revenue = useMemo(
    () => orders.filter((o) => o.status === "COMPLETED").reduce((n, o) => n + o.price, 0),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return orders
      .filter((o) => {
        const matchesSearch =
          !q ||
          o.orderNumber.toLowerCase().includes(q) ||
          o.id.toLowerCase().includes(q) ||
          o.serviceTitle.toLowerCase().includes(q) ||
          o.customer.name.toLowerCase().includes(q) ||
          (o.customer.email ?? "").toLowerCase().includes(q) ||
          (o.customer.phone ?? "").includes(q);
        return matchesSearch && (statusFilter === "ALL" || o.status === statusFilter);
      })
      .sort((a, b) => {
        if (sortBy === "amount-high") return b.price - a.price;
        if (sortBy === "amount-low") return a.price - b.price;
        if (sortBy === "oldest") return a.bookingDate.localeCompare(b.bookingDate);
        return b.bookingDate.localeCompare(a.bookingDate);
      });
  }, [orders, searchQuery, statusFilter, sortBy]);

  const hasFilters = searchQuery !== "" || statusFilter !== "ALL";
  const resetFilters = () => { setSearchQuery(""); setStatusFilter("ALL"); };

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
        <Loader2 className="mb-3 h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading service bookings...</p>
      </div>
    );
  }

  const STATS = [
    { icon: ShoppingBag, label: "Total bookings", value: String(orders.length) },
    { icon: Hourglass, label: "Need your action", value: String(counts.PENDING) },
    { icon: CalendarClock, label: "Upcoming jobs", value: String(counts.CONFIRMED) },
    { icon: DollarSign, label: "Completed revenue", value: `$${revenue.toFixed(0)}` },
  ];

  const QuickActions = ({ order }: { order: UiOrder }) => (
    <>
      {order.status === "PENDING" && (
        <>
          <Button size="sm" disabled={isUpdating} onClick={() => setStatus(order.id, "CONFIRMED")} className="h-10 gap-1.5 rounded-xl bg-emerald-600 px-4 text-sm text-white shadow-2xs hover:bg-emerald-700">
            <Check className="h-4 w-4" />Accept
          </Button>
          <Button variant="outline" size="sm" disabled={isUpdating} onClick={() => setStatus(order.id, "CANCELLED")} className="h-10 gap-1.5 rounded-xl border-rose-200 px-3.5 text-sm text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/30">
            <X className="h-4 w-4" />Decline
          </Button>
        </>
      )}
      {order.status === "CONFIRMED" && (
        <>
          <Button size="sm" disabled={isUpdating} onClick={() => setStatus(order.id, "COMPLETED")} className="h-10 gap-1.5 rounded-xl px-4 text-sm shadow-2xs">
            <CheckCircle2 className="h-4 w-4" />Complete
          </Button>
          <Button variant="outline" size="sm" disabled={isUpdating} onClick={() => setStatus(order.id, "CANCELLED")} className="h-10 gap-1.5 rounded-xl border-rose-200 px-3.5 text-sm text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/30">
            <X className="h-4 w-4" />Cancel
          </Button>
        </>
      )}
    </>
  );

  return (
    <div className="p-6">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Service Bookings</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Review incoming customer bookings, manage order status and track job completion.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {counts.PENDING > 0 && (
              <button
                type="button"
                onClick={() => setStatusFilter("PENDING")}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-sm font-semibold text-amber-700 transition-colors hover:bg-amber-500/20 dark:text-amber-400"
              >
                <Hourglass className="h-4 w-4" />
                {counts.PENDING} pending {counts.PENDING === 1 ? "order needs" : "orders need"} action
              </button>
            )}
            <Button asChild variant="outline" className="h-11 gap-2 rounded-xl px-5 text-sm font-semibold">
              <Link href="/provider/p_calendar"><Calendar className="h-4 w-4" />Booking calendar</Link>
            </Button>
          </div>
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
        <div className="space-y-4 rounded-3xl border border-border/70 bg-card p-4 shadow-2xs sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search by order #, service, customer, email or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search bookings"
                className="h-12 rounded-xl border-border/70 bg-muted/30 pl-11 pr-11 text-sm"
              />
              {searchQuery && (
                <button type="button" onClick={() => setSearchQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as Sort)}>
              <SelectTrigger aria-label="Sort bookings" className="h-12 w-full rounded-xl text-sm lg:w-[230px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Booking: Newest first</SelectItem>
                <SelectItem value="oldest">Booking: Oldest first</SelectItem>
                <SelectItem value="amount-high">Amount: High to low</SelectItem>
                <SelectItem value="amount-low">Amount: Low to high</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {TABS.map((t) => (
                <button key={t.id} type="button" onClick={() => setStatusFilter(t.id)}
                  className={cn("inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all",
                    statusFilter === t.id ? "border-primary bg-primary text-primary-foreground shadow-sm" : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground")}>
                  {t.label}
                  <span className={cn("rounded-full px-2 py-0.5 text-xs leading-none", statusFilter === t.id ? "bg-primary-foreground/20" : "bg-muted")}>{counts[t.id]}</span>
                </button>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-bold text-foreground">{filteredOrders.length}</span> of {orders.length}
              {hasFilters && (
                <button type="button" onClick={resetFilters} className="ml-3 inline-flex items-center gap-1 font-semibold text-primary hover:underline">
                  <X className="h-3.5 w-3.5" />Clear filters
                </button>
              )}
            </p>
          </div>
        </div>

        {/* Orders */}
        {filteredOrders.length === 0 ? (
          <div className="space-y-4 rounded-3xl border border-dashed border-border/80 bg-card p-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground"><PackageCheck className="h-7 w-7" /></div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-foreground">No bookings found</h3>
              <p className="mx-auto max-w-sm text-sm text-muted-foreground">No orders match your current search or status filter.</p>
            </div>
            <Button variant="outline" onClick={resetFilters} className="h-10 rounded-xl">Reset filters</Button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => (
              <div key={order.id} className="group overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg">
                <div className="flex flex-col gap-5 p-4 sm:p-5 lg:flex-row lg:items-center">
                  {/* Thumb */}
                  <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-2xl bg-muted lg:h-28 lg:w-40">
                    {order.serviceImage ? (
                      <Image src={order.serviceImage} alt={order.serviceTitle} fill sizes="(max-width:1024px) 100vw, 160px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-primary"><Briefcase className="h-8 w-8" /></div>
                    )}
                    {order.category && <span className="absolute left-2.5 top-2.5 rounded-full bg-background/90 px-2.5 py-0.5 text-xs font-semibold text-foreground backdrop-blur">{order.category}</span>}
                  </div>

                  {/* Info */}
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-foreground">#{order.orderNumber.replace(/^ORD-/, "")}</span>
                      <StatusChip status={order.status} />
                    </div>
                    <Link href={`/provider/p_orders/${order.id}`} className="block truncate text-lg font-bold text-foreground transition-colors hover:text-primary" title={order.serviceTitle}>
                      {order.serviceTitle}
                    </Link>
                    <div className="grid gap-x-6 gap-y-1.5 text-sm text-muted-foreground sm:grid-cols-2">
                      <span className="flex items-center gap-2"><User className="h-4 w-4 shrink-0" /><span className="truncate font-medium text-foreground">{order.customer.name}</span></span>
                      {order.customer.phone && <span className="flex items-center gap-2"><Phone className="h-4 w-4 shrink-0" />{order.customer.phone}</span>}
                      {order.scheduledDate && (
                        <span className="flex flex-wrap items-center gap-x-2">
                          <Calendar className="h-4 w-4 shrink-0 text-primary" />{formatDate(order.scheduledDate, { weekday: "short", day: "numeric", month: "short" })}
                          {order.scheduledTimeSlot && <span className="flex items-center gap-1 text-xs"><Clock className="h-3.5 w-3.5" />{order.scheduledTimeSlot}</span>}
                        </span>
                      )}
                      {order.customer.address && <span className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0" /><span className="truncate">{order.customer.address}</span></span>}
                    </div>
                  </div>

                  {/* Price + actions */}
                  <div className="flex shrink-0 flex-col gap-3 border-t border-border/50 pt-4 lg:w-[270px] lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                    <div className="flex items-end justify-between">
                      <div>
                        <p className="text-xs font-medium text-muted-foreground">Service rate</p>
                        <p className="text-2xl font-extrabold tracking-tight text-foreground">${order.price.toFixed(2)}</p>
                      </div>
                      {order.paymentStatus && (
                        <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", order.paymentStatus === "PAID" ? "bg-emerald-500/10 text-emerald-600" : order.paymentStatus === "REFUNDED" ? "bg-muted text-muted-foreground" : "bg-amber-500/10 text-amber-600")}>
                          {order.paymentStatus === "PAID" ? "Paid" : order.paymentStatus === "REFUNDED" ? "Refunded" : "Payment due"}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <QuickActions order={order} />
                      <Button asChild variant="outline" size="sm" className="h-10 gap-1.5 rounded-xl px-3.5 text-sm">
                        <Link href={`/provider/p_orders/${order.id}`}><Eye className="h-4 w-4" />Details</Link>
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setSelectedId(order.id)} className="h-10 rounded-xl px-3 text-sm text-muted-foreground hover:text-foreground">
                        Status
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick manage dialog */}
      <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedId(null)}>
        <DialogContent className="rounded-2xl sm:max-w-lg">
          {selectedOrder && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2 text-lg font-bold">
                  Booking #{selectedOrder.orderNumber.replace(/^ORD-/, "")}
                  <StatusChip status={selectedOrder.status} />
                </DialogTitle>
                <DialogDescription className="text-sm">Booked on {formatDate(selectedOrder.bookingDate, { day: "numeric", month: "long", year: "numeric" })}</DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-sm">
                <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-muted/20 p-3.5">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Briefcase className="h-6 w-6" /></span>
                  <div className="min-w-0">
                    <h4 className="truncate font-bold text-foreground">{selectedOrder.serviceTitle}</h4>
                    <p className="line-clamp-1 text-xs text-muted-foreground">{selectedOrder.serviceDescription}</p>
                  </div>
                </div>

                <div className="space-y-2 rounded-2xl border border-border/60 bg-muted/20 p-3.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Customer</p>
                  <p className="flex items-center gap-2 font-semibold text-foreground"><User className="h-4 w-4 text-primary" />{selectedOrder.customer.name}</p>
                  {selectedOrder.customer.email && <a href={`mailto:${selectedOrder.customer.email}`} className="block text-primary hover:underline">{selectedOrder.customer.email}</a>}
                  {selectedOrder.customer.phone && <p className="text-muted-foreground">{selectedOrder.customer.phone}</p>}
                </div>

                <div className="flex justify-between rounded-2xl border border-border/60 p-3.5 text-base font-bold text-foreground">
                  <span>Total amount</span><span>${selectedOrder.price.toFixed(2)}</span>
                </div>

                <div className="space-y-2.5 rounded-2xl border border-border/60 bg-muted/30 p-3.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Update booking status</p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {([["PENDING", "Pending"], ["CONFIRMED", "Confirm"], ["COMPLETED", "Complete"], ["CANCELLED", "Cancel"]] as const).map(([st, label]) => (
                      <Button key={st} size="sm" disabled={isUpdating} variant={selectedOrder.status === st ? (st === "CANCELLED" ? "destructive" : "default") : "outline"} onClick={() => setStatus(selectedOrder.id, st)} className="h-10 rounded-xl text-sm">
                        {label}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>

              <DialogFooter className="flex-row items-center justify-between gap-2 sm:justify-between">
                <Button variant="outline" onClick={() => setSelectedId(null)} className="h-10 rounded-xl">Close</Button>
                <Button asChild className="h-10 rounded-xl"><Link href={`/provider/p_orders/${selectedOrder.id}`}>Full order page →</Link></Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

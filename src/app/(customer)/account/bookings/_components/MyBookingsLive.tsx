"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CalendarClock, CalendarDays, Clock, Eye, Info, MapPin, MessageCircle, MoreVertical, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AccountPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { useMyOrders, useRescheduleAllowed } from "@/features/orders/hooks";
import { addressLine, canModify, sumCounts } from "@/features/orders/adapter";
import type { ApiOrder, ApiOrderStatus, OrderSort } from "@/features/orders/api";
import { cn } from "@/lib/utils";
import { CancelDialogLive } from "../../_components/live/CancelDialogLive";
import { RescheduleDialogLive } from "../../_components/live/RescheduleDialogLive";
import { canPayOrder } from "@/features/payments/adapter";
import { OrderPayChip, PayNowButton } from "../../_components/live/PaymentBits";
import { USE_BACKEND_PAYMENTS } from "@/lib/flags";
import { ErrorBox, ListSkeleton, LiveStatusBadge, Pager, useDebounced } from "../../_components/live/OrderBits";

const TABS: { key: string; label: string; statuses: ApiOrderStatus[]; sort: OrderSort }[] = [
  { key: "upcoming", label: "Upcoming", statuses: ["CONFIRMED", "IN_PROGRESS"], sort: "scheduled_asc" },
  { key: "pending", label: "Pending", statuses: ["PENDING"], sort: "scheduled_asc" },
  { key: "past", label: "Past", statuses: ["COMPLETED", "NO_SHOW"], sort: "scheduled_desc" },
  { key: "cancelled", label: "Cancelled", statuses: ["CANCELLED"], sort: "scheduled_desc" },
];
const LIMIT = 8;

function BookingActionsMenu({
  order,
  canReschedule,
  editable,
  onReschedule,
  onCancel,
}: {
  order: ApiOrder;
  canReschedule: boolean;
  editable: boolean;
  onReschedule: () => void;
  onCancel: () => void;
}) {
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
        aria-label="More booking options"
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
            href={`/account/bookings/${order.id}`}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
          >
            <Eye className="h-3.5 w-3.5 text-muted-foreground" />
            View details
          </Link>
          <Link
            href={`/account/messages?provider=${order.provider.id}`}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted"
          >
            <MessageCircle className="h-3.5 w-3.5 text-muted-foreground" />
            Message provider
          </Link>
          {canReschedule && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onReschedule();
              }}
              className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-foreground transition-colors hover:bg-muted"
            >
              <CalendarClock className="h-3.5 w-3.5 text-muted-foreground" />
              Reschedule
            </button>
          )}
          {editable && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onCancel();
              }}
              className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium text-destructive transition-colors hover:bg-destructive/10"
            >
              <XCircle className="h-3.5 w-3.5" />
              Cancel booking
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function MyBookingsLive() {
  const [tabKey, setTabKey] = useState("upcoming");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [resched, setResched] = useState<ApiOrder | null>(null);
  const [cancel, setCancel] = useState<ApiOrder | null>(null);
  const rs = useRescheduleAllowed();
  const search = useDebounced(q.trim());
  const tab = TABS.find((t) => t.key === tabKey)!;
  useEffect(() => setPage(1), [tabKey, search]);

  const query = useMyOrders({ page, limit: LIMIT, sort: tab.sort, search: search || undefined, status: tab.statuses.join(",") });
  const counts = query.data?.meta.counts;
  const list = query.data?.items ?? [];

  return (
    <AccountPage>
      <PageHeader title="My Bookings" description="Your appointments at a glance — dates, times and where." actions={<Button asChild variant="outline"><Link href="/account/calendar"><CalendarDays />Calendar view</Link></Button>} />

      <div className="flex items-start gap-2.5 rounded-xl border border-border/80 bg-muted/35 p-3.5 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <span>Bookings are the schedule view of your orders — they&apos;re the same record, so changes here also update <Link href="/account/my-orders" className="font-semibold text-foreground underline">My Orders</Link>.</span>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-1 overflow-x-auto rounded-xl border border-border/80 bg-card p-1 sm:w-fit">
          {TABS.map((t) => (
            <button key={t.key} onClick={() => setTabKey(t.key)} className={cn("flex shrink-0 items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors", tabKey === t.key ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900" : "text-muted-foreground hover:text-foreground")}>
              {t.label}<span className={cn("rounded-full px-1.5 text-[10px]", tabKey === t.key ? "bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-900" : "bg-muted")}>{counts ? sumCounts(counts, t.statuses) : "–"}</span>
            </button>
          ))}
        </div>
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search booking, service, provider" className="lg:w-72" />
      </div>

      {query.isLoading ? <ListSkeleton rows={4} /> : query.isError ? (
        <ErrorBox message={query.error.message} onRetry={() => query.refetch()} retrying={query.isFetching} />
      ) : list.length === 0 ? (
        <EmptyState icon={CalendarDays} title={`No ${tab.label.toLowerCase()} bookings`} description={search ? "Nothing matches your search." : "When you book a service it will appear here."} action={<Button asChild><Link href="/services">Book a service</Link></Button>} />
      ) : (
        <div className={cn("space-y-3 transition-opacity", query.isFetching && "opacity-60")}>
          {list.map((o) => {
            const d = o.date ? new Date(`${o.date}T00:00:00`) : null;
            const editable = canModify(o);
            return (
              <div key={o.id} className="grid grid-cols-1 gap-3.5 rounded-xl border border-border/80 bg-card p-4 transition-colors hover:border-border md:grid-cols-[1fr_auto_1fr] md:items-center md:gap-4 md:px-5 md:py-4">
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className={cn("flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-lg", o.status === "CANCELLED" ? "bg-muted text-muted-foreground" : "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900")}>
                    {d ? <><span className="text-[10px] font-bold tracking-wider opacity-75">{d.toLocaleDateString("en-US", { month: "short" }).toUpperCase()}</span><span className="text-2xl font-bold leading-none">{d.getDate()}</span><span className="text-[10px] opacity-75">{d.toLocaleDateString("en-US", { weekday: "short" })}</span></> : <CalendarDays className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><h3 className="truncate text-sm font-semibold">{o.service.title}</h3><LiveStatusBadge status={o.status} /><OrderPayChip order={o} />{o.pendingReschedule && <span className="text-[10px] font-medium text-amber-600">Reschedule pending</span>}</div>
                    <p className="mt-0.5 text-xs text-muted-foreground">with {o.provider.name} · {o.number}</p>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{o.slot ?? "—"}</span>
                      {o.address && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{addressLine(o.address)}</span>}
                    </div>
                  </div>
                </div>
                <div className="flex justify-center">
                  {USE_BACKEND_PAYMENTS && canPayOrder(o) && (
                    <div className="w-full text-center md:w-56">
                      <PayNowButton order={o} size="sm" className="w-full" />
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 items-center justify-end gap-2">
                  <Button asChild size="sm" variant="outline" className="h-9 rounded-lg px-3.5 text-xs font-semibold">
                    <Link href={`/account/bookings/${o.id}`}>View details</Link>
                  </Button>
                  <BookingActionsMenu
                    order={o}
                    editable={editable}
                    canReschedule={editable && !o.pendingReschedule && rs.allowed}
                    onReschedule={() => setResched(o)}
                    onCancel={() => setCancel(o)}
                  />
                </div>
              </div>
            );
          })}
          <Pager page={query.data!.meta.page} totalPages={query.data!.meta.totalPages} onPage={setPage} disabled={query.isFetching} />
        </div>
      )}
      <RescheduleDialogLive order={resched} open={!!resched} onOpenChange={(v) => !v && setResched(null)} onForbidden={rs.disable} />
      <CancelDialogLive order={cancel} open={!!cancel} onOpenChange={(v) => !v && setCancel(null)} />
    </AccountPage>
  );
}

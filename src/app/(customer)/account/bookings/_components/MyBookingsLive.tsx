"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, Clock, Info, MapPin, MessageCircle } from "lucide-react";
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

      <div className="flex items-start gap-2 rounded-xl border border-blue-500/20 bg-blue-500/5 p-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        Bookings are the schedule view of your orders — they&apos;re the same record, so changes here also update <Link href="/account/my-orders" className="font-semibold text-foreground underline">My Orders</Link>.
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1 sm:w-fit">
          {TABS.map((t) => (
            <button key={t.key} onClick={() => setTabKey(t.key)} className={cn("flex shrink-0 items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors", tabKey === t.key ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              {t.label}<span className={cn("rounded-full px-1.5 text-[10px]", tabKey === t.key ? "bg-primary-foreground/20" : "bg-muted")}>{counts ? sumCounts(counts, t.statuses) : "–"}</span>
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
              <div key={o.id} className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md sm:flex-row sm:items-center sm:p-5">
                <div className={cn("flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl", o.status === "CANCELLED" ? "bg-muted text-muted-foreground" : "bg-primary text-primary-foreground")}>
                  {d ? <><span className="text-[11px] font-bold tracking-wider opacity-70">{d.toLocaleDateString("en-US", { month: "short" }).toUpperCase()}</span><span className="text-3xl font-bold leading-none">{d.getDate()}</span><span className="text-[10px] opacity-70">{d.toLocaleDateString("en-US", { weekday: "short" })}</span></> : <CalendarDays className="h-6 w-6" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><h3 className="truncate text-sm font-semibold">{o.service.title}</h3><LiveStatusBadge status={o.status} /><OrderPayChip order={o} />{o.pendingReschedule && <span className="text-[10px] font-medium text-amber-600">Reschedule pending</span>}</div>
                  <p className="mt-0.5 text-xs text-muted-foreground">with {o.provider.name} · {o.number}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{o.slot ?? "—"}</span>
                    {o.address && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{addressLine(o.address)}</span>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 sm:w-44 sm:flex-col">
                  {USE_BACKEND_PAYMENTS && <PayNowButton order={o} />}
                  <Button asChild size="sm" variant={USE_BACKEND_PAYMENTS && canPayOrder(o) ? "outline" : "default"}><Link href={`/account/bookings/${o.id}`}>View details</Link></Button>
                  <div className="flex gap-2">
                    {editable && !o.pendingReschedule && rs.allowed && <Button size="sm" variant="outline" onClick={() => setResched(o)}>Reschedule</Button>}
                    {editable && <Button size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={() => setCancel(o)}>Cancel</Button>}
                    {!editable && <Button asChild size="sm" variant="outline"><Link href={`/account/messages?provider=${o.provider.id}`}><MessageCircle />Message</Link></Button>}
                  </div>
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

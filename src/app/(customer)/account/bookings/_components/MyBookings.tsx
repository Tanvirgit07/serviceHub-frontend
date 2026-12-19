"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Clock, Info, MapPin, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AccountPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { OrderStatusBadge } from "@/components/customer/StatusBadge";
import { getStoredOrders, type OrderItem } from "@/data/ordersData";
import { RescheduleDialog } from "../../_components/RescheduleDialog";
import { CancelDialog } from "../../_components/CancelDialog";
import { byScheduleAsc, monthDay } from "../../_components/orderHelpers";
import { cn } from "@/lib/utils";

const TABS = ["Upcoming", "Pending", "Past", "Cancelled"] as const;
type Tab = (typeof TABS)[number];

const match = (o: OrderItem, t: Tab) =>
  t === "Upcoming" ? o.status === "CONFIRMED" : t === "Pending" ? o.status === "PENDING" : t === "Past" ? o.status === "COMPLETED" : o.status === "CANCELLED";

export default function MyBookings() {
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [tab, setTab] = useState<Tab>("Upcoming");
  const [resched, setResched] = useState<OrderItem | null>(null);
  const [cancel, setCancel] = useState<OrderItem | null>(null);
  const load = () => setOrders(getStoredOrders());
  useEffect(load, []);

  const list = useMemo(() => orders.filter((o) => match(o, tab)).sort((a, b) => (tab === "Past" ? -byScheduleAsc(a, b) : byScheduleAsc(a, b))), [orders, tab]);

  return (
    <AccountPage>
      <PageHeader title="My Bookings" description="Your appointments at a glance — dates, times and where."
        actions={<Button asChild variant="outline"><Link href="/account/calendar"><CalendarDays />Calendar view</Link></Button>} />

      <div className="flex items-start gap-2 rounded-xl border border-blue-500/20 bg-blue-500/5 p-3 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        Bookings are the schedule view of your orders — they&apos;re the same record, so changes here also update <Link href="/account/my-orders" className="font-semibold text-foreground underline">My Orders</Link>.
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1 sm:w-fit">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cn("flex shrink-0 items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors", tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
            {t}<span className={cn("rounded-full px-1.5 text-[10px]", tab === t ? "bg-primary-foreground/20" : "bg-muted")}>{orders.filter((o) => match(o, t)).length}</span>
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <EmptyState icon={CalendarDays} title={`No ${tab.toLowerCase()} bookings`} description="When you book a service it will appear here." action={<Button asChild><Link href="/services">Book a service</Link></Button>} />
      ) : (
        <div className="space-y-3">
          {list.map((o) => {
            const d = monthDay(o.scheduledDate);
            const editable = o.status === "PENDING" || o.status === "CONFIRMED";
            return (
              <div key={o.id} className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-slate-400 dark:hover:border-slate-600 sm:flex-row sm:items-center sm:p-5">
                <div className={cn("flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-xl", o.status === "CANCELLED" ? "bg-muted text-muted-foreground" : "bg-primary text-primary-foreground")}>
                  <span className="text-[11px] font-bold tracking-wider opacity-70">{d.month}</span>
                  <span className="text-3xl font-bold leading-none">{d.day}</span>
                  <span className="text-[10px] opacity-70">{d.weekday}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><h3 className="truncate text-sm font-semibold">{o.serviceTitle}</h3><OrderStatusBadge status={o.status} /></div>
                  <p className="mt-0.5 text-xs text-muted-foreground">with {o.provider.name} · {o.orderNumber}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{o.scheduledTimeSlot}</span>
                    <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{o.customer.address}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 sm:w-44 sm:flex-col">
                  <Button asChild size="sm"><Link href={`/account/bookings/${o.id}`}>View details</Link></Button>
                  <div className="flex gap-2">
                    {editable && <Button size="sm" variant="outline" onClick={() => setResched(o)}>Reschedule</Button>}
                    {editable && <Button size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={() => setCancel(o)}>Cancel</Button>}
                    {!editable && <Button asChild size="sm" variant="outline"><Link href="/account/messages"><MessageCircle />Message</Link></Button>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <RescheduleDialog order={resched} open={!!resched} onOpenChange={(v) => !v && setResched(null)} onDone={load} />
      <CancelDialog order={cancel} open={!!cancel} onOpenChange={(v) => !v && setCancel(null)} onDone={load} />
    </AccountPage>
  );
}

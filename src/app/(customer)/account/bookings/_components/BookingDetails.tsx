"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Ban, CalendarPlus, CalendarClock, Clock, FileText, MapPin, MessageCircle, Navigation, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardPage } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { OrderStatusBadge } from "@/components/customer/StatusBadge";
import { getStoredOrderById, type OrderItem } from "@/data/ordersData";
import { formatDate } from "@/data/customerData";
import { RescheduleDialog } from "../../_components/RescheduleDialog";
import { CancelDialog } from "../../_components/CancelDialog";
import { downloadIcs, monthDay } from "../../_components/orderHelpers";

export default function BookingDetails({ bookingId }: { bookingId: string }) {
  const [o, setO] = useState<OrderItem | null | undefined>(undefined);
  const [resched, setResched] = useState(false);
  const [cancel, setCancel] = useState(false);
  const load = () => setO(getStoredOrderById(bookingId) ?? null);
  useEffect(load, [bookingId]);

  if (o === undefined) return <DashboardPage><div className="h-96 animate-pulse rounded-2xl bg-muted" /></DashboardPage>;
  if (o === null) return <DashboardPage><EmptyState icon={FileText} title="Booking not found" action={<Button asChild><Link href="/account/bookings">Back to bookings</Link></Button>} /></DashboardPage>;

  const editable = o.status === "PENDING" || o.status === "CONFIRMED";
  const d = monthDay(o.scheduledDate);

  return (
    <DashboardPage>
      <Link href="/account/bookings" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" />Back to bookings</Link>

      <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <div className="flex flex-col gap-5 bg-gradient-to-br from-zinc-900 to-zinc-800 p-6 text-white sm:flex-row sm:items-center sm:p-8">
          <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-2xl bg-white text-zinc-900">
            <span className="text-xs font-bold tracking-wider text-emerald-600">{d.month}</span><span className="text-4xl font-bold leading-none">{d.day}</span><span className="text-[11px] text-zinc-500">{d.weekday}</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><OrderStatusBadge status={o.status} /><span className="text-xs text-white/60">{o.orderNumber}</span></div>
            <h1 className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">{o.serviceTitle}</h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-white/70"><Clock className="h-3.5 w-3.5" />{formatDate(o.scheduledDate, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · {o.scheduledTimeSlot}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="text-sm font-semibold">Service location</h2>
            <div className="relative mt-3 h-44 overflow-hidden rounded-xl bg-muted [background-image:linear-gradient(hsl(var(--border))_1px,transparent_1px),linear-gradient(90deg,hsl(var(--border))_1px,transparent_1px)] [background-size:28px_28px]">
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg ring-8 ring-primary/10"><MapPin className="h-5 w-5" /></span>
              </div>
              <span className="absolute bottom-2 right-2 rounded-md bg-background/90 px-2 py-1 text-[10px] text-muted-foreground">Map preview (demo)</span>
            </div>
            <p className="mt-3 flex items-start gap-2 text-sm"><Navigation className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />{o.customer.address}</p>
            {o.customer.notes && <p className="mt-2 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">Note: {o.customer.notes}</p>}
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="text-sm font-semibold">Provider</h2>
            <div className="mt-3 flex items-center gap-3">
              <div className="relative h-12 w-12 overflow-hidden rounded-full bg-muted"><Image src={o.provider.avatar} alt="" fill sizes="48px" className="object-cover" /></div>
              <div><Link href={`/providers/${o.provider.id}`} className="text-sm font-semibold hover:underline">{o.provider.name}</Link><p className="flex items-center gap-1 text-xs text-muted-foreground"><Star className="h-3 w-3 fill-amber-400 text-amber-400" />{o.provider.rating.toFixed(1)} · {o.provider.phone}</p></div>
            </div>
            <Button asChild variant="outline" className="mt-4 w-full"><Link href="/account/messages"><MessageCircle />Message provider</Link></Button>
          </section>

          <section className="space-y-2 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="mb-1 text-sm font-semibold">Manage booking</h2>
            <Button variant="outline" className="w-full justify-start" onClick={() => downloadIcs(o)}><CalendarPlus />Add to calendar</Button>
            {editable && <Button variant="outline" className="w-full justify-start" onClick={() => setResched(true)}><CalendarClock />Reschedule</Button>}
            {editable && <Button variant="outline" className="w-full justify-start text-destructive hover:text-destructive" onClick={() => setCancel(true)}><Ban />Cancel booking</Button>}
            <Button asChild className="w-full justify-start"><Link href={`/account/my-orders/${o.id}`}><FileText />View order details</Link></Button>
          </section>
        </div>
      </div>
      <RescheduleDialog order={o} open={resched} onOpenChange={setResched} onDone={load} />
      <CancelDialog order={o} open={cancel} onOpenChange={setCancel} onDone={load} />
    </DashboardPage>
  );
}

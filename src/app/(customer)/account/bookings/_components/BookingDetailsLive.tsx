"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Ban, CalendarClock, CalendarPlus, Clock, FileText, MapPin, MessageCircle, Navigation, Phone, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AccountPage } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { formatDate } from "@/data/customerData";
import { useMyOrder, useRescheduleAllowed } from "@/features/orders/hooks";
import { addressLine, canModify, downloadOrderIcs } from "@/features/orders/adapter";
import { statusOf } from "@/features/orders/api";
import { CancelDialogLive } from "../../_components/live/CancelDialogLive";
import { RescheduleDialogLive } from "../../_components/live/RescheduleDialogLive";
import { OrderPayChip, PayNowButton } from "../../_components/live/PaymentBits";
import { USE_BACKEND_PAYMENTS } from "@/lib/flags";
import { ErrorBox, LiveStatusBadge, PendingRescheduleNote, Thumb } from "../../_components/live/OrderBits";

export default function BookingDetailsLive({ bookingId }: { bookingId: string }) {
  const q = useMyOrder(bookingId);
  const rs = useRescheduleAllowed();
  const [resched, setResched] = useState(false);
  const [cancel, setCancel] = useState(false);

  if (q.isLoading) return <AccountPage><Skeleton className="h-8 w-48" /><Skeleton className="h-96 w-full rounded-2xl" /></AccountPage>;
  if (q.isError) {
    if (statusOf(q.error) === 404) return <AccountPage><EmptyState icon={FileText} title="Booking not found" action={<Button asChild><Link href="/account/bookings">Back to bookings</Link></Button>} /></AccountPage>;
    return <AccountPage><ErrorBox message={q.error.message} onRetry={() => q.refetch()} retrying={q.isFetching} /></AccountPage>;
  }
  const o = q.data!;
  const editable = canModify(o);
  const d = o.date ? new Date(`${o.date}T00:00:00`) : null;

  return (
    <AccountPage>
      <Link href="/account/bookings" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" />Back to bookings</Link>

      <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm">
        <div className="flex flex-col gap-5 bg-gradient-to-br from-zinc-900 to-zinc-800 p-6 text-white sm:flex-row sm:items-center sm:p-8">
          {d && (
            <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-2xl bg-white text-zinc-900">
              <span className="text-xs font-bold tracking-wider text-emerald-600">{d.toLocaleDateString("en-US", { month: "short" }).toUpperCase()}</span><span className="text-4xl font-bold leading-none">{d.getDate()}</span><span className="text-[11px] text-zinc-500">{d.toLocaleDateString("en-US", { weekday: "short" })}</span>
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2"><LiveStatusBadge status={o.status} /><OrderPayChip order={o} /><span className="text-xs text-white/60">{o.number}</span></div>
            <h1 className="mt-2 text-xl font-bold tracking-tight sm:text-2xl">{o.service.title}</h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-white/70"><Clock className="h-3.5 w-3.5" />{o.date ? formatDate(o.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "—"} · {o.slot ?? "—"}</p>
          </div>
        </div>
      </div>

      {o.pendingReschedule && <PendingRescheduleNote r={o.pendingReschedule} />}
      {o.status === "CANCELLED" && <p className="rounded-xl bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-400">This booking was cancelled{o.cancelReason ? ` — ${o.cancelReason}` : ""}.{o.lateCancellation ? " It was marked as a late cancellation." : ""}</p>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="text-sm font-semibold">Service location</h2>
            {o.address ? <p className="mt-3 flex items-start gap-2 text-sm"><Navigation className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" /><span><span className="font-medium">{o.address.label}</span> · {addressLine(o.address)}</span></p> : <p className="mt-3 text-sm text-muted-foreground">No address on this booking.</p>}
            {o.notes && <p className="mt-3 whitespace-pre-wrap break-words rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground">Note: {o.notes}</p>}
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="text-sm font-semibold">Provider</h2>
            <div className="mt-3 flex items-center gap-3">
              <Thumb src={o.provider.logoUrl} size={48} />
              <div className="min-w-0"><Link href={`/providers/${o.provider.id}`} className="block truncate text-sm font-semibold hover:underline">{o.provider.name}</Link>{o.provider.city && <p className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3" />{o.provider.city}</p>}</div>
            </div>
            {o.provider.phone && <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><Phone className="h-3.5 w-3.5" /><a href={`tel:${o.provider.phone}`} className="hover:underline">{o.provider.phone}</a></p>}
            {o.assignedStaff ? (
              <div className="mt-3 rounded-xl border border-primary/20 bg-primary/5 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Who&apos;s coming</p>
                <div className="mt-1.5 flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                    <UserRound className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-foreground">{o.assignedStaff.name}</p>
                    <p className="text-[11px] text-muted-foreground">{o.assignedStaff.role || "Assigned specialist"}</p>
                  </div>
                </div>
                {o.assignedStaff.phone && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <Phone className="h-3.5 w-3.5 text-primary" />
                    <a href={`tel:${o.assignedStaff.phone}`} className="hover:underline">{o.assignedStaff.phone}</a>
                  </p>
                )}
              </div>
            ) : o.status === "CONFIRMED" || o.status === "IN_PROGRESS" ? (
              <p className="mt-3 rounded-lg bg-muted/60 p-2.5 text-xs text-muted-foreground">
                {o.provider.businessType === "COMPANY"
                  ? "A technician will be assigned by the provider before the job starts."
                  : "Service will be handled directly by the provider."}
              </p>
            ) : null}
            <Button asChild variant="outline" className="mt-4 w-full"><Link href={`/account/messages?provider=${o.provider.id}`}><MessageCircle />Message provider</Link></Button>
          </section>

          <section className="space-y-2 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="mb-1 text-sm font-semibold">Manage booking</h2>
            {editable && o.scheduledAt && <Button variant="outline" className="w-full justify-start" onClick={() => downloadOrderIcs(o)}><CalendarPlus />Add to calendar</Button>}
            {editable && !o.pendingReschedule && rs.allowed && <Button variant="outline" className="w-full justify-start" onClick={() => setResched(true)}><CalendarClock />Reschedule</Button>}
            {editable && <Button variant="outline" className="w-full justify-start text-destructive hover:text-destructive" onClick={() => setCancel(true)}><Ban />Cancel booking</Button>}
            {USE_BACKEND_PAYMENTS && <PayNowButton order={o} size="default" className="w-full justify-start" />}
            <Button asChild className="w-full justify-start"><Link href={`/account/my-orders/${o.id}`}><FileText />View order details</Link></Button>
          </section>
        </div>
      </div>
      <RescheduleDialogLive order={o} open={resched} onOpenChange={setResched} onForbidden={rs.disable} />
      <CancelDialogLive order={o} open={cancel} onOpenChange={setCancel} />
    </AccountPage>
  );
}

"use client";

import { USE_BACKEND_SUPPORT } from "@/lib/flags";
import DisputeDialog from "@/components/support/DisputeDialog";
import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Ban, Banknote, Calendar, CalendarClock, CalendarPlus, Clock, FileText, LifeBuoy, MapPin, MessageCircle, Phone, Star, UserRound, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AccountPage } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { formatCurrency } from "@/data/customerData";
import { useMyOrder, useRescheduleAllowed } from "@/features/orders/hooks";
import { STATUS_HINT, PAYMENT_LABEL, addressLine, canModify, downloadOrderIcs } from "@/features/orders/adapter";
import { statusOf, type ApiOrderDetail } from "@/features/orders/api";
import { cn } from "@/lib/utils";
import { OrderPayChip, PayNowButton } from "../../_components/live/PaymentBits";
import { USE_BACKEND_PAYMENTS } from "@/lib/flags";
import { OrderPaymentPanel } from "../../_components/live/PaymentBits";
import { CancelDialogLive } from "../../_components/live/CancelDialogLive";
import { RescheduleDialogLive } from "../../_components/live/RescheduleDialogLive";
import { ErrorBox, LiveStatusBadge, PendingRescheduleNote, Thumb, shortDate } from "../../_components/live/OrderBits";

const EVENT_DOT: Record<string, string> = {
  confirmed: "bg-blue-500", started: "bg-blue-500", completed: "bg-emerald-500", auto_completed: "bg-emerald-500", rescheduled: "bg-emerald-500",
  cancelled: "bg-rose-500", declined: "bg-rose-500", expired: "bg-rose-500", no_show: "bg-rose-500", reschedule_rejected: "bg-rose-500",
  reschedule_requested: "bg-amber-500", created: "bg-amber-500",
};

export default function OrderDetailsLive({ orderId }: { orderId: string }) {
  const q = useMyOrder(orderId);
  const rs = useRescheduleAllowed();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reschedOpen, setReschedOpen] = useState(false);
  const [disputeOpen, setDisputeOpen] = useState(false);

  if (q.isLoading) return <AccountPage><Skeleton className="h-8 w-48" /><Skeleton className="h-96 w-full rounded-2xl" /></AccountPage>;
  if (q.isError) {
    if (statusOf(q.error) === 404) return <AccountPage><EmptyState icon={FileText} title="Order not found" description="This order doesn't exist or isn't yours." action={<Button asChild><Link href="/account/my-orders">Back to orders</Link></Button>} /></AccountPage>;
    return <AccountPage><ErrorBox message={q.error.message} onRetry={() => q.refetch()} retrying={q.isFetching} /></AccountPage>;
  }
  const o = q.data as ApiOrderDetail;
  const modifiable = canModify(o);
  const canReschedule = modifiable && !o.pendingReschedule && rs.allowed;
  const events = (o.events ?? []).filter((e) => !e.internal);

  return (
    <AccountPage>
      <Link href="/account/my-orders" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" />Back to orders</Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold tracking-tight">{o.number}</h1><LiveStatusBadge status={o.status} /><OrderPayChip order={o} /></div>
          <p className="mt-1 text-sm text-muted-foreground">{o.status === "PENDING" ? "Waiting for the provider to accept" : STATUS_HINT[o.status]} · Placed {new Date(o.createdAt).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {USE_BACKEND_PAYMENTS && <PayNowButton order={o} size="default" />}
          {o.status === "COMPLETED" && <Button asChild variant="outline"><Link href={`/account/reviews?review=${o.number}`}><Star />Leave a review</Link></Button>}
        </div>
      </div>

      {o.pendingReschedule && <PendingRescheduleNote r={o.pendingReschedule} />}
      {o.completionCode && (
        <div className="flex flex-col gap-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"><Banknote className="h-5 w-5" /></span>
            <div className="text-sm">
              <p className="font-semibold">Cash payment: your completion code</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">Pay <span className="font-semibold text-foreground">{formatCurrency(o.total)}</span> in cash to the provider <span className="font-semibold text-foreground">after the work is done</span>, then tell them this code so they can close the job. Never share it before that — and never with anyone else.</p>
            </div>
          </div>
          <p className="select-all text-center text-4xl font-extrabold tracking-[0.35em] tabular-nums text-emerald-700 dark:text-emerald-400" aria-label={`Completion code ${o.completionCode.split("").join(" ")}`}>{o.completionCode}</p>
        </div>
      )}
      {o.status === "CANCELLED" && (
        <div className="flex items-start gap-3 rounded-xl bg-rose-500/10 p-4 text-rose-700 dark:text-rose-400">
          <Ban className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="text-sm">
            <p className="font-semibold">This order was cancelled{o.cancelledBy ? ` by ${o.cancelledBy === "CUSTOMER" ? "you" : o.cancelledBy.toLowerCase()}` : ""}</p>
            {o.cancelReason && <p className="mt-0.5 text-xs opacity-90">Reason: {o.cancelReason}</p>}
            {o.lateCancellation && <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold"><AlertTriangle className="h-3.5 w-3.5" />Marked as a late cancellation</p>}
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="flex gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <Thumb src={o.service.image} size={96} />
            <div className="min-w-0">
              {o.service.category && <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{o.service.category.name}</p>}
              <Link href={`/services/${o.service.id}`} className="mt-1 block text-lg font-semibold hover:underline">{o.service.title}</Link>
              <p className="mt-1 text-sm text-muted-foreground">by {o.provider.name}</p>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <h2 className="text-sm font-semibold">Schedule & location</h2>
              <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
                <li className="flex gap-2"><Calendar className="mt-0.5 h-4 w-4 shrink-0" /><span className="text-foreground">{shortDate(o.date)}</span></li>
                <li className="flex gap-2"><Clock className="mt-0.5 h-4 w-4 shrink-0" />{o.slot ?? "—"}</li>
                {o.address && <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /><span><span className="font-medium text-foreground">{o.address.label}</span><br />{addressLine(o.address)}</span></li>}
              </ul>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <h2 className="text-sm font-semibold">Your notes</h2>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">{o.notes || "No special instructions."}</p>
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="text-sm font-semibold">Timeline</h2>
            {events.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No activity yet.</p> : (
              <ol className="mt-4">
                {events.map((e, i) => (
                  <li key={e.id} className="relative flex gap-4 pb-5 last:pb-0">
                    {i < events.length - 1 && <span className="absolute left-[5px] top-4 h-full w-px bg-border" />}
                    <span className={cn("z-10 mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full ring-4 ring-card", EVENT_DOT[e.type] ?? "bg-muted-foreground")} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{e.title}</p>
                      {e.note && <p className="mt-0.5 whitespace-pre-wrap break-words text-xs text-muted-foreground">{e.note}</p>}
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{new Date(e.createdAt).toLocaleString("en-US", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}{e.actor?.name ? ` · ${e.actor.name}` : ""}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="text-sm font-semibold">Provider</h2>
            <div className="mt-3 flex items-center gap-3">
              <Thumb src={o.provider.logoUrl} size={48} />
              <div className="min-w-0"><Link href={`/providers/${o.provider.id}`} className="block truncate text-sm font-semibold hover:underline">{o.provider.name}</Link>{o.provider.city && <p className="text-xs text-muted-foreground">{o.provider.city}</p>}</div>
            </div>
            {o.provider.phone && <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><Phone className="h-3.5 w-3.5" /><a href={`tel:${o.provider.phone}`} className="hover:underline">{o.provider.phone}</a></p>}
            {o.assignedStaff ? (
              <div className="mt-3 rounded-xl border border-primary/20 bg-primary/5 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Who&apos;s coming</p>
                <div className="mt-1.5 flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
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

          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="text-sm font-semibold">Price summary</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Service price</dt><dd>{formatCurrency(o.amount)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Platform fee</dt><dd>{formatCurrency(o.platformFee)}</dd></div>
              {o.tax > 0 && <div className="flex justify-between"><dt className="text-muted-foreground">Tax</dt><dd>{formatCurrency(o.tax)}</dd></div>}
              {o.travelFee > 0 && <div className="flex justify-between"><dt className="text-muted-foreground">Travel fee</dt><dd>{formatCurrency(o.travelFee)}</dd></div>}
              <div className="flex justify-between border-t border-border pt-2 font-bold"><dt>Total</dt><dd>{formatCurrency(o.total)}</dd></div>
              {o.paymentMethod && <div className="flex justify-between text-xs"><dt className="text-muted-foreground">{o.paymentChannel || o.paymentStatus === "PAID" ? "Paid with" : "Preferred method"}</dt><dd>{o.paymentChannel || PAYMENT_LABEL[o.paymentMethod]}</dd></div>}
            </dl>
            {o.status !== "CANCELLED" && <p className="mt-3 text-[11px] text-muted-foreground">{USE_BACKEND_PAYMENTS ? (o.paymentStatus === "PAID" ? "Totals shown are what you paid." : "Totals are calculated by ServiceHub.") : "You pay after the provider confirms."}</p>}
          </section>

          {USE_BACKEND_PAYMENTS && <OrderPaymentPanel order={o} />}

          <section className="space-y-2 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="mb-1 text-sm font-semibold">Actions</h2>
            {o.scheduledAt && modifiable && <Button variant="outline" className="w-full justify-start" onClick={() => downloadOrderIcs(o)}><CalendarPlus />Add to calendar</Button>}
            {canReschedule && <Button variant="outline" className="w-full justify-start" onClick={() => setReschedOpen(true)}><CalendarClock />Reschedule</Button>}
            <Button asChild variant="outline" className="w-full justify-start"><Link href={`/account/support/new?order=${o.number}`}><LifeBuoy />Contact support</Link></Button>
            {USE_BACKEND_SUPPORT && o.status !== "PENDING" && <><Button variant="outline" className="w-full justify-start" onClick={() => setDisputeOpen(true)}><AlertTriangle />Report a problem</Button><DisputeDialog orderId={o.id} orderNumber={o.number} open={disputeOpen} onOpenChange={setDisputeOpen} disputeBase="/account/disputes" /></>}
            {modifiable && <Button variant="outline" className="w-full justify-start text-destructive hover:text-destructive" onClick={() => setCancelOpen(true)}><Ban />Cancel order</Button>}
            {modifiable && <p className="pt-1 text-[11px] leading-relaxed text-muted-foreground">Cancelling a confirmed booking inside the free-cancellation window is recorded as a late cancellation.</p>}
          </section>
        </div>
      </div>
      <CancelDialogLive order={o} open={cancelOpen} onOpenChange={setCancelOpen} />
      <RescheduleDialogLive order={o} open={reschedOpen} onOpenChange={setReschedOpen} onForbidden={rs.disable} />
    </AccountPage>
  );
}

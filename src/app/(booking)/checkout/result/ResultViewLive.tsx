"use client";

import React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, ArrowRight, BellRing, CalendarCheck2, Check, Clock, CreditCard, HeartHandshake, Hourglass, LifeBuoy, RefreshCw, Smartphone, Star, Wallet, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingStepper } from "@/components/customer/BookingStepper";
import { formatCurrency } from "@/data/customerData";
import { useMyOrder } from "@/features/orders/hooks";
import { PAYMENT_LABEL, addressLine } from "@/features/orders/adapter";
import { statusOf } from "@/features/payments/api";
import { checkoutHref, paidWithText } from "@/features/payments/adapter";
import { useMyPayment } from "@/features/payments/hooks";
import { ReceiptButton, fmtDateTime } from "@/app/(customer)/account/_components/live/PaymentBits";
import { Thumb } from "@/app/(customer)/account/_components/live/OrderBits";
import { cn } from "@/lib/utils";

const METHOD_ICON = { CARD: CreditCard, BKASH: Smartphone, NAGAD: Smartphone, CASH: Wallet };
type View = "success" | "failed" | "pending" | "cash";

export default function ResultViewLive() {
  const paymentId = useSearchParams().get("payment") ?? "";
  const q = useMyPayment(paymentId);
  const p = q.data;
  const orderQ = useMyOrder(p?.order.id ?? "");
  const order = orderQ.data;

  if (q.isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-10 w-full" />
        <div className="mt-8 grid gap-6 lg:grid-cols-12"><Skeleton className="h-96 rounded-2xl lg:col-span-7" /><Skeleton className="h-96 rounded-2xl lg:col-span-5" /></div>
      </div>
    );
  }
  if (q.isError || !p) {
    const missing = !paymentId || statusOf(q.error) === 404;
    return (
      <div className="container mx-auto px-4 py-24 text-center sm:px-6 lg:px-8">
        <AlertTriangle className="mx-auto h-8 w-8 text-amber-500" />
        <h1 className="mt-3 text-2xl font-bold">{missing ? "Payment not found" : "We couldn't load this payment"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{missing ? "That payment doesn't exist or isn't yours." : q.error?.message}</p>
        <div className="mt-6 flex justify-center gap-2">
          {!missing && <Button variant="outline" className="gap-2" onClick={() => q.refetch()} disabled={q.isFetching}><RefreshCw className="h-4 w-4" />Try again</Button>}
          <Button asChild><Link href="/account/payments">My payments</Link></Button>
        </div>
      </div>
    );
  }

  const isCash = p.method === "CASH";
  const view: View = p.status === "FAILED" ? "failed" : p.status === "PENDING" ? (isCash ? "cash" : "pending") : "success";
  const refunded = p.status === "REFUNDED" || p.status === "PARTIALLY_REFUNDED";
  const cfg = {
    success: { icon: Check, ring: "bg-emerald-500/10 ring-emerald-500/20", dot: "bg-emerald-500 shadow-emerald-500/40", chip: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400", chipText: refunded ? (p.status === "REFUNDED" ? "Refunded" : "Partly refunded") : "Paid", title: "Payment successful", text: "Thank you! Your payment has been received and your booking is secured." },
    failed: { icon: X, ring: "bg-rose-500/10 ring-rose-500/20", dot: "bg-rose-500 shadow-rose-500/40", chip: "bg-rose-500/10 text-rose-700 dark:text-rose-400", chipText: "Failed", title: "Payment failed", text: "We couldn't process your payment. You were not charged." },
    pending: { icon: Hourglass, ring: "bg-amber-500/10 ring-amber-500/20", dot: "bg-amber-500 shadow-amber-500/40", chip: "bg-amber-500/10 text-amber-700 dark:text-amber-400", chipText: "Verifying", title: "Payment is being verified", text: "The gateway hasn't confirmed this payment yet. This can take a few minutes — don't pay again, you'd risk paying twice." },
    cash: { icon: Wallet, ring: "bg-amber-500/10 ring-amber-500/20", dot: "bg-amber-500 shadow-amber-500/40", chip: "bg-amber-500/10 text-amber-700 dark:text-amber-400", chipText: "Pay on service", title: "Cash payment selected", text: "Pay the provider in cash when the service is done. Your booking stays reserved." },
  }[view];
  const Icon = cfg.icon;
  const MethodIcon = METHOD_ICON[p.method];
  const detailsHref = `/account/my-orders/${p.order.id}`;

  const steps = view === "success"
    ? [
        { icon: BellRing, title: "Provider is notified", text: `${p.provider.name} has your booking.` },
        { icon: CalendarCheck2, title: "Be ready on time", text: p.order.slot ? `Your pro arrives ${p.order.slot}.` : "Check the schedule on your order." },
        { icon: Star, title: "Rate your experience", text: "Leave a review once the job is done." },
      ]
    : view === "failed"
    ? [
        { icon: CreditCard, title: "Try again", text: "A retry starts a fresh payment — the failed one was never charged." },
        { icon: Smartphone, title: "Use another method", text: "Switch to another method at checkout." },
        { icon: LifeBuoy, title: "Still stuck?", text: "Our support team can help right away." },
      ]
    : [
        { icon: Hourglass, title: view === "cash" ? "Booking reserved" : "Verification in progress", text: view === "cash" ? "Nothing to pay online today." : "Press “Check again” in a few minutes." },
        { icon: BellRing, title: "Track it here", text: "This page always shows the latest status from our servers." },
        { icon: HeartHandshake, title: "Follow your order", text: "Every update is on your order page." },
      ];

  return (
    <div className="container mx-auto px-4 pb-14 pt-8 sm:px-6 lg:px-8">
      <BookingStepper current={3} />
      <div className="mt-8 grid items-stretch gap-6 lg:grid-cols-12">
        <section className="flex flex-col rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8 lg:col-span-7">
          <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:gap-6 sm:text-left">
            <div className={cn("flex h-24 w-24 shrink-0 animate-in zoom-in-50 items-center justify-center rounded-full ring-8 duration-500", cfg.ring)}>
              <div className={cn("flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg", cfg.dot)}><Icon className="h-8 w-8" strokeWidth={2.5} /></div>
            </div>
            <div className="mt-5 sm:mt-0" aria-live="polite">
              <span className={cn("inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider", cfg.chip)}>{cfg.chipText}</span>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{cfg.title}</h1>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{cfg.text}</p>
            </div>
          </div>

          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><CalendarCheck2 className="h-5 w-5" /></span>
              <div><p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Scheduled</p><p className="text-sm font-bold">{p.order.scheduledAt ? new Date(p.order.scheduledAt).toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "—"}</p></div>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><Clock className="h-5 w-5" /></span>
              <div><p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Time slot</p><p className="text-sm font-bold">{p.order.slot ?? "—"}</p></div>
            </div>
          </div>

          {view === "failed" && (
            <p className="mt-4 rounded-xl border border-rose-500/20 bg-rose-500/5 p-4 text-xs leading-relaxed text-muted-foreground">
              <span className="font-semibold text-foreground">Reason: </span>{p.failureReason || "The payment was declined."} You were not charged.
            </p>
          )}
          {view === "success" && refunded && (
            <p className="mt-4 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 text-xs text-muted-foreground">{formatCurrency(p.refundedAmount)} of this payment has been refunded. See the payment details for the refund status.</p>
          )}

          <div className="mt-7 border-t border-border pt-6">
            <h2 className="text-sm font-bold">What happens next</h2>
            <ol className="mt-4 grid gap-4 sm:grid-cols-3">
              {steps.map((s, i) => (
                <li key={s.title} className="relative rounded-xl border border-border p-4">
                  <span className="absolute -top-2.5 left-4 rounded-full bg-background px-2 text-[10px] font-bold text-muted-foreground">STEP {i + 1}</span>
                  <s.icon className="h-5 w-5 text-primary" />
                  <p className="mt-2.5 text-sm font-semibold leading-snug">{s.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-auto flex flex-col gap-3 pt-8 sm:flex-row sm:flex-wrap">
            {view === "success" && (
              <>
                <Button asChild size="lg" className="gap-2 rounded-xl font-semibold"><Link href={detailsHref}>View order <ArrowRight className="h-4 w-4" /></Link></Button>
                <ReceiptButton payment={p} size="lg" className="gap-2 rounded-xl" />
                <Button asChild size="lg" variant="ghost" className="rounded-xl"><Link href="/services">Book another service</Link></Button>
              </>
            )}
            {view === "failed" && (
              <>
                <Button asChild size="lg" className="gap-2 rounded-xl font-semibold"><Link href={checkoutHref(p.order.id)}><RefreshCw className="h-4 w-4" />Try again</Link></Button>
                <Button asChild size="lg" variant="outline" className="rounded-xl"><Link href={detailsHref}>View order</Link></Button>
                <Button asChild size="lg" variant="ghost" className="rounded-xl"><Link href="/account/support">Contact support</Link></Button>
              </>
            )}
            {(view === "pending" || view === "cash") && (
              <>
                {view === "pending" && (
                  <Button size="lg" className="gap-2 rounded-xl font-semibold" disabled={q.isFetching} onClick={async () => { const r = await q.refetch(); if (r.data?.status === "PAID") toast.success("Payment confirmed"); else if (r.data?.status === "FAILED") toast.error("The payment failed"); else if (r.isError) toast.error("Could not check the status"); else toast.info("Still waiting for confirmation"); }}>
                    <RefreshCw className={cn("h-4 w-4", q.isFetching && "animate-spin")} />{q.isFetching ? "Checking…" : "Check again"}
                  </Button>
                )}
                <Button asChild size="lg" variant={view === "cash" ? "default" : "outline"} className="rounded-xl"><Link href={detailsHref}>View order</Link></Button>
                <Button asChild size="lg" variant="ghost" className="rounded-xl"><Link href="/account/payments">My payments</Link></Button>
              </>
            )}
          </div>
        </section>

        <aside className="lg:col-span-5">
          <div className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-lg shadow-black/5">
            <div className="h-1.5 bg-primary" />
            <div className="p-6 sm:p-7">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{p.receiptNo ? "Receipt" : "Payment"}</p>
                  <p className="mt-1 text-lg font-extrabold tracking-tight">{p.receiptNo ?? p.number}</p>
                </div>
                <span className={cn("rounded-full px-3 py-1 text-[11px] font-bold", cfg.chip)}>{cfg.chipText}</span>
              </div>
              <div className="mt-5 flex items-center gap-3 rounded-xl bg-muted/50 p-3">
                <Thumb src={order?.service.image ?? null} size={56} />
                <div className="min-w-0"><p className="line-clamp-2 text-sm font-bold leading-snug">{p.service.title}</p><p className="mt-0.5 truncate text-xs text-muted-foreground">by {p.provider.name}</p></div>
              </div>
              <dl className="mt-5 space-y-3 text-sm">
                <Row label="Order" value={p.order.number} />
                <Row label="Payment" value={p.number} />
                <Row label={p.paidAt ? "Paid on" : "Started"} value={fmtDateTime(p.paidAt ?? p.createdAt)} />
                <Row label="Method" value={<span className="inline-flex items-center gap-1.5"><MethodIcon className="h-3.5 w-3.5 text-muted-foreground" />{paidWithText(p)}</span>} />
                {order?.address && <Row label="Address" value={addressLine(order.address)} />}
              </dl>
            </div>
            <div className="relative">
              <div className="border-t-2 border-dashed border-border" />
              <span aria-hidden className="absolute -left-3 -top-3 h-6 w-6 rounded-full border border-border bg-background" />
              <span aria-hidden className="absolute -right-3 -top-3 h-6 w-6 rounded-full border border-border bg-background" />
            </div>
            <div className="flex flex-1 flex-col p-6 sm:p-7">
              {order && (
                <dl className="space-y-2.5 text-sm">
                  <Row label="Service price" value={<span className="tabular-nums">{formatCurrency(order.amount)}</span>} />
                  <Row label="Platform fee" value={<span className="tabular-nums">{formatCurrency(order.platformFee)}</span>} />
                  {order.tax > 0 && <Row label="Tax" value={<span className="tabular-nums">{formatCurrency(order.tax)}</span>} />}
                  {order.travelFee > 0 && <Row label="Travel fee" value={<span className="tabular-nums">{formatCurrency(order.travelFee)}</span>} />}
                </dl>
              )}
              <div className={cn("flex items-end justify-between pt-4", order && "mt-4 border-t border-border")}>
                <span className="text-sm font-bold">{view === "success" ? "Total paid" : "Total"}</span>
                <span className="text-3xl font-extrabold tabular-nums tracking-tight">{formatCurrency(p.amount)}</span>
              </div>
              <div className="mt-auto pt-6">
                {p.receiptNo ? <ReceiptButton payment={p} className="w-full gap-2 rounded-xl" /> : <p className="text-center text-[11px] text-muted-foreground">{view === "cash" ? "A receipt is issued once the provider completes the job and the cash payment is recorded." : "A receipt is available as soon as the payment is confirmed."}</p>}
              </div>
            </div>
          </div>
        </aside>
      </div>

      <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-muted/40 px-6 py-4 text-sm sm:flex-row">
        <p className="flex items-center gap-2 text-muted-foreground"><LifeBuoy className="h-4 w-4 text-primary" />Questions about this payment?</p>
        <div className="flex items-center gap-5 font-semibold">
          <Link href="/account/support" className="hover:text-primary">Contact support</Link>
          <Link href={`/account/payments/${p.id}`} className="hover:text-primary">Payment details</Link>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="text-right font-semibold">{value}</dd>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowRight,
  BellRing,
  CalendarCheck2,
  Check,
  Clock,
  CreditCard,
  Download,
  HeartHandshake,
  Hourglass,
  LifeBuoy,
  MapPin,
  RefreshCw,
  Smartphone,
  Star,
  Wallet,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingStepper } from "@/components/customer/BookingStepper";
import { formatCurrency, formatDate } from "@/data/customerData";
import { getStoredOrderById, type OrderItem } from "@/data/ordersData";
import { cn } from "@/lib/utils";

type Status = "success" | "failed" | "pending";

const METHOD_ICON: Record<string, React.ElementType> = { Card: CreditCard, bKash: Smartphone, Nagad: Smartphone, Cash: Wallet };

export default function ResultView() {
  const params = useSearchParams();
  const orderNumber = params.get("order") ?? "";
  const method = params.get("method");
  const [status, setStatus] = useState<Status>((params.get("status") as Status) || "pending");
  const [order, setOrder] = useState<OrderItem | undefined>();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setOrder(getStoredOrderById(orderNumber));
    setReady(true);
  }, [orderNumber]);

  const checkStatus = () => {
    const o = getStoredOrderById(orderNumber);
    setOrder(o);
    if (o?.paymentStatus === "PAID") {
      setStatus("success");
      toast.success("Payment confirmed");
    } else toast.info("Still waiting for confirmation");
  };

  const downloadReceipt = async () => {
    if (!order) return;
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF();
    const lines = [
      "ServiceHub - Payment Receipt", "",
      `Receipt no: RCT-${order.orderNumber.replace("ORD-", "")}`,
      `Order: ${order.orderNumber}`,
      `Date: ${new Date().toLocaleDateString("en-US")}`,
      `Service: ${order.serviceTitle}`,
      `Provider: ${order.provider.name}`,
      `Scheduled: ${order.scheduledDate} (${order.scheduledTimeSlot})`,
      `Payment method: ${order.paymentMethod}`, "",
      `Service price: ${formatCurrency(order.price)}`,
      `Platform fee: ${formatCurrency(order.platformFee)}`,
      `Total paid: ${formatCurrency(order.totalAmount)}`,
    ];
    doc.setFontSize(16);
    doc.text(lines[0], 20, 24);
    doc.setFontSize(11);
    lines.slice(1).forEach((l, i) => doc.text(l, 20, 40 + i * 8));
    doc.save(`receipt-${order.orderNumber}.pdf`);
  };

  if (!ready) {
    return (
      <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-10 w-full" />
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <Skeleton className="h-96 rounded-2xl lg:col-span-7" />
          <Skeleton className="h-96 rounded-2xl lg:col-span-5" />
        </div>
      </div>
    );
  }
  if (!order) {
    return (
      <div className="container mx-auto px-4 py-24 text-center sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold">Order not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">We could not find that order. It may have been removed.</p>
        <Button asChild className="mt-6"><Link href="/account/my-orders">Go to my orders</Link></Button>
      </div>
    );
  }

  const isCash = method === "cash";
  const cfg = {
    success: {
      icon: Check,
      tone: "emerald",
      ring: "bg-emerald-500/10 ring-emerald-500/20",
      dot: "bg-emerald-500 shadow-emerald-500/40",
      chip: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
      chipText: "Paid",
      title: "Payment successful",
      text: "Thank you! Your payment has been received and your booking is secured.",
    },
    failed: {
      icon: X,
      tone: "rose",
      ring: "bg-rose-500/10 ring-rose-500/20",
      dot: "bg-rose-500 shadow-rose-500/40",
      chip: "bg-rose-500/10 text-rose-700 dark:text-rose-400",
      chipText: "Failed",
      title: "Payment failed",
      text: "We couldn't process your payment. Your card was not charged.",
    },
    pending: {
      icon: isCash ? Wallet : Hourglass,
      tone: "amber",
      ring: "bg-amber-500/10 ring-amber-500/20",
      dot: "bg-amber-500 shadow-amber-500/40",
      chip: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
      chipText: isCash ? "Pay on service" : "Verifying",
      title: isCash ? "Cash payment selected" : "Payment is being verified",
      text: isCash ? "Pay the provider on completion of the service. Your booking stays reserved." : "This can take a few minutes. We'll notify you once it's confirmed.",
    },
  }[status];
  const Icon = cfg.icon;
  const MethodIcon = METHOD_ICON[order.paymentMethod] ?? CreditCard;
  const receiptNo = `RCT-${order.orderNumber.replace("ORD-", "")}`;

  const steps =
    status === "success"
      ? [
          { icon: BellRing, title: "Provider is notified", text: `${order.provider.name} has your confirmed booking.` },
          { icon: CalendarCheck2, title: `Be ready on ${formatDate(order.scheduledDate, { day: "numeric", month: "short" })}`, text: `Your pro arrives ${order.scheduledTimeSlot}.` },
          { icon: Star, title: "Rate your experience", text: "Leave a review once the job is done." },
        ]
      : status === "failed"
      ? [
          { icon: CreditCard, title: "Try again", text: "Retrying uses the same order, so you are never charged twice." },
          { icon: Smartphone, title: "Use another method", text: "Switch to bKash, Nagad or cash at checkout." },
          { icon: LifeBuoy, title: "Still stuck?", text: "Our support team can help right away." },
        ]
      : [
          { icon: Hourglass, title: isCash ? "Booking reserved" : "Verification in progress", text: isCash ? "Nothing to pay today." : "Usually done within a few minutes." },
          { icon: BellRing, title: "We will notify you", text: "You get an alert as soon as the status changes." },
          { icon: HeartHandshake, title: "Track anytime", text: "Follow every update from My Orders." },
        ];

  return (
    <div className="container mx-auto px-4 pb-14 pt-8 sm:px-6 lg:px-8">
      <BookingStepper current={3} />

      <div className="mt-8 grid items-stretch gap-6 lg:grid-cols-12">
        {/* -------- left: outcome -------- */}
        <section className="flex flex-col rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8 lg:col-span-7">
          <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:gap-6 sm:text-left">
            <div className={cn("flex h-24 w-24 shrink-0 animate-in zoom-in-50 items-center justify-center rounded-full ring-8 duration-500", cfg.ring)}>
              <div className={cn("flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg", cfg.dot)}>
                <Icon className="h-8 w-8" strokeWidth={2.5} />
              </div>
            </div>
            <div className="mt-5 sm:mt-0">
              <span className={cn("inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider", cfg.chip)}>{cfg.chipText}</span>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{cfg.title}</h1>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{cfg.text}</p>
            </div>
          </div>

          {/* booking snapshot */}
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><CalendarCheck2 className="h-5 w-5" /></span>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Scheduled</p>
                <p className="text-sm font-bold">{formatDate(order.scheduledDate, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary"><Clock className="h-5 w-5" /></span>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Time slot</p>
                <p className="text-sm font-bold">{order.scheduledTimeSlot}</p>
              </div>
            </div>
          </div>

          {status === "failed" && (
            <p className="mt-4 rounded-xl border border-rose-500/20 bg-rose-500/5 p-4 text-xs leading-relaxed text-muted-foreground">
              <span className="font-semibold text-foreground">Reason: </span>the card was declined by the issuer. You won&apos;t be charged twice for the same booking. Retrying uses the same order.
            </p>
          )}

          {/* what's next */}
          <div className="mt-7 border-t border-border pt-6">
            <h2 className="text-sm font-bold">What happens next</h2>
            <ol className="mt-4 grid gap-4 sm:grid-cols-3">
              {steps.map((s, i) => {
                const StepIcon = s.icon;
                return (
                  <li key={s.title} className="relative rounded-xl border border-border p-4">
                    <span className="absolute -top-2.5 left-4 rounded-full bg-background px-2 text-[10px] font-bold text-muted-foreground">STEP {i + 1}</span>
                    <StepIcon className="h-5 w-5 text-primary" />
                    <p className="mt-2.5 text-sm font-semibold leading-snug">{s.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{s.text}</p>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* actions */}
          <div className="mt-auto flex flex-col gap-3 pt-8 sm:flex-row sm:flex-wrap">
            {status === "success" && (
              <>
                <Button asChild size="lg" className="gap-2 rounded-xl font-semibold">
                  <Link href={`/account/my-orders/${order.id}`}>View order <ArrowRight className="h-4 w-4" /></Link>
                </Button>
                <Button onClick={downloadReceipt} size="lg" variant="outline" className="gap-2 rounded-xl">
                  <Download className="h-4 w-4" />Download receipt
                </Button>
                <Button asChild size="lg" variant="ghost" className="rounded-xl"><Link href="/services">Book another service</Link></Button>
              </>
            )}
            {status === "failed" && (
              <>
                <Button asChild size="lg" className="gap-2 rounded-xl font-semibold">
                  <Link href={`/checkout?order=${order.orderNumber}`}><RefreshCw className="h-4 w-4" />Retry payment</Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="rounded-xl"><Link href={`/checkout?order=${order.orderNumber}`}>Choose another method</Link></Button>
                <Button asChild size="lg" variant="ghost" className="rounded-xl"><Link href="/account/support">Contact support</Link></Button>
              </>
            )}
            {status === "pending" && (
              <>
                {!isCash && (
                  <Button onClick={checkStatus} size="lg" className="gap-2 rounded-xl font-semibold"><RefreshCw className="h-4 w-4" />Check status</Button>
                )}
                <Button asChild size="lg" variant={isCash ? "default" : "outline"} className="rounded-xl"><Link href={`/account/my-orders/${order.id}`}>View order</Link></Button>
                <Button asChild size="lg" variant="ghost" className="rounded-xl"><Link href="/account/my-orders">My orders</Link></Button>
              </>
            )}
          </div>
        </section>

        {/* -------- right: receipt -------- */}
        <aside className="lg:col-span-5">
          <div className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-lg shadow-black/5">
            <div className="h-1.5 bg-primary" />
            <div className="p-6 sm:p-7">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">{status === "success" ? "Receipt" : "Order summary"}</p>
                  <p className="mt-1 text-lg font-extrabold tracking-tight">{status === "success" ? receiptNo : order.orderNumber}</p>
                </div>
                <span className={cn("rounded-full px-3 py-1 text-[11px] font-bold", cfg.chip)}>{cfg.chipText}</span>
              </div>

              {/* service */}
              <div className="mt-5 flex items-center gap-3 rounded-xl bg-muted/50 p-3">
                <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                  <Image src={order.serviceImage} alt={order.serviceTitle} fill sizes="64px" className="object-cover" />
                </div>
                <div className="min-w-0">
                  <p className="line-clamp-2 text-sm font-bold leading-snug">{order.serviceTitle}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">by {order.provider.name}</p>
                </div>
              </div>

              <dl className="mt-5 space-y-3 text-sm">
                <Row label="Order" value={order.orderNumber} />
                <Row label="Date" value={new Date().toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })} />
                <Row
                  label="Method"
                  value={
                    <span className="inline-flex items-center gap-1.5">
                      <MethodIcon className="h-3.5 w-3.5 text-muted-foreground" />
                      {order.paymentMethod}
                    </span>
                  }
                />
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-muted-foreground">Address</dt>
                  <dd className="flex max-w-[62%] items-start gap-1.5 text-right font-semibold"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />{order.customer.address}</dd>
                </div>
              </dl>
            </div>

            {/* ticket divider */}
            <div className="relative">
              <div className="border-t-2 border-dashed border-border" />
              <span aria-hidden className="absolute -left-3 -top-3 h-6 w-6 rounded-full border border-border bg-background" />
              <span aria-hidden className="absolute -right-3 -top-3 h-6 w-6 rounded-full border border-border bg-background" />
            </div>

            <div className="flex flex-1 flex-col p-6 sm:p-7">
              <dl className="space-y-2.5 text-sm">
                <Row label="Service price" value={<span className="tabular-nums">{formatCurrency(order.price)}</span>} />
                <Row label="Platform fee" value={<span className="tabular-nums">{formatCurrency(order.platformFee)}</span>} />
              </dl>
              <div className="mt-4 flex items-end justify-between border-t border-border pt-4">
                <span className="text-sm font-bold">{status === "success" ? "Total paid" : "Total"}</span>
                <span className="text-3xl font-extrabold tabular-nums tracking-tight">{formatCurrency(order.totalAmount)}</span>
              </div>

              <div className="mt-auto pt-6">
                {status === "success" ? (
                  <Button onClick={downloadReceipt} variant="outline" className="w-full gap-2 rounded-xl">
                    <Download className="h-4 w-4" />Download PDF receipt
                  </Button>
                ) : (
                  <p className="text-center text-[11px] text-muted-foreground">A receipt is available as soon as the payment is confirmed.</p>
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* help strip */}
      <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-muted/40 px-6 py-4 text-sm sm:flex-row">
        <p className="flex items-center gap-2 text-muted-foreground"><LifeBuoy className="h-4 w-4 text-primary" />Questions about this payment?</p>
        <div className="flex items-center gap-5 font-semibold">
          <Link href="/account/support" className="hover:text-primary">Contact support</Link>
          <Link href="/faq" className="hover:text-primary">Read the FAQ</Link>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-semibold">{value}</dd>
    </div>
  );
}

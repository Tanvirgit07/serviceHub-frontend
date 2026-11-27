"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BellRing, Check, Clock, CreditCard, MapPin, RefreshCw, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingStepper } from "@/components/customer/BookingStepper";
import { useBookingDraft } from "@/components/customer/useBookingDraft";
import { LiveStatusBadge } from "@/app/(customer)/account/_components/live/OrderBits";
import { PayNowButton } from "@/app/(customer)/account/_components/live/PaymentBits";
import { USE_BACKEND_PAYMENTS } from "@/lib/flags";
import { formatCurrency, formatDate } from "@/data/customerData";
import { useMyOrder } from "@/features/orders/hooks";
import { PAYMENT_LABEL, STATUS_HINT, addressLine } from "@/features/orders/adapter";
import { statusOf } from "@/features/orders/api";

export default function ConfirmationViewLive() {
  const orderId = useSearchParams().get("order") ?? "";
  const { reset } = useBookingDraft();
  const q = useMyOrder(orderId);
  const order = q.data;

  // The booking is submitted — clear the saved draft once we know the order exists.
  useEffect(() => { if (order) reset(); }, [order?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (q.isLoading) return <div className="mx-auto w-full max-w-2xl px-4 py-10"><Skeleton className="h-96 rounded-2xl" /></div>;
  if (q.isError || !order) {
    const missing = !orderId || statusOf(q.error) === 404;
    return (
      <div className="mx-auto w-full max-w-lg px-4 py-20 text-center">
        <h1 className="text-xl font-bold">{missing ? "We couldn't find that booking" : "We couldn't load your booking"}</h1>
        {!missing && <p className="mt-2 text-sm text-muted-foreground">{q.error?.message}</p>}
        <div className="mt-6 flex justify-center gap-2">
          {!missing && <Button variant="outline" className="gap-2" onClick={() => q.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button>}
          <Button asChild><Link href="/account/my-orders">Go to my orders</Link></Button>
        </div>
      </div>
    );
  }

  const confirmed = order.status === "CONFIRMED";
  const NEXT = [
    { icon: UserCheck, title: confirmed ? "Provider accepted" : "Provider reviews", text: confirmed ? "Your booking is confirmed for the time below." : "The provider checks your request and availability." },
    { icon: BellRing, title: "Stay updated", text: "Follow the status and the timeline on your order page." },
    { icon: CreditCard, title: "Pay & get served", text: USE_BACKEND_PAYMENTS ? "Pay online or in cash once the provider confirms. You are not charged yet." : "Payment opens after the provider confirms. You are not charged yet." },
  ];

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
      <BookingStepper current={2} />
      <div className="mt-8 rounded-2xl border border-border bg-card p-6 text-center shadow-sm sm:p-8">
        <div className="mx-auto flex h-16 w-16 animate-in zoom-in-50 items-center justify-center rounded-full bg-emerald-500/10 duration-500">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-white"><Check className="h-6 w-6" /></div>
        </div>
        <h1 className="mt-5 text-2xl font-bold tracking-tight">{confirmed ? "Booking confirmed!" : "Request submitted!"}</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          {confirmed
            ? <>Your booking with <span className="font-semibold text-foreground">{order.provider.name}</span> is confirmed.</>
            : <>Your request was sent to <span className="font-semibold text-foreground">{order.provider.name}</span>. It is <span className="font-semibold text-foreground">not confirmed yet</span> — the provider must accept it first.</>}
        </p>

        <div className="mt-6 grid gap-3 rounded-xl bg-muted/60 p-4 text-left text-sm sm:grid-cols-2">
          <div><p className="text-xs text-muted-foreground">Booking reference</p><p className="font-bold">{order.number}</p></div>
          <div><p className="text-xs text-muted-foreground">Status</p><LiveStatusBadge status={order.status} /><p className="mt-1 text-[11px] text-muted-foreground">{order.status === "PENDING" ? "Waiting for the provider to accept" : STATUS_HINT[order.status]}</p></div>
          <div className="sm:col-span-2"><p className="text-xs text-muted-foreground">Service</p><p className="font-semibold">{order.service.title}</p></div>
          <div><p className="text-xs text-muted-foreground">Date</p><p className="font-semibold">{order.date ? formatDate(order.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "—"}</p></div>
          <div><p className="flex items-center gap-1 text-xs text-muted-foreground"><Clock className="h-3 w-3" />Time</p><p className="font-semibold">{order.slot ?? "—"}</p></div>
          {order.address && <div className="sm:col-span-2"><p className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3" />Address</p><p className="font-semibold">{order.address.label}: {addressLine(order.address)}</p></div>}
          {order.paymentMethod && <div className="sm:col-span-2"><p className="text-xs text-muted-foreground">Payment method</p><p className="font-semibold">{PAYMENT_LABEL[order.paymentMethod]} · pay after confirmation</p></div>}
        </div>

        <div className="mt-4 rounded-xl border border-border p-4 text-left text-sm">
          <dl className="space-y-2">
            <div className="flex justify-between"><dt className="text-muted-foreground">Service price</dt><dd className="tabular-nums">{formatCurrency(order.amount)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Platform fee</dt><dd className="tabular-nums">{formatCurrency(order.platformFee)}</dd></div>
            {order.tax > 0 && <div className="flex justify-between"><dt className="text-muted-foreground">Tax</dt><dd className="tabular-nums">{formatCurrency(order.tax)}</dd></div>}
            {order.travelFee > 0 && <div className="flex justify-between"><dt className="text-muted-foreground">Travel fee</dt><dd className="tabular-nums">{formatCurrency(order.travelFee)}</dd></div>}
            <div className="flex justify-between border-t border-border pt-2 text-base font-bold"><dt>Total</dt><dd className="tabular-nums">{formatCurrency(order.total)}</dd></div>
          </dl>
        </div>

        <div className="mt-8 text-left">
          <h2 className="text-sm font-bold">What happens next</h2>
          <ol className="mt-3 space-y-3">
            {NEXT.map((n, i) => (
              <li key={n.title} className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><n.icon className="h-4 w-4" /></span>
                <div><p className="text-sm font-semibold">{i + 1}. {n.title}</p><p className="text-xs text-muted-foreground">{n.text}</p></div>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:justify-center">
          {USE_BACKEND_PAYMENTS && confirmed && <PayNowButton order={order} size="default" />}
          <Button asChild variant={USE_BACKEND_PAYMENTS && order.status === "CONFIRMED" ? "outline" : "default"}><Link href={`/account/my-orders/${order.id}`}>View booking details</Link></Button>
          <Button asChild variant="ghost"><Link href="/">Back to home</Link></Button>
        </div>
      </div>
    </div>
  );
}

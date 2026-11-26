"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, CreditCard, BellRing, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingStepper } from "@/components/customer/BookingStepper";
import { OrderStatusBadge } from "@/components/customer/StatusBadge";
import { useBookingDraft } from "@/components/customer/useBookingDraft";
import { formatCurrency, formatDate } from "@/data/customerData";
import { getStoredOrderById, type OrderItem } from "@/data/ordersData";

const NEXT = [
  { icon: UserCheck, title: "Provider reviews", text: "The provider checks your request and availability." },
  { icon: BellRing, title: "You get notified", text: "We notify you as soon as they accept or suggest a change." },
  { icon: CreditCard, title: "Pay & get served", text: "Pay securely after acceptance, then enjoy your service." },
];

export default function ConfirmationView() {
  const params = useSearchParams();
  const orderNumber = params.get("order") ?? "";
  const { reset } = useBookingDraft();
  const [order, setOrder] = useState<OrderItem | undefined>();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setOrder(getStoredOrderById(orderNumber));
    setReady(true);
    reset(); // booking is submitted — clear the saved draft
  }, [orderNumber]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready) return <div className="mx-auto w-full max-w-2xl px-4 py-10"><Skeleton className="h-96 rounded-2xl" /></div>;
  if (!order) {
    return (
      <div className="mx-auto w-full max-w-lg px-4 py-20 text-center">
        <h1 className="text-xl font-bold">We couldn&apos;t find that booking</h1>
        <Button asChild className="mt-6"><Link href="/account/my-orders">Go to my orders</Link></Button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
      <BookingStepper current={2} />
      <div className="mt-8 rounded-2xl border border-border bg-card p-6 text-center shadow-sm sm:p-8">
        <div className="mx-auto flex h-16 w-16 animate-in zoom-in-50 items-center justify-center rounded-full bg-emerald-500/10 duration-500">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-white"><Check className="h-6 w-6" /></div>
        </div>
        <h1 className="mt-5 text-2xl font-bold tracking-tight">Request submitted!</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Your request has been sent to <span className="font-semibold text-foreground">{order.provider.name}</span>. It is <span className="font-semibold text-foreground">not confirmed yet</span> — the provider must accept it first.
        </p>

        <div className="mt-6 grid gap-3 rounded-xl bg-muted/60 p-4 text-left text-sm sm:grid-cols-2">
          <div><p className="text-xs text-muted-foreground">Booking reference</p><p className="font-bold">{order.orderNumber}</p></div>
          <div><p className="text-xs text-muted-foreground">Status</p><OrderStatusBadge status={order.status} /></div>
          <div className="sm:col-span-2"><p className="text-xs text-muted-foreground">Service</p><p className="font-semibold">{order.serviceTitle}</p></div>
          <div><p className="text-xs text-muted-foreground">Date</p><p className="font-semibold">{formatDate(order.scheduledDate)}</p></div>
          <div><p className="text-xs text-muted-foreground">Time</p><p className="font-semibold">{order.scheduledTimeSlot}</p></div>
          <div><p className="text-xs text-muted-foreground">Estimated total</p><p className="font-semibold">{formatCurrency(order.totalAmount)}</p></div>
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
          <Button asChild><Link href={`/account/my-orders/${order.id}`}>View booking details</Link></Button>
          <Button asChild variant="outline"><Link href={`/checkout?order=${order.orderNumber}`}>Pay now</Link></Button>
          <Button asChild variant="ghost"><Link href="/">Back to home</Link></Button>
        </div>
      </div>
    </div>
  );
}

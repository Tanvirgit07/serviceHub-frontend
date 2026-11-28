"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, Banknote, CheckCircle2, Clock, CreditCard, Lock, RefreshCw, Smartphone, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingStepper } from "@/components/customer/BookingStepper";
import { formatCurrency } from "@/data/customerData";
import { useMyOrder, usePaymentMethods } from "@/features/orders/hooks";
import { PAYMENT_LABEL, addressLine } from "@/features/orders/adapter";
import { codeOf, statusOf, type ApiOrderDetail, type ApiPaymentMethod } from "@/features/orders/api";
import { canPayOrder, checkoutErrorText } from "@/features/payments/adapter";
import { useCheckout } from "@/features/payments/hooks";
import { Thumb } from "@/app/(customer)/account/_components/live/OrderBits";
import { cn } from "@/lib/utils";
import { Card, SummaryCard } from "../_components/shared";

interface PayOption { key: string; method: ApiPaymentMethod; gateway?: string; label: string; hint: string }
/** How each gateway is presented when it serves the "card" method. */
const GATEWAY_TEXT: Record<string, { label: string; hint: string }> = {
  stripe: { label: "International card", hint: "Visa, Mastercard, Amex (Stripe)" },
  sslcommerz: { label: "Pay in Bangladesh", hint: "Card, bKash, Nagad, Rocket & Bangla QR" },
};
const ICONS: Record<ApiPaymentMethod, React.ElementType> = { CARD: CreditCard, BKASH: Smartphone, NAGAD: Smartphone, CASH: Banknote };
const HINT: Record<ApiPaymentMethod, string> = {
  CARD: "Credit or debit card", BKASH: "Mobile wallet", NAGAD: "Mobile wallet", CASH: "Pay the provider when the service is done",
};

function Centered({ icon: Icon, tone = "emerald", title, text, children }: { icon: React.ElementType; tone?: "emerald" | "amber" | "rose"; title: string; text: string; children?: React.ReactNode }) {
  const tones = { emerald: "bg-emerald-500/10 text-emerald-600", amber: "bg-amber-500/10 text-amber-600", rose: "bg-rose-500/10 text-rose-600" };
  return (
    <div className="mx-auto w-full max-w-lg px-4 py-20 text-center">
      <div className={cn("mx-auto flex h-14 w-14 items-center justify-center rounded-full", tones[tone])}><Icon className="h-7 w-7" /></div>
      <h1 className="mt-4 text-xl font-bold">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>
    </div>
  );
}

export default function CheckoutViewLive() {
  const router = useRouter();
  const orderId = useSearchParams().get("order") ?? "";
  const q = useMyOrder(orderId);
  const pm = usePaymentMethods();
  const checkout = useCheckout();
  const [chosen, setChosen] = useState<string | null>(null); // option key: "CASH" or "CARD:<gateway>"
  const [error, setError] = useState<{ status?: number; code?: string; text: string } | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const submitting = useRef(false);

  const order = q.data as ApiOrderDetail | undefined;
  const methods = pm.methods;
  // One entry per way of paying. "Card" expands into one entry per enabled gateway (e.g. Stripe for international cards, SSLCOMMERZ for Bangladesh).
  const options = methods.flatMap((m): PayOption[] => {
    if (m !== "CARD" || pm.gateways.length === 0) return [{ key: m, method: m, label: PAYMENT_LABEL[m], hint: HINT[m] }];
    return pm.gateways.map((g) => ({ key: `CARD:${g}`, method: m, gateway: g, label: GATEWAY_TEXT[g]?.label ?? PAYMENT_LABEL[m], hint: GATEWAY_TEXT[g]?.hint ?? HINT[m] }));
  });
  const selected = options.find((o) => o.key === chosen) ?? options.find((o) => o.method === order?.paymentMethod) ?? options[0] ?? null;
  const method = selected?.method ?? null;
  useEffect(() => { if (chosen && !options.some((o) => o.key === chosen) && !pm.isLoading) setChosen(null); }, [options, chosen, pm.isLoading]);

  if (q.isLoading || pm.isLoading) return <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8"><Skeleton className="h-96 rounded-2xl" /></div>;
  if (q.isError || !order) {
    if (!orderId || statusOf(q.error) === 404) return <Centered icon={AlertTriangle} tone="amber" title="Order not found" text="We couldn't find an order to pay for. It may not be yours or the link is wrong."><Button asChild><Link href="/account/my-orders">Go to my orders</Link></Button></Centered>;
    return <Centered icon={AlertTriangle} tone="rose" title="We couldn't load this order" text={q.error?.message || "Something went wrong."}><Button variant="outline" className="gap-2" onClick={() => q.refetch()} disabled={q.isFetching}><RefreshCw className="h-4 w-4" />Try again</Button></Centered>;
  }
  if (order.paymentStatus === "PAID") {
    return <Centered icon={CheckCircle2} title="Already paid" text={`Order ${order.number} has been paid. No further payment is needed.`}><Button asChild><Link href={`/account/my-orders/${order.id}`}>View order</Link></Button></Centered>;
  }
  if (order.paymentStatus === "REFUNDED") {
    return <Centered icon={CheckCircle2} tone="amber" title="This order was refunded" text={`Order ${order.number} was paid and then refunded, so there is nothing to pay.`}><Button asChild><Link href={`/account/my-orders/${order.id}`}>View order</Link></Button></Centered>;
  }
  if (order.status === "CANCELLED" || order.status === "NO_SHOW") {
    return <Centered icon={AlertTriangle} tone="rose" title="This order can't be paid" text={`Order ${order.number} is ${order.status === "CANCELLED" ? "cancelled" : "marked as a no-show"}, so no payment is due.`}><Button asChild><Link href={`/account/my-orders/${order.id}`}>View order</Link></Button></Centered>;
  }
  if (pm.maintenance?.enabled) {
    return <Centered icon={Wrench} tone="amber" title="Payments are paused" text={pm.maintenance.message || "ServiceHub is in maintenance mode. Please try again later. Nothing was charged."}><Button asChild variant="outline"><Link href={`/account/my-orders/${order.id}`}>Back to order</Link></Button></Centered>;
  }

  const waiting = order.status === "PENDING" && pm.requireProviderAccept;
  const payable = canPayOrder(order) && !waiting;
  const busy = checkout.isPending || redirecting;
  const isCash = method === "CASH";

  const pay = () => {
    if (!method || submitting.current || busy || waiting) return;
    submitting.current = true;
    setError(null);
    checkout.mutate({ orderId: order.id, method, ...(selected?.gateway && pm.gateways.length > 1 ? { gateway: selected.gateway } : {}) }, {
      onSuccess: (r) => {
        if (r.next === "redirect" && r.session?.checkoutUrl) {
          setRedirecting(true);
          try {
            const u = new URL(r.session.checkoutUrl, window.location.origin);
            if (u.origin === window.location.origin) router.push(`${u.pathname}${u.search}`);
            else window.location.assign(u.toString());
          } catch { window.location.assign(r.session.checkoutUrl); }
        } else router.push(`/checkout/result?payment=${encodeURIComponent(r.payment.id)}`);
      },
      onError: (e) => {
        submitting.current = false;
        const text = checkoutErrorText(e);
        setError({ status: statusOf(e), code: codeOf(e), text });
        toast.error(text);
        if (statusOf(e) === 409) q.refetch();
      },
    });
  };

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <BookingStepper current={2} />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Payment</h1>
            <p className="mt-1 text-sm text-muted-foreground">Choose how to pay for order {order.number}.</p>
          </div>

          {order.paymentStatus === "FAILED" && <p className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-3 text-sm text-rose-700 dark:text-rose-400">Your last payment attempt failed and you were not charged. You can try again below.</p>}
          {order.paymentStatus === "PENDING" && <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300">A payment for this order is already in progress. Continuing will reuse it — you won&apos;t be charged twice.</p>}
          {waiting && (
            <p className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300">
              <Clock className="mt-0.5 h-4 w-4 shrink-0" />Payment will open after the provider accepts your booking. We&apos;ll notify you as soon as it&apos;s confirmed — you can pay then from this page or from My bookings.
            </p>
          )}
          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/5 p-3 text-sm text-rose-700 dark:text-rose-400">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">{error.code === "CASH_NOT_AVAILABLE" ? "Cash isn't available for this order" : error.status === 409 ? "Payment isn't possible right now" : error.status === 502 ? "Payment gateway unavailable" : "Payment couldn't be started"}</p>
                <p className="mt-0.5 text-xs">{error.text}</p>
                {error.status === 409 && error.code !== "CASH_NOT_AVAILABLE" && <Link href={`/account/my-orders/${order.id}`} className="mt-1 inline-block text-xs font-semibold underline">Go to the order</Link>}
              </div>
            </div>
          )}

          <Card title="Payment method" description={methods.length ? undefined : "No payment methods are available right now."}>
            {methods.length === 0 ? (
              <p className="text-sm text-muted-foreground">Online payments are currently switched off. Please check back later or contact support.</p>
            ) : (
              <div role="radiogroup" aria-label="Payment method" className="grid gap-2 sm:grid-cols-2">
                {options.map((o) => {
                  const Icon = ICONS[o.method];
                  const on = selected?.key === o.key;
                  return (
                    <label key={o.key} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors", on ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50", (busy || waiting) && "pointer-events-none opacity-60")}>
                      <input type="radio" name="method" className="accent-primary" checked={on} disabled={busy || waiting} onChange={() => { setChosen(o.key); setError(null); }} />
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted"><Icon className="h-4 w-4" /></span>
                      <span className="min-w-0"><span className="block text-sm font-semibold">{o.label}</span><span className="block text-[11px] text-muted-foreground">{o.hint}</span></span>
                    </label>
                  );
                })}
              </div>
            )}
            {method && (
              <p className="mt-4 rounded-xl bg-muted/60 p-3 text-xs text-muted-foreground">
                {isCash
                  ? <>Pay <span className="font-semibold text-foreground">{formatCurrency(order.total)}</span> in cash to the provider <span className="font-semibold text-foreground">after the service is done</span>. Nothing is charged online. You&apos;ll find a 4-digit completion code on your order page — tell it to the provider only once the work is finished and you have paid.</>
                  : <>You&apos;ll continue to a secure page to {method === "CARD" && selected?.gateway === "sslcommerz" ? "choose how to pay (card, bKash, Nagad, Rocket or Bangla QR)" : `enter your ${method === "CARD" ? "card" : `${PAYMENT_LABEL[method]} number`}`}. Payment details are never stored by ServiceHub.</>}
              </p>
            )}
          </Card>

          <Card title="Service" description="Details of what you're paying for">
            <div className="flex gap-3">
              <Thumb src={order.service.image} size={64} />
              <div className="min-w-0 text-sm">
                <p className="font-semibold">{order.service.title}</p>
                <p className="text-xs text-muted-foreground">{order.provider.name}</p>
                <p className="text-xs text-muted-foreground">{order.date ?? "—"} · {order.slot ?? "—"}</p>
                {order.address && <p className="text-xs text-muted-foreground">{addressLine(order.address)}</p>}
              </div>
            </div>
          </Card>
        </div>

        <SummaryCard>
          <p className="text-xs font-semibold text-muted-foreground">{order.number}</p>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-muted-foreground">Service price</dt><dd className="tabular-nums">{formatCurrency(order.amount)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">Platform fee</dt><dd className="tabular-nums">{formatCurrency(order.platformFee)}</dd></div>
            {order.tax > 0 && <div className="flex justify-between"><dt className="text-muted-foreground">Tax</dt><dd className="tabular-nums">{formatCurrency(order.tax)}</dd></div>}
            {order.travelFee > 0 && <div className="flex justify-between"><dt className="text-muted-foreground">Travel fee</dt><dd className="tabular-nums">{formatCurrency(order.travelFee)}</dd></div>}
            <div className="flex justify-between border-t border-border pt-3 text-base font-bold"><dt>Total</dt><dd className="text-xl tabular-nums">{formatCurrency(order.total)}</dd></div>
          </dl>
          <Button className="w-full gap-2 rounded-xl" disabled={busy || !method || !payable} onClick={pay}>
            <Lock className="h-4 w-4" />
            {waiting ? "Waiting for provider to accept" : redirecting ? "Redirecting…" : checkout.isPending ? "Please wait…" : isCash ? "Confirm cash payment" : `Pay ${formatCurrency(order.total)}`}
          </Button>
          {checkout.isError && !checkout.isPending && error?.status === 502 && <p className="text-center text-[11px] text-muted-foreground">Nothing was charged. Press the button to retry.</p>}
          <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground"><Lock className="h-3 w-3 text-emerald-600" />Totals are calculated by ServiceHub. Card details are never stored.</p>
        </SummaryCard>
      </div>
    </div>
  );
}

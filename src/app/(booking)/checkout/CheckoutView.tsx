"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, Lock, Smartphone, Banknote, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingStepper } from "@/components/customer/BookingStepper";
import { PAYMENT_METHODS, formatCurrency, formatDate } from "@/data/customerData";
import { getStoredOrderById, markStoredOrderPaid, type OrderItem } from "@/data/ordersData";
import { cn } from "@/lib/utils";
import { Card, FieldError, PriceRows, SummaryCard } from "../_components/shared";

const ICONS = { card: CreditCard, bkash: Smartphone, nagad: Smartphone, cash: Banknote };

export default function CheckoutView() {
  const router = useRouter();
  const orderNumber = useSearchParams().get("order") ?? "";
  const [order, setOrder] = useState<OrderItem | undefined>();
  const [ready, setReady] = useState(false);
  const [method, setMethod] = useState<(typeof PAYMENT_METHODS)[number]["id"]>("card");
  const [card, setCard] = useState({ number: "", name: "", expiry: "", cvc: "" });
  const [wallet, setWallet] = useState("");
  const [billing, setBilling] = useState({ name: "", email: "", address: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    const o = getStoredOrderById(orderNumber);
    setOrder(o);
    if (o) setBilling({ name: o.customer.name, email: "tanvir.ahmed@example.com", address: o.customer.address });
    setReady(true);
  }, [orderNumber]);

  if (!ready) return <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8"><Skeleton className="h-96 rounded-2xl" /></div>;
  if (!order) {
    return (
      <div className="mx-auto w-full max-w-lg px-4 py-20 text-center">
        <h1 className="text-xl font-bold">Order not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">We couldn&apos;t find an order to pay for.</p>
        <Button asChild className="mt-6"><Link href="/account/my-orders">Go to my orders</Link></Button>
      </div>
    );
  }
  if (order.paymentStatus === "PAID") {
    return (
      <div className="mx-auto w-full max-w-lg px-4 py-20 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600"><CheckCircle2 className="h-7 w-7" /></div>
        <h1 className="mt-4 text-xl font-bold">Already paid</h1>
        <p className="mt-2 text-sm text-muted-foreground">Order {order.orderNumber} has been paid. No further payment is needed.</p>
        <Button asChild className="mt-6"><Link href={`/account/my-orders/${order.id}`}>View order</Link></Button>
      </div>
    );
  }

  const label = PAYMENT_METHODS.find((m) => m.id === method)!.label;
  const digits = card.number.replace(/\D/g, "");

  const validate = () => {
    const e: Record<string, string> = {};
    if (method === "card") {
      if (digits.length < 12) e.number = "Enter a valid card number.";
      if (!card.name.trim()) e.cardName = "Name on card is required.";
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry)) e.expiry = "Use MM/YY.";
      if (!/^\d{3,4}$/.test(card.cvc)) e.cvc = "3–4 digits.";
    }
    if ((method === "bkash" || method === "nagad") && !/^01\d{9}$/.test(wallet.replace(/\D/g, ""))) e.wallet = "Enter an 11-digit mobile number (01XXXXXXXXX).";
    if (!billing.name.trim()) e.bName = "Required.";
    if (!/^\S+@\S+\.\S+$/.test(billing.email)) e.bEmail = "Enter a valid email.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const pay = () => {
    if (processing || !validate()) return;
    setProcessing(true);
    setTimeout(() => {
      let status: "success" | "failed" | "pending" = "success";
      if (method === "cash") status = "pending";
      else if (method === "card" && digits.endsWith("0000")) status = "failed";
      else if (method === "card" && digits.endsWith("1111")) status = "pending";
      if (status === "success") markStoredOrderPaid(order.id, label);
      router.push(`/checkout/result?order=${order.orderNumber}&status=${status}&method=${method}`);
    }, 1200);
  };

  const fmtCard = (v: string) => v.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
  const fmtExp = (v: string) => { const d = v.replace(/\D/g, "").slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };

  return (
    <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <BookingStepper current={2} />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Payment</h1>
            <p className="mt-1 text-sm text-muted-foreground">Complete payment for order {order.orderNumber}.</p>
          </div>

          <Card title="Payment method">
            <div className="grid gap-2 sm:grid-cols-2">
              {PAYMENT_METHODS.map((m) => {
                const Icon = ICONS[m.id];
                return (
                  <label key={m.id} className={cn("flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors", method === m.id ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50")}>
                    <input type="radio" name="method" className="accent-primary" checked={method === m.id} onChange={() => { setMethod(m.id); setErrors({}); }} />
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted"><Icon className="h-4 w-4" /></span>
                    <span className="min-w-0"><span className="block text-sm font-semibold">{m.label}</span><span className="block text-[11px] text-muted-foreground">{m.hint}</span></span>
                  </label>
                );
              })}
            </div>

            <div className="mt-5">
              {method === "card" && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Label htmlFor="cn">Card number</Label>
                    <Input id="cn" inputMode="numeric" autoComplete="off" className="mt-1.5" placeholder="1234 5678 9012 3456" value={card.number} onChange={(e) => setCard({ ...card, number: fmtCard(e.target.value) })} />
                    <FieldError msg={errors.number} />
                    <p className="mt-1 text-[10px] text-muted-foreground">Demo: use any number; ending 0000 simulates a failure.</p>
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="cname">Name on card</Label>
                    <Input id="cname" className="mt-1.5" value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} />
                    <FieldError msg={errors.cardName} />
                  </div>
                  <div>
                    <Label htmlFor="exp">Expiry</Label>
                    <Input id="exp" inputMode="numeric" className="mt-1.5" placeholder="MM/YY" value={card.expiry} onChange={(e) => setCard({ ...card, expiry: fmtExp(e.target.value) })} />
                    <FieldError msg={errors.expiry} />
                  </div>
                  <div>
                    <Label htmlFor="cvc">CVC</Label>
                    <Input id="cvc" inputMode="numeric" className="mt-1.5" placeholder="123" value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, "").slice(0, 4) })} />
                    <FieldError msg={errors.cvc} />
                  </div>
                </div>
              )}
              {(method === "bkash" || method === "nagad") && (
                <div>
                  <Label htmlFor="w">{label} number</Label>
                  <Input id="w" inputMode="tel" className="mt-1.5" placeholder="01XXXXXXXXX" value={wallet} onChange={(e) => setWallet(e.target.value)} />
                  <FieldError msg={errors.wallet} />
                  <p className="mt-2 text-xs text-muted-foreground">You&apos;ll receive a confirmation prompt in your {label} app to approve this payment.</p>
                </div>
              )}
              {method === "cash" && (
                <p className="rounded-xl bg-muted/60 p-3 text-xs text-muted-foreground">Pay <span className="font-semibold text-foreground">{formatCurrency(order.totalAmount)}</span> in cash to the provider when the service is completed. Your booking stays reserved.</p>
              )}
            </div>
          </Card>

          <Card title="Billing information">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="bn">Full name</Label>
                <Input id="bn" className="mt-1.5" value={billing.name} onChange={(e) => setBilling({ ...billing, name: e.target.value })} />
                <FieldError msg={errors.bName} />
              </div>
              <div>
                <Label htmlFor="be">Email</Label>
                <Input id="be" type="email" className="mt-1.5" value={billing.email} onChange={(e) => setBilling({ ...billing, email: e.target.value })} />
                <FieldError msg={errors.bEmail} />
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="ba">Billing address</Label>
                <Input id="ba" className="mt-1.5" value={billing.address} onChange={(e) => setBilling({ ...billing, address: e.target.value })} />
              </div>
            </div>
          </Card>
        </div>

        <SummaryCard>
          <div className="space-y-1">
            <p className="text-sm font-semibold leading-snug">{order.serviceTitle}</p>
            <p className="text-xs text-muted-foreground">{order.provider.name}</p>
            <p className="text-xs text-muted-foreground">{formatDate(order.scheduledDate)} · {order.scheduledTimeSlot}</p>
          </div>
          <PriceRows base={order.price} platformFee={order.platformFee} discount={Math.max(0, order.price + order.platformFee - order.totalAmount)} total={order.totalAmount} />
          <Button className="w-full gap-2 rounded-xl" disabled={processing} onClick={pay}>
            <Lock className="h-4 w-4" />
            {processing ? "Processing…" : method === "cash" ? "Confirm cash payment" : `Pay ${formatCurrency(order.totalAmount)}`}
          </Button>
          <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground"><Lock className="h-3 w-3 text-emerald-600" />Encrypted & secure. Card details are never stored.</p>
        </SummaryCard>
      </div>
    </div>
  );
}

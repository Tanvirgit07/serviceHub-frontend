"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, FlaskConical, Lock, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/data/customerData";
import { PAYMENT_LABEL } from "@/features/orders/adapter";
import { statusOf } from "@/features/payments/api";
import { checkoutHref } from "@/features/payments/adapter";
import { useMyPayment, useSandboxComplete } from "@/features/payments/hooks";
import { USE_BACKEND_PAYMENTS } from "@/lib/flags";
import { FieldError } from "../../_components/shared";

const fmtCard = (v: string) => v.replace(/\D/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
const fmtExp = (v: string) => { const d = v.replace(/\D/g, "").slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-10">
      <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
        <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" />
        <p><span className="font-bold">Test payment gateway (sandbox) — no real money.</span> This page only simulates a payment provider. Never enter a real card or wallet number.</p>
      </div>
      {children}
    </div>
  );
}

function Notice({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <Shell>
      <div className="rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
        <h1 className="text-lg font-bold">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{text}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div>
      </div>
    </Shell>
  );
}

export default function SandboxView() {
  const router = useRouter();
  const params = useSearchParams();
  const paymentId = params.get("payment") ?? "";
  const session = params.get("session") ?? "";
  const q = useMyPayment(paymentId);
  const complete = useSandboxComplete();
  const submitting = useRef(false);
  const [card, setCard] = useState({ number: "", name: "", expiry: "", cvc: "" });
  const [wallet, setWallet] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!USE_BACKEND_PAYMENTS) return <Notice title="Not available" text="The sandbox gateway is only used when online payments are enabled."><Button asChild><Link href="/account/my-orders">My orders</Link></Button></Notice>;
  if (q.isLoading) return <Shell><Skeleton className="h-96 rounded-2xl" /></Shell>;
  if (q.isError || !q.data) {
    if (!paymentId || statusOf(q.error) === 404) return <Notice title="Payment not found" text="This payment link is invalid or belongs to another account."><Button asChild><Link href="/account/my-orders">My orders</Link></Button></Notice>;
    return <Notice title="Couldn't load the payment" text={q.error?.message || "Something went wrong."}><Button variant="outline" className="gap-2" onClick={() => q.refetch()} disabled={q.isFetching}><RefreshCw className="h-4 w-4" />Try again</Button></Notice>;
  }
  const p = q.data;
  const resultHref = `/checkout/result?payment=${encodeURIComponent(p.id)}`;

  if (p.method === "CASH") return <Notice title="Cash payment" text="Cash payments don't use the card page. You pay the provider when the service is done."><Button asChild><Link href={resultHref}>Continue</Link></Button></Notice>;
  if (p.status !== "PENDING") {
    return (
      <Notice title={p.status === "FAILED" ? "This payment attempt has ended" : "This payment is already complete"} text={p.status === "FAILED" ? "It failed, so you were not charged. Start a new payment to try again." : "There is nothing more to pay here."}>
        {p.status === "FAILED" && <Button asChild><Link href={checkoutHref(p.order.id)}>Try again</Link></Button>}
        <Button asChild variant={p.status === "FAILED" ? "outline" : "default"}><Link href={resultHref}>See result</Link></Button>
      </Notice>
    );
  }

  const isWallet = p.method === "BKASH" || p.method === "NAGAD";
  const label = PAYMENT_LABEL[p.method];

  const validate = () => {
    const e: Record<string, string> = {};
    if (!isWallet) {
      if (card.number.replace(/\D/g, "").length < 12) e.number = "Enter a valid card number.";
      if (!card.name.trim()) e.name = "Name on card is required.";
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry)) e.expiry = "Use MM/YY.";
      if (!/^\d{3,4}$/.test(card.cvc)) e.cvc = "3–4 digits.";
    } else if (!/^(\+?88)?01\d{9}$/.test(wallet.replace(/[\s-]/g, ""))) e.wallet = "Enter an 11-digit mobile number (01XXXXXXXXX).";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const pay = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (submitting.current || complete.isPending || !validate()) return;
    submitting.current = true;
    complete.mutate({ paymentId: p.id, ...(isWallet ? {} : { cardNumber: card.number.replace(/\D/g, "") }) }, {
      onSuccess: (r) => router.push(`/checkout/result?payment=${encodeURIComponent(r.payment.id)}&outcome=${r.outcome}`),
      onError: (e) => {
        submitting.current = false;
        toast.error(statusOf(e) === 404 ? "The sandbox gateway isn't available on this server." : statusOf(e) === 409 ? "This payment can't be completed any more. Please check its status." : e.message || "The payment could not be processed");
        if (statusOf(e) === 409) q.refetch();
      },
    });
  };

  return (
    <Shell>
      <form onSubmit={pay} className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-lg shadow-black/5" noValidate>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label} · {p.number}</p>
          <h1 className="mt-1 text-xl font-bold">Pay {formatCurrency(p.amount)}</h1>
          <p className="text-xs text-muted-foreground">{p.service.title} · {p.provider.name}</p>
        </div>

        {isWallet ? (
          <div>
            <Label htmlFor="w">{label} number</Label>
            <Input id="w" inputMode="tel" className="mt-1.5" placeholder="01XXXXXXXXX" value={wallet} disabled={complete.isPending} onChange={(e) => setWallet(e.target.value)} />
            <FieldError msg={errors.wallet} />
            <p className="mt-2 text-xs text-muted-foreground">In this test gateway a {label} payment always succeeds.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="cn">Card number</Label>
              <Input id="cn" inputMode="numeric" autoComplete="off" className="mt-1.5" placeholder="1234 5678 9012 3456" value={card.number} disabled={complete.isPending} onChange={(e) => setCard({ ...card, number: fmtCard(e.target.value) })} />
              <FieldError msg={errors.number} />
              <p className="mt-1 text-[11px] text-muted-foreground">Test hint: a card ending <b>0000</b> fails, ending <b>1111</b> stays pending, anything else succeeds.</p>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="cname">Name on card</Label>
              <Input id="cname" autoComplete="off" className="mt-1.5" value={card.name} disabled={complete.isPending} onChange={(e) => setCard({ ...card, name: e.target.value })} />
              <FieldError msg={errors.name} />
            </div>
            <div>
              <Label htmlFor="exp">Expiry</Label>
              <Input id="exp" inputMode="numeric" autoComplete="off" className="mt-1.5" placeholder="MM/YY" value={card.expiry} disabled={complete.isPending} onChange={(e) => setCard({ ...card, expiry: fmtExp(e.target.value) })} />
              <FieldError msg={errors.expiry} />
            </div>
            <div>
              <Label htmlFor="cvc">CVC</Label>
              <Input id="cvc" inputMode="numeric" autoComplete="off" className="mt-1.5" placeholder="123" value={card.cvc} disabled={complete.isPending} onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, "").slice(0, 4) })} />
              <FieldError msg={errors.cvc} />
            </div>
          </div>
        )}

        <Button type="submit" className="w-full gap-2 rounded-xl" disabled={complete.isPending}><Lock className="h-4 w-4" />{complete.isPending ? "Processing…" : `Pay ${formatCurrency(p.amount)}`}</Button>
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <Link href={`/account/my-orders/${p.order.id}`} className="inline-flex items-center gap-1 hover:text-foreground"><AlertTriangle className="h-3 w-3" />Cancel and go back</Link>
          {session && <span className="truncate pl-2 font-mono">{session}</span>}
        </div>
      </form>
    </Shell>
  );
}

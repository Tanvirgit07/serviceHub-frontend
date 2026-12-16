"use client";

import React, { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CreditCard, Info, Receipt, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { USE_BACKEND_PAYMENTS } from "@/lib/flags";
import { formatCurrency } from "@/data/customerData";
import type { ApiOrder } from "@/features/orders/api";
import { PAYMENT_LABEL } from "@/features/orders/adapter";
import { paymentsApi, type ApiPayment, type ApiPaymentDetail, type ApiRefund, type PaymentStatus } from "@/features/payments/api";
import {
  ORDER_PAY_LABEL, ORDER_PAY_VARIANT, PAYMENT_STATUS_LABEL, PAYMENT_STATUS_VARIANT, REFUND_STATUS_LABEL, REFUND_STATUS_VARIANT,
  canPayOrder, checkoutHref, paidWithText, htmlToText, openReceipt, textToHtml,
} from "@/features/payments/adapter";
import { usePaymentMethods } from "@/features/orders/hooks";
import { useMyPayment, useMyPayments, useRequestRefund } from "@/features/payments/hooks";

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <Badge variant={PAYMENT_STATUS_VARIANT[status]}><span className="h-1.5 w-1.5 rounded-full bg-current" />{PAYMENT_STATUS_LABEL[status]}</Badge>;
}
export function OrderPayBadge({ status }: { status: ApiOrder["paymentStatus"] }) {
  return <Badge variant={ORDER_PAY_VARIANT[status]}><span className="h-1.5 w-1.5 rounded-full bg-current" />{ORDER_PAY_LABEL[status]}</Badge>;
}
/** Payment badge for an order; hidden when the flag is off or when it adds no information (never-paid cancelled order). */
export function OrderPayChip({ order }: { order: Pick<ApiOrder, "status" | "paymentStatus"> }) {
  if (!USE_BACKEND_PAYMENTS) return null;
  if ((order.status === "CANCELLED" || order.status === "NO_SHOW") && order.paymentStatus === "UNPAID") return null;
  return <OrderPayBadge status={order.paymentStatus} />;
}
export function RefundStatusBadge({ status }: { status: ApiRefund["status"] }) {
  return <Badge variant={REFUND_STATUS_VARIANT[status]}><span className="h-1.5 w-1.5 rounded-full bg-current" />{REFUND_STATUS_LABEL[status]}</Badge>;
}

export const fmtDateTime = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-US", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "—";

/** "Pay now" link for an order (renders nothing when payment is not possible). */
export function PayNowButton({ order, size = "sm", className, label, hideHint }: { order: Pick<ApiOrder, "id" | "status" | "paymentStatus" | "total">; size?: "sm" | "default"; className?: string; label?: string; hideHint?: boolean }) {
  const { requireProviderAccept } = usePaymentMethods();
  if (!canPayOrder(order)) return null;
  // Not accepted yet: show the button disabled with the reason instead of a link that would only fail.
  if (order.status === "PENDING" && requireProviderAccept) {
    return (
      <div className={className}>
        <Button size={size} disabled className="w-full"><CreditCard />{label ?? "Pay now"}</Button>
        {!hideHint && <p className="mt-1 text-[11px] leading-snug text-muted-foreground">Payment opens after the provider accepts your booking.</p>}
      </div>
    );
  }
  const retry = order.paymentStatus === "FAILED";
  return (
    <Button asChild size={size} className={className}>
      <Link href={checkoutHref(order.id)}><CreditCard />{label ?? (retry ? "Retry payment" : order.paymentStatus === "PENDING" ? "Continue payment" : "Pay now")}</Link>
    </Button>
  );
}

export function ReceiptButton({ payment, className, variant = "outline", size }: { payment: Pick<ApiPayment, "id" | "receiptNo">; className?: string; variant?: "outline" | "default" | "ghost"; size?: "sm" | "default" | "lg" }) {
  const [busy, setBusy] = useState(false);
  if (!payment.receiptNo) return null;
  return (
    <Button variant={variant} size={size} className={className} disabled={busy} onClick={async () => { setBusy(true); await openReceipt(() => paymentsApi.receiptHtml(payment.id)); setBusy(false); }}>
      <Receipt />{busy ? "Opening…" : "Download receipt"}
    </Button>
  );
}

/** Existing refund requests with their status and the reviewer's note. */
export function RefundList({ refunds }: { refunds: ApiRefund[] }) {
  if (refunds.length === 0) return null;
  return (
    <ul className="space-y-2.5">
      {refunds.map((r) => (
        <li key={r.id} className="rounded-xl border border-border p-3.5 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">{r.number} · {formatCurrency(r.amount)}</p>
            <RefundStatusBadge status={r.status} />
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Requested {fmtDateTime(r.createdAt)}{r.requestedByRole !== "CUSTOMER" ? ` · opened by ${r.requestedByRole === "SYSTEM" ? "the system (order cancelled)" : r.requestedByRole.toLowerCase()}` : ""}
          </p>
          {r.reason && <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap break-words text-xs text-muted-foreground">{htmlToText(r.reason)}</p>}
          {r.status === "REQUESTED" && <p className="mt-1.5 text-xs text-amber-700 dark:text-amber-400">Our team will review this shortly. You&apos;ll see the result here.</p>}
          {r.status === "PROCESSED" && <p className="mt-1.5 text-xs text-emerald-700 dark:text-emerald-400">Refunded {fmtDateTime(r.processedAt)}.</p>}
          {r.decisionNote && <p className={`mt-1.5 text-xs ${r.status === "REJECTED" ? "text-rose-700 dark:text-rose-400" : "text-muted-foreground"}`}><span className="font-semibold">Note from our team: </span>{r.decisionNote}</p>}
        </li>
      ))}
    </ul>
  );
}

/** Refund request: reason + optional partial amount (≤ refundable). */
export function RefundDialog({ payment, open, onOpenChange }: { payment: Pick<ApiPayment, "id" | "number" | "refundable" | "amount"> & { order: { id: string; number: string } }; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [reason, setReason] = useState("");
  const [partial, setPartial] = useState(false);
  const [amount, setAmount] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const req = useRequestRefund();

  const submit = () => {
    if (req.isPending) return;
    const text = reason.trim();
    if (text.length < 3) return setErr("Please tell us why you want a refund (at least 3 characters).");
    if (text.length > 1500) return setErr("Please keep the reason under 1,500 characters.");
    let value: number | undefined;
    if (partial) {
      value = Number(amount);
      if (!Number.isFinite(value) || value <= 0) return setErr("Enter an amount greater than 0.");
      if (!/^\d+(\.\d{1,2})?$/.test(amount.trim())) return setErr("Use at most 2 decimals.");
      if (value > payment.refundable) return setErr(`You can request at most ${formatCurrency(payment.refundable)}.`);
    }
    setErr(null);
    req.mutate({ orderId: payment.order.id, reason: textToHtml(text), amount: value }, {
      onSuccess: (r) => { toast.success(`Refund request ${r.number} sent`); setReason(""); setAmount(""); setPartial(false); onOpenChange(false); },
      onError: (e) => toast.error(e.message || "Could not send the refund request"),
    });
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !req.isPending && onOpenChange(v)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Request a refund</DialogTitle>
          <DialogDescription>Order {payment.order.number} · up to {formatCurrency(payment.refundable)} can be refunded. Our team reviews every request.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="rf-reason">Why are you asking for a refund?</Label>
            <Textarea id="rf-reason" className="mt-1.5" rows={4} maxLength={1500} value={reason} onChange={(e) => { setReason(e.target.value); setErr(null); }} placeholder="Describe what went wrong" />
            <p className="mt-1 text-right text-[10px] text-muted-foreground">{reason.length}/1500</p>
          </div>
          <div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-primary" checked={partial} onChange={(e) => { setPartial(e.target.checked); setErr(null); }} />Refund only part of the payment</label>
            {partial && (
              <div className="mt-2">
                <Input inputMode="decimal" placeholder={`Amount, max ${payment.refundable}`} value={amount} onChange={(e) => { setAmount(e.target.value); setErr(null); }} aria-label="Refund amount" />
              </div>
            )}
            {!partial && <p className="mt-1 text-xs text-muted-foreground">Leave unchecked to request the full {formatCurrency(payment.refundable)}.</p>}
          </div>
          <p className="flex items-start gap-2 rounded-lg bg-muted/60 p-3 text-xs text-muted-foreground"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />If you cancel an order you already paid for, a full refund request is opened for you automatically — you don&apos;t need to file one.</p>
          {err && <p role="alert" className="text-xs font-medium text-destructive">{err}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={req.isPending}>Close</Button>
          <Button onClick={submit} disabled={req.isPending}>{req.isPending ? "Sending…" : "Send request"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Whether a refund request can be filed now (online payments only, and at most one open/processed refund per order). */
export const canRequestRefund = (p: Pick<ApiPaymentDetail, "method" | "refundable" | "refunds">) =>
  p.method !== "CASH" && p.refundable > 0 && !p.refunds.some((r) => r.status === "REQUESTED" || r.status === "APPROVED" || r.status === "PROCESSED");

/**
 * "Payment" card for an order page: payment status, pay button, receipt, refund requests.
 * Finds the order's payment through the customer payments search (by order number).
 */
export function OrderPaymentPanel({ order }: { order: ApiOrder }) {
  const list = useMyPayments({ search: order.number, limit: 20, sort: "newest" });
  const mine = (list.data?.items ?? []).filter((p) => p.order.id === order.id);
  const shown = mine.find((p) => p.status === "PAID" || p.status === "PARTIALLY_REFUNDED" || p.status === "REFUNDED") ?? mine[0];
  const detail = useMyPayment(shown?.id);
  const [refundOpen, setRefundOpen] = useState(false);
  const p = detail.data;

  return (
    <section className="space-y-3 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Payment</h2>
        <OrderPayBadge status={order.paymentStatus} />
      </div>
      {list.isLoading || (shown && detail.isLoading) ? <Skeleton className="h-16 w-full rounded-xl" /> : (
        <>
          {p ? (
            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between"><dt className="text-muted-foreground">Payment</dt><dd className="font-medium">{p.number}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Method</dt><dd className="font-medium">{paidWithText(p)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Amount</dt><dd className="font-medium">{formatCurrency(p.amount)}</dd></div>
              {p.paidAt && <div className="flex justify-between"><dt className="text-muted-foreground">Paid</dt><dd className="font-medium">{fmtDateTime(p.paidAt)}</dd></div>}
              {p.refundedAmount > 0 && <div className="flex justify-between"><dt className="text-muted-foreground">Refunded</dt><dd className="font-medium">{formatCurrency(p.refundedAmount)}</dd></div>}
              {p.status === "FAILED" && p.failureReason && <p className="text-rose-700 dark:text-rose-400">Last attempt failed: {p.failureReason}</p>}
              {p.method === "CASH" && p.status === "PENDING" && <p className="text-muted-foreground">Pay the provider in cash when the service is done.</p>}
            </dl>
          ) : list.isError ? (
            <p className="text-xs text-muted-foreground">Payment details could not be loaded. <button className="font-semibold underline" onClick={() => list.refetch()}>Retry</button></p>
          ) : (
            <p className="text-xs text-muted-foreground">{order.status === "PENDING" ? "Payment opens once the provider accepts your request. The Pay button will be enabled then." : "No payment yet."}</p>
          )}
          {p && <RefundList refunds={p.refunds} />}
          <div className="flex flex-col gap-2">
            <PayNowButton order={order} size="default" className="w-full" label={`Pay ${formatCurrency(order.total)}`} hideHint />
            {p && <ReceiptButton payment={p} className="w-full justify-start" />}
            {p && canRequestRefund(p) && <Button variant="outline" className="w-full justify-start" onClick={() => setRefundOpen(true)}><RotateCcw />Request a refund</Button>}
            {p && <Button asChild variant="ghost" className="w-full justify-start"><Link href={`/account/payments/${p.id}`}>Payment details</Link></Button>}
          </div>
          {order.status === "CANCELLED" && order.paymentStatus === "PAID" && <p className="text-[11px] text-muted-foreground">This paid order was cancelled — a refund request was opened automatically and is waiting for review.</p>}
        </>
      )}
      {p && <RefundDialog payment={p} open={refundOpen} onOpenChange={setRefundOpen} />}
    </section>
  );
}

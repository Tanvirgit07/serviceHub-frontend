"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CreditCard, FileText, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AccountPage } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { formatCurrency } from "@/data/customerData";
import { PAYMENT_LABEL } from "@/features/orders/adapter";
import { statusOf } from "@/features/payments/api";
import { checkoutHref, paidWithText } from "@/features/payments/adapter";
import { useMyPayment } from "@/features/payments/hooks";
import { ErrorBox } from "../../_components/live/OrderBits";
import { PaymentStatusBadge, ReceiptButton, RefundDialog, RefundList, canRequestRefund, fmtDateTime } from "../../_components/live/PaymentBits";

export default function PaymentDetailLive({ paymentId }: { paymentId: string }) {
  const q = useMyPayment(paymentId);
  const [refundOpen, setRefundOpen] = useState(false);

  if (q.isLoading) return <AccountPage><Skeleton className="h-8 w-48" /><Skeleton className="h-80 w-full rounded-2xl" /></AccountPage>;
  if (q.isError || !q.data) {
    if (statusOf(q.error) === 404) return <AccountPage><EmptyState icon={FileText} title="Payment not found" description="This payment doesn't exist or isn't yours." action={<Button asChild><Link href="/account/payments">Back to payments</Link></Button>} /></AccountPage>;
    return <AccountPage><ErrorBox message={q.error?.message ?? "Something went wrong"} onRetry={() => q.refetch()} retrying={q.isFetching} /></AccountPage>;
  }
  const p = q.data;
  const retry = (p.status === "FAILED" || p.status === "PENDING") && p.order.status !== "CANCELLED" && p.order.status !== "NO_SHOW";

  return (
    <AccountPage>
      <Link href="/account/payments" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" />Back to payments</Link>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold tracking-tight">{p.number}</h1><PaymentStatusBadge status={p.status} /></div>
          <p className="mt-1 text-sm text-muted-foreground">{p.service.title} · {p.provider.name}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ReceiptButton payment={p} />
          {retry && <Button asChild><Link href={checkoutHref(p.order.id)}><CreditCard />{p.status === "FAILED" ? "Try again" : "Continue payment"}</Link></Button>}
          {canRequestRefund(p) && <Button variant="outline" onClick={() => setRefundOpen(true)}><RotateCcw />Request a refund</Button>}
        </div>
      </div>

      {p.status === "FAILED" && <p className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-3 text-sm text-rose-700 dark:text-rose-400">This payment failed{p.failureReason ? `: ${p.failureReason}` : ""}. You were not charged.</p>}
      {p.status === "PENDING" && <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300">{p.method === "CASH" ? "Pay the provider in cash when the service is done." : "This payment hasn't been confirmed yet."}</p>}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm lg:col-span-2">
          <h2 className="text-sm font-semibold">Payment details</h2>
          <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
            {([
              ["Amount", formatCurrency(p.amount)], ["Method", paidWithText(p)], ["Receipt no.", p.receiptNo ?? "Issued once paid"], ["Created", fmtDateTime(p.createdAt)],
              ["Paid", fmtDateTime(p.paidAt)], ...(p.failedAt ? [["Failed", fmtDateTime(p.failedAt)]] : []), ["Refunded so far", formatCurrency(p.refundedAmount)], ["Still refundable", formatCurrency(p.refundable)],
            ] as [string, string][]).map(([k, v]) => <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
          </dl>
        </section>
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h2 className="text-sm font-semibold">Order</h2>
          <p className="mt-3 text-sm font-semibold">{p.order.number}</p>
          <p className="text-xs text-muted-foreground">{p.order.scheduledAt ? new Date(p.order.scheduledAt).toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "—"} · {p.order.slot ?? "—"}</p>
          <Button asChild variant="outline" className="mt-4 w-full"><Link href={`/account/my-orders/${p.order.id}`}>View order</Link></Button>
        </section>
      </div>

      <section className="space-y-3 rounded-2xl border border-border bg-card p-5 shadow-sm">
        <h2 className="text-sm font-semibold">Refunds</h2>
        {p.refunds.length === 0 ? (
          <p className="text-sm text-muted-foreground">No refund requests. {p.refundable > 0 ? "If something went wrong with the service you can request a refund above." : "Paid orders that you cancel get an automatic refund request."}</p>
        ) : <RefundList refunds={p.refunds} />}
      </section>
      <RefundDialog payment={p} open={refundOpen} onOpenChange={setRefundOpen} />
    </AccountPage>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Check, CreditCard, Download, FileText, LifeBuoy, MapPin, Mail, MessageCircle, Paperclip, Phone, Star, Calendar, Clock, XCircle, Ban } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DashboardPage } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/customer/StatusBadge";
import { getStoredOrderById, type OrderItem } from "@/data/ordersData";
import { formatCurrency, formatDate } from "@/data/customerData";
import { CancelDialog } from "../../_components/CancelDialog";
import { cn } from "@/lib/utils";

const STEPS = ["Request sent", "Provider accepted", "Service scheduled", "In service", "Completed"];

function stepIndex(o: OrderItem): number {
  if (o.status === "PENDING") return 0;
  if (o.status === "CONFIRMED") return 2;
  if (o.status === "COMPLETED") return 4;
  return 0;
}

async function downloadReceipt(o: OrderItem) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  doc.setFontSize(20); doc.text("ServiceHub", 20, 24);
  doc.setFontSize(11); doc.text(o.paymentStatus === "PAID" ? "Payment Receipt" : "Invoice", 20, 32);
  doc.setFontSize(10);
  const rows: [string, string][] = [
    ["Order", o.orderNumber], ["Service", o.serviceTitle], ["Provider", o.provider.name],
    ["Scheduled", `${o.scheduledDate}, ${o.scheduledTimeSlot}`], ["Address", o.customer.address],
    ["Service price", formatCurrency(o.price)], ["Platform fee", formatCurrency(o.platformFee)],
    ["Total", formatCurrency(o.totalAmount)], ["Payment method", o.paymentMethod], ["Payment status", o.paymentStatus],
  ];
  rows.forEach(([k, v], i) => { doc.text(k, 20, 48 + i * 9); doc.text(String(v), 70, 48 + i * 9); });
  doc.save(`${o.orderNumber}-${o.paymentStatus === "PAID" ? "receipt" : "invoice"}.pdf`);
}

export default function OrderDetails({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<OrderItem | null | undefined>(undefined);
  const [cancelOpen, setCancelOpen] = useState(false);
  const load = () => setOrder(getStoredOrderById(orderId) ?? null);
  useEffect(load, [orderId]);

  if (order === undefined) return <DashboardPage><div className="h-96 animate-pulse rounded-2xl bg-muted" /></DashboardPage>;
  if (order === null) return (
    <DashboardPage><EmptyState icon={FileText} title="Order not found" description="This order doesn't exist or was removed." action={<Button asChild><Link href="/account/my-orders">Back to orders</Link></Button>} /></DashboardPage>
  );

  const cancelled = order.status === "CANCELLED";
  const idx = stepIndex(order);
  const canCancel = order.status === "PENDING" || order.status === "CONFIRMED";
  const payNow = order.paymentStatus === "PENDING" && !cancelled;

  return (
    <DashboardPage>
      <Link href="/account/my-orders" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" />Back to orders</Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold tracking-tight">{order.orderNumber}</h1><OrderStatusBadge status={order.status} /><PaymentStatusBadge status={order.paymentStatus} /></div>
          <p className="mt-1 text-sm text-muted-foreground">Placed on {formatDate(order.bookingDate)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {payNow && <Button asChild><Link href={`/checkout?order=${order.orderNumber}`}><CreditCard />Pay now</Link></Button>}
          {order.status === "COMPLETED" && <Button asChild variant="outline"><Link href={`/account/reviews?review=${order.orderNumber}`}><Star />Leave a review</Link></Button>}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="flex gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-muted"><Image src={order.serviceImage} alt="" fill sizes="96px" className="object-cover" /></div>
            <div className="min-w-0"><p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{order.category}</p><Link href={`/services/${order.serviceId}`} className="mt-1 block text-lg font-semibold hover:underline">{order.serviceTitle}</Link><p className="mt-1 text-sm text-muted-foreground">by {order.provider.name}</p></div>
          </section>

          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="text-sm font-semibold">Order status</h2>
            {cancelled ? (
              <div className="mt-4 flex items-center gap-3 rounded-xl bg-rose-500/10 p-4 text-rose-700 dark:text-rose-400"><XCircle className="h-5 w-5" /><div><p className="text-sm font-semibold">This order was cancelled</p><p className="text-xs opacity-80">{order.paymentStatus === "REFUNDED" ? "Your payment has been refunded." : "No charges were made."}</p></div></div>
            ) : (
              <ol className="mt-5 space-y-0">
                {STEPS.map((s, i) => {
                  const done = i < idx || (order.status === "COMPLETED" && i <= idx);
                  const current = i === idx && order.status !== "COMPLETED";
                  return (
                    <li key={s} className="relative flex gap-4 pb-6 last:pb-0">
                      {i < STEPS.length - 1 && <span className={cn("absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-px", i < idx ? "bg-emerald-500" : "bg-border")} />}
                      <span className={cn("z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold", done && "border-emerald-500 bg-emerald-500 text-white", current && "border-primary bg-primary text-primary-foreground ring-4 ring-primary/10", !done && !current && "border-border bg-background text-muted-foreground")}>{done ? <Check className="h-3.5 w-3.5" /> : i + 1}</span>
                      <div className="pt-0.5"><p className={cn("text-sm font-medium", !done && !current && "text-muted-foreground")}>{s}</p>{current && <p className="text-[11px] text-muted-foreground">Current step</p>}</div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <h2 className="text-sm font-semibold">Schedule & location</h2>
              <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
                <li className="flex gap-2"><Calendar className="mt-0.5 h-4 w-4 shrink-0" /><span className="text-foreground">{formatDate(order.scheduledDate, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span></li>
                <li className="flex gap-2"><Clock className="mt-0.5 h-4 w-4 shrink-0" />{order.scheduledTimeSlot}</li>
                <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0" />{order.customer.address}</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <h2 className="text-sm font-semibold">Your requirements</h2>
              <p className="mt-3 text-sm text-muted-foreground">{order.customer.notes || "No special instructions."}</p>
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground"><Paperclip className="h-3.5 w-3.5" />No attachments uploaded</div>
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="text-sm font-semibold">Provider</h2>
            <div className="mt-3 flex items-center gap-3">
              <div className="relative h-12 w-12 overflow-hidden rounded-full bg-muted"><Image src={order.provider.avatar} alt="" fill sizes="48px" className="object-cover" /></div>
              <div><Link href={`/providers/${order.provider.id}`} className="text-sm font-semibold hover:underline">{order.provider.name}</Link><p className="flex items-center gap-1 text-xs text-muted-foreground"><Star className="h-3 w-3 fill-amber-400 text-amber-400" />{order.provider.rating.toFixed(1)}</p></div>
            </div>
            <ul className="mt-3 space-y-1.5 text-xs text-muted-foreground"><li className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" />{order.provider.phone}</li><li className="flex items-center gap-2"><Mail className="h-3.5 w-3.5" />{order.provider.email}</li></ul>
            <Button asChild variant="outline" className="mt-4 w-full"><Link href="/account/messages"><MessageCircle />Message provider</Link></Button>
          </section>

          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="text-sm font-semibold">Payment summary</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Service price</dt><dd>{formatCurrency(order.price)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Platform fee</dt><dd>{formatCurrency(order.platformFee)}</dd></div>
              <div className="flex justify-between border-t border-border pt-2 font-bold"><dt>Total</dt><dd>{formatCurrency(order.totalAmount)}</dd></div>
              <div className="flex justify-between text-xs"><dt className="text-muted-foreground">Method</dt><dd>{order.paymentMethod}</dd></div>
            </dl>
            {payNow && <Button asChild className="mt-4 w-full"><Link href={`/checkout?order=${order.orderNumber}`}>Pay {formatCurrency(order.totalAmount)}</Link></Button>}
          </section>

          <section className="space-y-2 rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="mb-1 text-sm font-semibold">Actions</h2>
            <Button variant="outline" className="w-full justify-start" onClick={() => downloadReceipt(order).then(() => toast.success("Downloaded")).catch(() => toast.error("Could not generate PDF"))}><Download />{order.paymentStatus === "PAID" ? "Download receipt" : "Download invoice"}</Button>
            <Button asChild variant="outline" className="w-full justify-start"><Link href={`/account/support/new?order=${order.orderNumber}`}><LifeBuoy />Contact support</Link></Button>
            {canCancel && <Button variant="outline" className="w-full justify-start text-destructive hover:text-destructive" onClick={() => setCancelOpen(true)}><Ban />Cancel order</Button>}
            {canCancel && <p className="pt-1 text-[11px] leading-relaxed text-muted-foreground">Free cancellation up to 24 hours before the scheduled time.</p>}
          </section>
        </div>
      </div>
      <CancelDialog order={order} open={cancelOpen} onOpenChange={setCancelOpen} onDone={load} />
    </DashboardPage>
  );
}

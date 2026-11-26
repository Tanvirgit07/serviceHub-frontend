"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, ShoppingBag, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AccountPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/customer/StatusBadge";
import { getStoredOrders, type OrderItem } from "@/data/ordersData";
import { formatCurrency, formatDate } from "@/data/customerData";
import { cn } from "@/lib/utils";

const TABS = ["ALL", "PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"] as const;

export default function MyOrders() {
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [tab, setTab] = useState<(typeof TABS)[number]>("ALL");
  const [q, setQ] = useState("");
  useEffect(() => setOrders(getStoredOrders()), []);

  const counts = (t: string) => (t === "ALL" ? orders.length : orders.filter((o) => o.status === t).length);
  const list = useMemo(() => orders.filter((o) => {
    const s = q.trim().toLowerCase();
    return (tab === "ALL" || o.status === tab) && (!s || [o.serviceTitle, o.orderNumber, o.provider.name].some((v) => v.toLowerCase().includes(s)));
  }), [orders, tab, q]);

  const payNow = (o: OrderItem) => o.paymentStatus === "PENDING" && o.status !== "CANCELLED";

  return (
    <AccountPage>
      <PageHeader title="My Orders" description="Track every service you've requested, paid for and completed."
        actions={<Button asChild><Link href="/services">New booking</Link></Button>} />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1">
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)} className={cn("flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors", tab === t ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              {t === "ALL" ? "All" : t.toLowerCase()}
              <span className={cn("rounded-full px-1.5 text-[10px]", tab === t ? "bg-primary-foreground/20" : "bg-muted")}>{counts(t)}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full lg:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order, service, provider" className="pl-9" />
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState icon={ShoppingBag} title="No orders found" description="Try another filter or book your first service." action={<Button asChild><Link href="/services">Explore services</Link></Button>} />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-border bg-card shadow-sm md:block">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>{["Order", "Service", "Provider", "Date", "Amount", "Status", ""].map((h) => <th key={h} className={`px-4 py-3 font-semibold ${h === "Amount" ? "pr-8 lg:pr-12" : h === "Status" ? "pl-8 lg:pl-12" : ""}`}>{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {list.map((o) => (
                  <tr key={o.id} className="transition-colors hover:bg-muted/30">
                    <td className="px-4 py-3 text-xs font-semibold">{o.orderNumber}</td>
                    <td className="px-4 py-3"><div className="flex items-center gap-3"><div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-muted"><Image src={o.serviceImage} alt="" fill sizes="40px" className="object-cover" /></div><span className="line-clamp-1 max-w-[200px] font-medium">{o.serviceTitle}</span></div></td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{o.provider.name}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(o.bookingDate)}</td>
                    <td className="px-4 py-3 pr-8 font-semibold lg:pr-12">{formatCurrency(o.totalAmount)}</td>
                    <td className="px-4 py-3 pl-8 lg:pl-12"><div className="flex flex-col items-start gap-1"><OrderStatusBadge status={o.status} /><PaymentStatusBadge status={o.paymentStatus} /></div></td>
                    <td className="px-4 py-3"><div className="flex justify-end gap-2">
                      {payNow(o) && <Button asChild size="sm"><Link href={`/checkout?order=${o.orderNumber}`}><CreditCard />Pay now</Link></Button>}
                      <Button asChild size="sm" variant="outline"><Link href={`/account/my-orders/${o.id}`}>Details</Link></Button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {list.map((o) => (
              <div key={o.id} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                <div className="flex gap-3">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-muted"><Image src={o.serviceImage} alt="" fill sizes="56px" className="object-cover" /></div>
                  <div className="min-w-0 flex-1"><p className="line-clamp-2 text-sm font-semibold">{o.serviceTitle}</p><p className="text-[11px] text-muted-foreground">{o.orderNumber} · {o.provider.name}</p></div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2"><OrderStatusBadge status={o.status} /><PaymentStatusBadge status={o.paymentStatus} /><span className="ml-auto text-sm font-bold">{formatCurrency(o.totalAmount)}</span></div>
                <div className="mt-3 flex gap-2">
                  {payNow(o) && <Button asChild size="sm" className="flex-1"><Link href={`/checkout?order=${o.orderNumber}`}>Pay now</Link></Button>}
                  <Button asChild size="sm" variant="outline" className="flex-1"><Link href={`/account/my-orders/${o.id}`}>View details</Link></Button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </AccountPage>
  );
}

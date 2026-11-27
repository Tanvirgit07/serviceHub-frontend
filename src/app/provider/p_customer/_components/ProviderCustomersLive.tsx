"use client";

import React, { useState } from "react";
import { DollarSign, HeartHandshake, ShoppingBag, Users } from "lucide-react";
import { DashboardPage } from "@/components/customer/PageHeader";
import CustomerListLive from "@/components/provider-crm/CustomerListLive";
import CustomerSheetLive, { money } from "@/components/provider-crm/CustomerSheetLive";
import { useCustomers } from "@/features/provider-crm/hooks";

/** Customer List backed by the real API: every person who booked you, with lifetime value and segment. */
export default function ProviderCustomersLive() {
  const [open, setOpen] = useState<string | null>(null);
  const stats = useCustomers({ page: 1, limit: 1 });
  const t = stats.data?.meta.totals;
  const regulars = (stats.data?.meta.counts.REGULAR ?? 0) + (stats.data?.meta.counts.VIP ?? 0);
  const STATS = [
    { icon: Users, label: "Customers", value: String(t?.customers ?? 0) },
    { icon: HeartHandshake, label: "Regulars & VIPs", value: String(regulars) },
    { icon: DollarSign, label: "Lifetime revenue", value: money(t?.revenue ?? 0) },
    { icon: ShoppingBag, label: "Avg. per customer", value: money(t?.averageValue ?? 0) },
  ];
  return (
    <DashboardPage>
      <div><h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Customers</h1><p className="mt-1 text-sm text-muted-foreground">Everyone who booked your services, with their value to your business.</p></div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STATS.map((s) => <div key={s.label} className="flex items-center gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-2xs sm:p-5"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><s.icon className="h-5 w-5" /></span><div><p className="text-2xl font-extrabold leading-none">{s.value}</p><p className="mt-1 text-xs text-muted-foreground">{s.label}</p></div></div>)}
      </div>
      <CustomerListLive onOpen={setOpen} />
      <CustomerSheetLive customerId={open} onClose={() => setOpen(null)} />
    </DashboardPage>
  );
}

"use client";

import React, { useState } from "react";
import { DollarSign, HeartHandshake, ShoppingBag, Users } from "lucide-react";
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
    <div className="p-6">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Customers</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Everyone who booked your services, with their value to your business.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="flex items-center gap-3.5 rounded-md border border-border/80 bg-card p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                <s.icon className="h-5 w-5" />
              </span>
              <div>
                {stats.isLoading ? (
                  <div className="h-7 w-14 animate-pulse rounded bg-muted" />
                ) : (
                  <p className="text-2xl font-bold leading-none text-foreground tabular-nums">{s.value}</p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        <CustomerListLive onOpen={setOpen} />
        <CustomerSheetLive customerId={open} onClose={() => setOpen(null)} />
      </div>
    </div>
  );
}

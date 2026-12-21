"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, RefreshCw, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/customer/StatCard";
import { EmptyState } from "@/components/customer/EmptyState";
import { staffPortalApi } from "@/features/staff/api";

export default function StaffEarningsPage() {
  const earningsQ = useQuery({
    queryKey: ["staff", "earnings"],
    queryFn: staffPortalApi.earnings,
    retry: 1,
  });

  if (earningsQ.isLoading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="h-7 w-52 animate-pulse rounded bg-muted" />
          <div className="h-4 w-80 max-w-full animate-pulse rounded bg-muted/60" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-md border bg-card p-4" />
          ))}
        </div>
        <div className="rounded-md border bg-card">
          <div className="border-b px-5 py-4"><div className="h-5 w-48 animate-pulse rounded bg-muted" /></div>
          <div className="divide-y">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between px-5 py-4">
                <div className="space-y-1.5">
                  <div className="h-4 w-44 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-28 animate-pulse rounded bg-muted/60" />
                </div>
                <div className="h-5 w-20 animate-pulse rounded bg-muted" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (earningsQ.isError || !earningsQ.data) {
    return (
      <EmptyState
        icon={Wallet}
        title="Could not load earnings"
        description={earningsQ.error?.message || "Please try again."}
        action={
          <Button onClick={() => earningsQ.refetch()} className="gap-2 rounded-md">
            <RefreshCw className="h-4 w-4" />
            Try again
          </Button>
        }
      />
    );
  }

  const data = earningsQ.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Wallet &amp; Earnings</h1>
        <p className="text-sm text-muted-foreground">
          Your equal share from completed services accumulates here. Withdraw or settle with your agency anytime (weekly, monthly, or as needed).
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard label="Wallet Balance (Unpaid)" value={`$${data.unpaidTotal.toFixed(2)}`} icon={Clock} tone="amber" />
        <StatCard label="Total Withdrawn / Paid" value={`$${data.paidTotal.toFixed(2)}`} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Completed Jobs" value={data.completedJobs} icon={Wallet} />
      </div>

      <div className="rounded-md border border-border/80 bg-card">
        <div className="border-b px-5 py-4">
          <h2 className="font-semibold">Payment & Commission Ledger</h2>
        </div>

        {data.entries.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No ledger entries yet. Completed commission/per-job bookings and salary payouts recorded by your agency will show up here.
          </div>
        ) : (
          <div className="divide-y">
            {data.entries.map((e) => (
              <div key={e.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{e.note || e.type}</span>
                    {e.orderNumber && (
                      <Badge variant="outline" className="font-mono text-[11px]">
                        {e.orderNumber}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {new Date(e.createdAt).toLocaleDateString()} · {e.type}
                    {e.paidAt ? ` · Paid ${new Date(e.paidAt).toLocaleDateString()}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <Badge variant={e.status === "PAID" ? "secondary" : "default"}>
                    {e.status === "PAID" ? "Paid" : "Unpaid"}
                  </Badge>
                  <span className="font-semibold tabular-nums">${e.amount.toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

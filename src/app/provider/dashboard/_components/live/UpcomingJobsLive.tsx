"use client";

import React from "react";
import Link from "next/link";
import { Timer } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ApiOrder } from "@/features/provider-orders/api";
import { STATUS_META, Skel, fmtDay, money } from "@/features/provider-orders/shared";

export default function UpcomingJobsLive({ loading, error, retry, orders }: { loading: boolean; error: boolean; retry: () => void; orders: ApiOrder[] }) {
  if (loading) return <div className="space-y-3 p-5">{[0, 1, 2].map((i) => <Skel key={i} className="h-14" />)}</div>;
  if (error) return <p className="p-6 text-sm text-muted-foreground">Could not load your jobs. <button type="button" onClick={retry} className="font-semibold text-primary hover:underline">Try again</button></p>;
  if (orders.length === 0) return <p className="p-6 text-sm text-muted-foreground">No upcoming jobs right now.</p>;
  return (
    <ul className="divide-y divide-border/60">
      {orders.map((o) => (
        <li key={o.id}>
          <Link href={`/provider/p_orders/${o.id}`} className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-muted/40">
            <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900">
              <span className="text-[10px] font-bold uppercase">{fmtDay(o.date, { month: "short" })}</span>
              <span className="text-lg font-bold leading-none">{o.date ? Number(o.date.slice(8, 10)) : "-"}</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{o.service.title}</p>
              <p className="flex items-center gap-1 truncate text-xs text-muted-foreground"><Timer className="h-3 w-3" />{o.slot ?? "Time not set"} · {o.customer.name}</p>
            </div>
            <div className="text-right"><p className="text-sm font-bold">{money(o.total)}</p>
              <Badge variant={o.status === "PENDING" ? "warning" : o.status === "IN_PROGRESS" ? "info" : "info"}>{STATUS_META[o.status].label.replace(" action", "")}</Badge></div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

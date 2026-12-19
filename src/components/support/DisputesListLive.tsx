"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight, Scale } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useMyDisputes } from "@/features/support/hooks";
import { DISPUTE_CHIP, DISPUTE_LABEL, day } from "./helpers";

/** Small "My disputes" list for the Help & Support pages. Renders nothing when there are none. */
export default function DisputesListLive({ basePath }: { basePath: string }) {
  const q = useMyDisputes();
  const items = q.data?.items ?? [];
  if (q.isLoading) {
    return (
      <section className="space-y-3">
        <Skeleton className="h-5 w-32" />
        <div className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/80 bg-card">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between gap-4 p-4">
              <div className="space-y-2 flex-1">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-1/3" />
              </div>
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
          ))}
        </div>
      </section>
    );
  }
  if (items.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-base font-bold">My disputes</h2>
      <ul className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/80 bg-card">
        {items.map((d) => (
          <li key={d.id}>
            <Link href={`${basePath}/${d.id}`} className="flex items-center gap-3 p-4 transition-colors hover:bg-muted/50">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted"><Scale className="h-5 w-5 text-muted-foreground" /></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{d.reasonLabel} · {d.order.service}</span><span className="block truncate text-xs text-muted-foreground">{d.number} · Order {d.order.number} · opened {day(d.createdAt)}</span></span>
              <span className={cn("rounded-full px-3 py-1 text-xs font-bold", DISPUTE_CHIP[d.status])}>{DISPUTE_LABEL[d.status]}</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

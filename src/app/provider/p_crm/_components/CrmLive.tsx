"use client";

import React, { useState } from "react";
import { AlertTriangle, BellRing, Check, Crown, Repeat, UserMinus, UserPlus } from "lucide-react";
import CustomerListLive from "@/components/provider-crm/CustomerListLive";
import CustomerSheetLive, { day, money } from "@/components/provider-crm/CustomerSheetLive";
import { cn } from "@/lib/utils";
import { useCrmActions, useDueFollowUps, useSegments } from "@/features/provider-crm/hooks";
import type { Segment } from "@/features/provider-crm/api";

const STYLE: Record<Segment, { icon: React.ElementType; tone: string }> = {
  VIP: { icon: Crown, tone: "bg-violet-500/10 text-violet-600 dark:text-violet-400" },
  REGULAR: { icon: Repeat, tone: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  NEW: { icon: UserPlus, tone: "bg-blue-500/10 text-blue-600 dark:text-blue-400" },
  AT_RISK: { icon: AlertTriangle, tone: "bg-rose-500/10 text-rose-600 dark:text-rose-400" },
  LAPSED: { icon: UserMinus, tone: "bg-muted text-muted-foreground" },
};

/** CRM: segment overview (with the rules), follow-ups that are due, and the customer list. */
export default function CrmLive() {
  const [open, setOpen] = useState<string | null>(null);
  const [seg, setSeg] = useState<"ALL" | Segment>("ALL");
  const segments = useSegments();
  const due = useDueFollowUps();
  const act = useCrmActions();

  return (
    <div className="p-6">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">CRM</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Segment your customers, keep private notes and never forget a follow-up.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {segments.isLoading
            ? Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="space-y-2.5 rounded-md border border-border/80 bg-card p-4">
                  <div className="flex items-center justify-between">
                    <div className="h-9 w-9 animate-pulse rounded-md bg-muted" />
                    <div className="h-7 w-12 animate-pulse rounded bg-muted" />
                  </div>
                  <div className="h-4 w-20 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-full animate-pulse rounded bg-muted" />
                </div>
              ))
            : (segments.data ?? []).map((s) => {
                const st = STYLE[s.segment];
                return (
                  <button
                    key={s.segment}
                    type="button"
                    onClick={() => setSeg(seg === s.segment ? "ALL" : s.segment)}
                    className={cn(
                      "flex flex-col justify-between rounded-md border bg-card p-4 text-left transition-colors hover:border-border",
                      seg === s.segment ? "border-primary ring-1 ring-primary" : "border-border/80",
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-3">
                      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-md", st.tone)}>
                        <st.icon className="h-4 w-4" />
                      </span>
                      <p className="text-2xl font-bold leading-none text-foreground tabular-nums">{s.customers}</p>
                    </div>
                    <div className="mt-3">
                      <p className="text-sm font-semibold text-foreground">{s.label}</p>
                      <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{s.rule}</p>
                      <p className="mt-2 text-xs font-medium text-foreground/70 tabular-nums">
                        {money(s.lifetimeValue)} lifetime
                      </p>
                    </div>
                  </button>
                );
              })}
        </div>

        <section className="overflow-hidden rounded-md border border-border/80 bg-card">
          <div className="flex items-center gap-3 border-b border-border/70 bg-muted/20 px-5 py-3.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-muted text-foreground">
              <BellRing className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-foreground sm:text-base">Follow-ups</h2>
              <p className="text-xs text-muted-foreground">
                {due.data ? `${due.data.items.length} open${due.data.overdue ? ` · ${due.data.overdue} overdue` : ""}` : "Loading..."}
              </p>
            </div>
          </div>
          <div className="p-4 sm:p-5">
            {due.isLoading ? (
              <div className="grid gap-2 md:grid-cols-2">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div key={i} className="h-16 animate-pulse rounded-md bg-muted" />
                ))}
              </div>
            ) : (due.data?.items.length ?? 0) === 0 ? (
              <p className="py-3 text-center text-sm text-muted-foreground">
                Nothing to follow up on. Open a customer to schedule one.
              </p>
            ) : (
              <ul className="grid gap-2 md:grid-cols-2">
                {due.data!.items.map((f) => (
                  <li
                    key={f.id}
                    className={cn(
                      "flex items-start gap-3 rounded-md border p-3",
                      f.overdue ? "border-rose-500/40 bg-rose-500/5" : "border-border/80",
                    )}
                  >
                    <button
                      type="button"
                      aria-label="Mark done"
                      onClick={() => act.updateFollowUp.mutate({ id: f.id, done: true })}
                      className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border border-border hover:border-emerald-500 hover:bg-emerald-500/10"
                    >
                      <Check className="h-3.5 w-3.5 text-transparent hover:text-emerald-600" />
                    </button>
                    <button type="button" onClick={() => setOpen(f.customerId)} className="min-w-0 flex-1 text-left">
                      <p className="truncate text-sm font-semibold text-foreground">{f.customerName}</p>
                      <p className="truncate text-xs text-muted-foreground">{f.note}</p>
                      <p className={cn("text-[11px]", f.overdue ? "font-semibold text-rose-600" : "text-muted-foreground")}>
                        {f.overdue ? "Overdue · " : ""}
                        {day(f.dueAt)}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <CustomerListLive onOpen={setOpen} segment={seg} onSegment={setSeg} />
        <CustomerSheetLive customerId={open} onClose={() => setOpen(null)} />
      </div>
    </div>
  );
}

"use client";

import React from "react";
import { Check, CloudSun, Moon, RefreshCw, Sun, CalendarX2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSlots } from "@/features/orders/hooks";
import { slotReasonText, slotStartHour } from "@/features/orders/adapter";
import type { ApiSlot } from "@/features/orders/api";
import { cn } from "@/lib/utils";

const PERIODS = [
  { key: "morning", label: "Morning", icon: Sun, match: (h: number) => h < 12 },
  { key: "afternoon", label: "Afternoon", icon: CloudSun, match: (h: number) => h >= 12 && h < 16 },
  { key: "evening", label: "Evening", icon: Moon, match: (h: number) => h >= 16 },
] as const;

/**
 * Live time-slot grid for one service + day (GET /services/:id/slots). Labels are shown exactly as the API returns them
 * (platform-local time). Unavailable slots are disabled with a short reason.
 */
export function SlotPicker({ serviceId, date, value, onChange }: { serviceId: string; date: string; value: string; onChange: (slot: ApiSlot) => void }) {
  const q = useSlots(serviceId, date);

  if (!date) {
    return <p className="rounded-xl border border-dashed border-border bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">Choose a date on the calendar to see the available times.</p>;
  }
  if (q.isLoading) {
    return <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-xl" />)}</div>;
  }
  if (q.isError) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4 text-sm">
        <p className="font-semibold text-rose-700 dark:text-rose-400">{q.error.message || "Could not load time slots"}</p>
        <Button type="button" size="sm" variant="outline" className="mt-3 gap-1.5" onClick={() => q.refetch()} disabled={q.isFetching}><RefreshCw className="h-3.5 w-3.5" />Try again</Button>
      </div>
    );
  }
  const slots = q.data ?? [];
  if (slots.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-dashed border-border bg-muted/40 p-4 text-sm text-muted-foreground">
        <CalendarX2 className="h-5 w-5 shrink-0" />The provider does not work on this day. Please pick another date.
      </div>
    );
  }
  const freeCount = slots.filter((s) => s.available).length;

  return (
    <div className="space-y-4">
      {freeCount === 0 && <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-700 dark:text-amber-400">No time is open on this day. Try another date.</p>}
      {PERIODS.map((p) => {
        const list = slots.filter((s) => p.match(slotStartHour(s)));
        if (!list.length) return null;
        const Icon = p.icon;
        return (
          <div key={p.key}>
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground"><Icon className="h-3.5 w-3.5" />{p.label}</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {list.map((s) => {
                const on = value === s.start;
                return (
                  <button
                    key={s.start} type="button" disabled={!s.available} onClick={() => onChange(s)} aria-pressed={on} aria-label={`Time slot ${s.label}${s.available ? "" : `, ${slotReasonText(s)}`}`}
                    className={cn(
                      "relative flex flex-col items-center justify-center rounded-xl border px-3 py-2 text-[13px] font-semibold tabular-nums transition-all",
                      on ? "border-primary bg-primary text-primary-foreground shadow-md shadow-primary/25"
                        : s.available ? "border-border bg-background hover:border-primary/50 hover:bg-primary/5"
                        : "cursor-not-allowed border-dashed border-border bg-muted/40 text-muted-foreground"
                    )}
                  >
                    <span className={cn(!s.available && "line-through decoration-muted-foreground/40")}>{s.label}</span>
                    {!s.available && <span className="text-[10px] font-medium no-underline">{slotReasonText(s)}</span>}
                    {on && <Check className="absolute right-2 top-2 h-3.5 w-3.5" />}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

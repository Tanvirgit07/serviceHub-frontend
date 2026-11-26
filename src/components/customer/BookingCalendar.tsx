"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fromIso = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

/**
 * Month-grid date picker for the booking flow.
 * Days before `min` and after `max` are disabled. Values are `YYYY-MM-DD` strings.
 */
export function BookingCalendar({
  value,
  onChange,
  min,
  max,
  className,
}: {
  value: string;
  onChange: (iso: string) => void;
  min: string;
  max: string;
  className?: string;
}) {
  const todayIso = iso(new Date());
  const [view, setView] = useState(() => {
    const base = value ? fromIso(value) : fromIso(min);
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  const cells = useMemo(() => {
    const first = new Date(view.getFullYear(), view.getMonth(), 1);
    const lead = first.getDay();
    const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    const out: (string | null)[] = Array(lead).fill(null);
    for (let d = 1; d <= days; d++) out.push(iso(new Date(view.getFullYear(), view.getMonth(), d)));
    while (out.length % 7) out.push(null);
    return out;
  }, [view]);

  const minMonth = fromIso(min);
  const maxMonth = fromIso(max);
  const canPrev = view.getFullYear() * 12 + view.getMonth() > minMonth.getFullYear() * 12 + minMonth.getMonth();
  const canNext = view.getFullYear() * 12 + view.getMonth() < maxMonth.getFullYear() * 12 + maxMonth.getMonth();

  const shift = (n: number) => setView((v) => new Date(v.getFullYear(), v.getMonth() + n, 1));

  return (
    <div className={cn("select-none", className)}>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-bold">{view.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => shift(-1)}
            disabled={!canPrev}
            aria-label="Previous month"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => shift(1)}
            disabled={!canNext}
            aria-label="Next month"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-35"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((w) => (
          <div key={w} className="pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {w}
          </div>
        ))}
        {cells.map((c, i) => {
          if (!c) return <div key={`b${i}`} />;
          const disabled = c < min || c > max;
          const selected = c === value;
          const isToday = c === todayIso;
          return (
            <button
              key={c}
              type="button"
              disabled={disabled}
              onClick={() => onChange(c)}
              aria-label={fromIso(c).toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              aria-pressed={selected}
              className={cn(
                "relative flex aspect-square items-center justify-center rounded-xl text-sm font-medium transition-all",
                selected && "bg-primary font-bold text-primary-foreground shadow-md shadow-primary/30",
                !selected && !disabled && "hover:bg-primary/10 hover:text-primary",
                disabled && "cursor-not-allowed text-muted-foreground/40",
                isToday && !selected && "ring-1 ring-primary/40"
              )}
            >
              {Number(c.slice(8))}
              {isToday && <span className={cn("absolute bottom-1 h-1 w-1 rounded-full", selected ? "bg-primary-foreground" : "bg-primary")} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

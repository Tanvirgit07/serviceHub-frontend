"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CalendarOff, Info, Loader2, Plus, RotateCcw, ShieldOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useAvailability, useAvailabilityMutations } from "@/features/provider-orders/hooks";
import type { Availability, DayHours, Weekday } from "@/features/provider-orders/api";
import { PageError, Skel, fmtDay } from "@/features/provider-orders/shared";

const DAYS: Weekday[] = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
type Draft = Partial<Record<Weekday, DayHours>>;

function HoursForm({ data }: { data: Availability }) {
  const { save } = useAvailabilityMutations();
  const [draft, setDraft] = useState<Draft>(data.override ?? {});
  const [error, setError] = useState("");
  const dirty = JSON.stringify(draft) !== JSON.stringify(data.override ?? {});
  const customCount = Object.keys(data.override ?? {}).length;

  const view = (d: Weekday): DayHours => draft[d] ?? data.hours[d];
  const set = (d: Weekday, patch: Partial<DayHours>) => {
    setError("");
    setDraft((p) => ({ ...p, [d]: { ...view(d), ...patch } }));
  };
  const clearDay = (d: Weekday) =>
    setDraft((p) => {
      const n = { ...p };
      delete n[d];
      return n;
    });

  const submit = () => {
    const bad = DAYS.find((d) => draft[d]?.open && draft[d]!.from >= draft[d]!.to);
    if (bad) return setError(`${bad}: the opening time must be earlier than the closing time.`);
    save.mutate(draft, {
      onSuccess: () => {
        setError("");
      },
    });
  };
  const reset = () => save.mutate({}, { onSuccess: () => setDraft({}) });

  return (
    <div className="space-y-4">
      <p className="flex gap-2 rounded-md bg-muted/40 p-3.5 text-xs leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-foreground/70" />
        <span>
          Your normal opening hours, the gap between jobs and the daily booking limit are set in{" "}
          <Link href="/provider/p_settings" className="font-semibold text-primary hover:underline">
            Business Settings
          </Link>
          . Use this list only when a weekday should differ from those hours.
        </span>
      </p>
      <ul className="space-y-2 text-sm">
        {DAYS.map((d) => {
          const h = view(d);
          const custom = Boolean(draft[d]);
          return (
            <li
              key={d}
              className={cn(
                "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md px-3.5 py-2.5",
                custom ? "bg-primary/5 ring-1 ring-primary/25" : "bg-muted/40",
              )}
            >
              <span className="w-24 text-xs font-semibold sm:text-sm">{d}</span>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <Switch checked={h.open} onCheckedChange={(v) => set(d, { open: v })} aria-label={`${d} open`} />
                {h.open ? "Open" : "Closed"}
              </label>
              {h.open ? (
                <span className="flex items-center gap-2">
                  <Input
                    type="time"
                    value={h.from}
                    onChange={(e) => set(d, { from: e.target.value })}
                    aria-label={`${d} opens`}
                    className="h-8 w-[7.25rem] rounded-md text-xs sm:text-sm"
                  />
                  <span className="text-xs text-muted-foreground">to</span>
                  <Input
                    type="time"
                    value={h.to}
                    onChange={(e) => set(d, { to: e.target.value })}
                    aria-label={`${d} closes`}
                    className="h-8 w-[7.25rem] rounded-md text-xs sm:text-sm"
                  />
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">No bookings this day</span>
              )}
              {custom && (
                <button
                  type="button"
                  onClick={() => clearDay(d)}
                  className="ml-auto text-xs font-semibold text-primary hover:underline"
                >
                  Use business hours
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
      <div className="flex flex-wrap gap-2.5">
        <Button disabled={!dirty || save.isPending} onClick={submit} className="h-9 rounded-md px-4 text-xs font-semibold">
          {save.isPending && <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />}
          Save weekly hours
        </Button>
        <Button
          variant="outline"
          disabled={save.isPending || (customCount === 0 && !dirty)}
          onClick={reset}
          className="h-9 gap-1.5 rounded-md px-4 text-xs font-semibold"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to business hours
        </Button>
      </div>
    </div>
  );
}

export default function AvailabilityEditor({ today }: { today: string }) {
  const { data, isLoading, isError, error, refetch } = useAvailability();
  const { addBlock, removeBlock } = useAvailabilityMutations();
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");
  const min = data ? new Intl.DateTimeFormat("en-CA", { timeZone: data.timezone }).format(new Date()) : today;

  const add = () => {
    if (!date) return;
    addBlock.mutate(
      { date, reason: reason.trim() || undefined },
      {
        onSuccess: () => {
          setDate("");
          setReason("");
        },
      },
    );
  };

  return (
    <section className="overflow-hidden rounded-md border border-border/80 bg-card">
      <div className="flex items-start gap-3.5 border-b border-border/70 bg-muted/20 px-4 py-4 sm:px-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
          <ShieldOff className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-base font-bold tracking-tight text-foreground sm:text-lg">Availability</h2>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            Close a whole day, or change your hours for a weekday.
            {data ? ` Times are in ${data.timezone.replace(/_/g, " ")} time.` : ""}
          </p>
        </div>
      </div>
      {isLoading ? (
        <div className="grid gap-8 p-5 lg:grid-cols-2">
          <Skel className="h-72" />
          <Skel className="h-72" />
        </div>
      ) : isError || !data ? (
        <div className="p-4">
          <PageError message={(error as Error)?.message} onRetry={() => refetch()} />
        </div>
      ) : (
        <div className="grid gap-8 p-4 sm:p-5 lg:grid-cols-2">
          <div className="space-y-4">
            <p className="text-sm font-semibold text-foreground">Days you are not available</p>
            <div className="grid gap-2.5 sm:grid-cols-[160px_minmax(0,1fr)]">
              <Input
                type="date"
                min={min}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                aria-label="Date to block"
                className="h-9 rounded-md text-sm"
              />
              <Input
                value={reason}
                maxLength={200}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason (optional), e.g. holiday"
                aria-label="Reason"
                className="h-9 rounded-md text-sm"
              />
            </div>
            <Button
              disabled={!date || addBlock.isPending}
              onClick={add}
              className="h-9 w-full gap-1.5 rounded-md text-xs font-semibold"
            >
              {addBlock.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Block this date
            </Button>
            <p className="text-xs text-muted-foreground">
              Customers cannot book a blocked day. Bookings you already have on it stay as they are.
            </p>
            <ul className="space-y-2">
              {[...data.blockedDates]
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((b) => (
                  <li
                    key={b.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-border/80 bg-background px-3.5 py-2.5 text-sm"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <CalendarOff className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="truncate text-xs sm:text-sm">
                        <span className="font-semibold">
                          {fmtDay(b.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                        </span>
                        {b.reason && <span className="text-muted-foreground"> · {b.reason}</span>}
                      </span>
                    </span>
                    <button
                      type="button"
                      disabled={removeBlock.isPending}
                      onClick={() => removeBlock.mutate(b.id)}
                      aria-label="Remove blocked date"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-600 disabled:opacity-50"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              {data.blockedDates.length === 0 && (
                <li className="rounded-md border border-dashed border-border p-5 text-center text-xs text-muted-foreground">
                  No blocked dates.
                </li>
              )}
            </ul>
          </div>
          <div>
            <p className="mb-3 text-sm font-semibold text-foreground">Weekly working hours</p>
            <HoursForm key={JSON.stringify([data.override, data.hours])} data={data} />
          </div>
        </div>
      )}
    </section>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AccountPage, PageHeader } from "@/components/customer/PageHeader";
import { useMyOrders } from "@/features/orders/hooks";
import { isoDay } from "@/features/orders/adapter";
import type { ApiOrder, ApiOrderStatus } from "@/features/orders/api";
import { cn } from "@/lib/utils";
import { ErrorBox, LiveStatusBadge } from "../../_components/live/OrderBits";

const DOT: Record<ApiOrderStatus, string> = { PENDING: "bg-amber-500", CONFIRMED: "bg-blue-500", IN_PROGRESS: "bg-indigo-500", COMPLETED: "bg-emerald-500", CANCELLED: "bg-rose-500", NO_SHOW: "bg-zinc-500" };
const parse = (s: string) => new Date(`${s}T00:00:00`);
const ALL_STATUSES = "PENDING,CONFIRMED,IN_PROGRESS,COMPLETED,CANCELLED,NO_SHOW";

export default function BookingCalendarLive() {
  const [cursor, setCursor] = useState(() => new Date());
  const [selected, setSelected] = useState(() => isoDay(new Date()));
  const [view, setView] = useState<"month" | "week">("month");
  const [showCancelled, setShowCancelled] = useState(false);

  const days = useMemo(() => {
    if (view === "week") {
      const start = new Date(cursor); start.setDate(cursor.getDate() - cursor.getDay());
      return Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
    }
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const start = new Date(first); start.setDate(1 - first.getDay());
    return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  }, [cursor, view]);

  const from = isoDay(days[0]);
  const to = isoDay(days[days.length - 1]);
  const query = useMyOrders({ from, to, limit: 100, sort: "scheduled_asc", status: showCancelled ? ALL_STATUSES : ALL_STATUSES.replace("CANCELLED,", "") });

  const byDay = useMemo(() => {
    const m: Record<string, ApiOrder[]> = {};
    (query.data?.items ?? []).forEach((o) => { if (o.date) (m[o.date] ||= []).push(o); });
    return m;
  }, [query.data]);

  const today = isoDay(new Date());
  const shift = (n: number) => setCursor((c) => view === "month" ? new Date(c.getFullYear(), c.getMonth() + n, 1) : new Date(c.getFullYear(), c.getMonth(), c.getDate() + n * 7));
  const dayList = byDay[selected] ?? [];
  const title = cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const truncated = (query.data?.meta.total ?? 0) > (query.data?.items.length ?? 0);

  return (
    <AccountPage>
      <PageHeader title="Calendar" description="All your appointments in one schedule." actions={<Button asChild variant="outline"><Link href="/account/bookings">List view</Link></Button>} />
      {query.isError && <ErrorBox message={query.error.message} onRetry={() => query.refetch()} retrying={query.isFetching} />}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold">{title}</h2>
            <div className="flex items-center gap-2">
              <div className="flex rounded-lg border border-border p-0.5">
                {(["month", "week"] as const).map((v) => <button key={v} onClick={() => setView(v)} className={cn("rounded-md px-3 py-1 text-xs font-semibold capitalize", view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>{v}</button>)}
              </div>
              <Button variant="outline" size="sm" onClick={() => { setCursor(new Date()); setSelected(today); }}>Today</Button>
              <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => shift(-1)} aria-label="Previous"><ChevronLeft /></Button>
              <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => shift(1)} aria-label="Next"><ChevronRight /></Button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 text-center text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <div key={d} className="py-2">{d}</div>)}
          </div>
          <div className={cn("grid grid-cols-7 gap-1 transition-opacity", query.isFetching && "opacity-60")}>
            {days.map((d) => {
              const k = isoDay(d);
              const items = byDay[k] ?? [];
              const outside = view === "month" && d.getMonth() !== cursor.getMonth();
              return (
                <button key={k} onClick={() => setSelected(k)} className={cn("flex flex-col items-start rounded-xl border p-1.5 text-left transition-colors sm:p-2", view === "week" ? "min-h-[120px]" : "min-h-[60px] sm:min-h-[84px]", selected === k ? "border-primary bg-primary/5" : "border-transparent hover:bg-muted/60", outside && "opacity-40")}>
                  <span className={cn("flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold", k === today && "bg-primary text-primary-foreground")}>{d.getDate()}</span>
                  <div className="mt-1 hidden w-full space-y-0.5 sm:block">
                    {items.slice(0, 2).map((o) => <div key={o.id} className={cn("truncate rounded px-1 py-0.5 text-[10px] font-medium text-white", DOT[o.status])}>{o.service.title}</div>)}
                    {items.length > 2 && <div className="text-[10px] text-muted-foreground">+{items.length - 2} more</div>}
                  </div>
                  <div className="mt-1 flex gap-0.5 sm:hidden">{items.slice(0, 4).map((o) => <span key={o.id} className={cn("h-1.5 w-1.5 rounded-full", DOT[o.status])} />)}</div>
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground">
            {(Object.keys(DOT) as ApiOrderStatus[]).filter((k) => showCancelled || k !== "CANCELLED").map((k) => <span key={k} className="inline-flex items-center gap-1.5 capitalize"><span className={cn("h-2 w-2 rounded-full", DOT[k])} />{k.replace("_", " ").toLowerCase()}</span>)}
            <label className="ml-auto inline-flex cursor-pointer items-center gap-1.5"><input type="checkbox" className="accent-primary" checked={showCancelled} onChange={(e) => setShowCancelled(e.target.checked)} />Show cancelled</label>
          </div>
          {truncated && <p className="mt-2 text-[11px] text-amber-600">Showing the first {query.data?.items.length} bookings in this range.</p>}
        </section>

        <aside className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h2 className="text-sm font-semibold">{selected ? parse(selected).toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" }) : "Select a day"}</h2>
          {query.isLoading ? (
            <div className="mt-4 space-y-3"><div className="h-16 animate-pulse rounded-xl bg-muted" /><div className="h-16 animate-pulse rounded-xl bg-muted" /></div>
          ) : dayList.length === 0 ? (
            <div className="mt-6 flex flex-col items-center py-8 text-center"><CalendarDays className="h-8 w-8 text-muted-foreground/50" /><p className="mt-2 text-sm text-muted-foreground">No bookings on this day.</p></div>
          ) : (
            <ul className="mt-4 space-y-3">
              {dayList.map((o) => (
                <li key={o.id}>
                  <Link href={`/account/bookings/${o.id}`} className="block rounded-xl border border-border p-3 transition-colors hover:bg-muted/50">
                    <div className="flex items-center justify-between gap-2"><span className="text-[11px] font-semibold text-muted-foreground">{o.slot}</span><LiveStatusBadge status={o.status} /></div>
                    <p className="mt-1.5 text-sm font-semibold">{o.service.title}</p><p className="text-xs text-muted-foreground">{o.provider.name}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </AccountPage>
  );
}

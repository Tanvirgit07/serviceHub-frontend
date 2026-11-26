"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { OrderStatusBadge } from "@/components/customer/StatusBadge";
import { getStoredOrders, type OrderItem } from "@/data/ordersData";
import { byScheduleAsc, isActiveOrder } from "../../_components/orderHelpers";
import { cn } from "@/lib/utils";

const DOT = { PENDING: "bg-amber-500", CONFIRMED: "bg-blue-500", COMPLETED: "bg-emerald-500", CANCELLED: "bg-rose-500" } as const;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parse = (s: string) => new Date(`${s}T00:00:00`);

export default function BookingCalendar() {
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [cursor, setCursor] = useState(() => new Date());
  const [selected, setSelected] = useState<string>("");
  const [view, setView] = useState<"month" | "week">("month");

  useEffect(() => {
    const all = getStoredOrders();
    setOrders(all);
    const first = all.filter(isActiveOrder).sort(byScheduleAsc)[0] ?? [...all].sort(byScheduleAsc)[0];
    if (first) { setCursor(parse(first.scheduledDate)); setSelected(first.scheduledDate); }
  }, []);

  const byDay = useMemo(() => {
    const m: Record<string, OrderItem[]> = {};
    orders.forEach((o) => (m[o.scheduledDate] ||= []).push(o));
    return m;
  }, [orders]);

  const today = iso(new Date());
  const shift = (n: number) => setCursor((c) => view === "month" ? new Date(c.getFullYear(), c.getMonth() + n, 1) : new Date(c.getFullYear(), c.getMonth(), c.getDate() + n * 7));

  const days = useMemo(() => {
    if (view === "week") {
      const start = new Date(cursor); start.setDate(cursor.getDate() - cursor.getDay());
      return Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
    }
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const start = new Date(first); start.setDate(1 - first.getDay());
    return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  }, [cursor, view]);

  const dayList = byDay[selected] ?? [];
  const title = cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <DashboardPage>
      <PageHeader title="Calendar" description="All your appointments in one schedule." actions={<Button asChild variant="outline"><Link href="/account/bookings">List view</Link></Button>} />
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
          <div className="grid grid-cols-7 gap-1">
            {days.map((d) => {
              const k = iso(d);
              const items = byDay[k] ?? [];
              const outside = view === "month" && d.getMonth() !== cursor.getMonth();
              return (
                <button key={k} onClick={() => setSelected(k)} className={cn("flex flex-col items-start rounded-xl border p-1.5 text-left transition-colors sm:p-2", view === "week" ? "min-h-[120px]" : "min-h-[60px] sm:min-h-[84px]", selected === k ? "border-primary bg-primary/5" : "border-transparent hover:bg-muted/60", outside && "opacity-40")}>
                  <span className={cn("flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold", k === today && "bg-primary text-primary-foreground")}>{d.getDate()}</span>
                  <div className="mt-1 hidden w-full space-y-0.5 sm:block">
                    {items.slice(0, 2).map((o) => <div key={o.id} className={cn("truncate rounded px-1 py-0.5 text-[10px] font-medium text-white", DOT[o.status])}>{o.serviceTitle}</div>)}
                    {items.length > 2 && <div className="text-[10px] text-muted-foreground">+{items.length - 2} more</div>}
                  </div>
                  <div className="mt-1 flex gap-0.5 sm:hidden">{items.map((o) => <span key={o.id} className={cn("h-1.5 w-1.5 rounded-full", DOT[o.status])} />)}</div>
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-4 text-[11px] text-muted-foreground">
            {(Object.keys(DOT) as (keyof typeof DOT)[]).map((k) => <span key={k} className="inline-flex items-center gap-1.5 capitalize"><span className={cn("h-2 w-2 rounded-full", DOT[k])} />{k.toLowerCase()}</span>)}
          </div>
        </section>

        <aside className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h2 className="text-sm font-semibold">{selected ? parse(selected).toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" }) : "Select a day"}</h2>
          {dayList.length === 0 ? (
            <div className="mt-6 flex flex-col items-center py-8 text-center"><CalendarDays className="h-8 w-8 text-muted-foreground/50" /><p className="mt-2 text-sm text-muted-foreground">No bookings on this day.</p></div>
          ) : (
            <ul className="mt-4 space-y-3">
              {dayList.map((o) => (
                <li key={o.id}>
                  <Link href={`/account/bookings/${o.id}`} className="block rounded-xl border border-border p-3 transition-colors hover:bg-muted/50">
                    <div className="flex items-center justify-between gap-2"><span className="text-[11px] font-semibold text-muted-foreground">{o.scheduledTimeSlot}</span><OrderStatusBadge status={o.status} /></div>
                    <p className="mt-1.5 text-sm font-semibold">{o.serviceTitle}</p><p className="text-xs text-muted-foreground">{o.provider.name}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </DashboardPage>
  );
}

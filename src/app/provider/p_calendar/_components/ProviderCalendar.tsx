"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  CalendarOff, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock, Hourglass, MapPin, Phone, Plus, Settings, X,
  CalendarCheck, Ban, Eye, ShieldOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DashboardPage } from "@/components/customer/PageHeader";
import { useStored } from "@/data/provider/useStored";
import { BLOCKED_KEY, BlockedDate, BusinessSettings, DEFAULT_SETTINGS, INITIAL_BLOCKED, SETTINGS_KEY, WEEK_DAYS } from "@/data/provider/businessData";
import { loadDemoOrders, setDemoOrderStatus, type OrderStatus, type UiOrder } from "@/data/provider/ordersDemo";
import { formatCurrency, formatDate } from "@/data/customerData";
import { cn } from "@/lib/utils";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const PILL: Record<OrderStatus, string> = {
  PENDING: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  CONFIRMED: "bg-primary/15 text-primary",
  COMPLETED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  CANCELLED: "bg-rose-500/10 text-rose-600 line-through dark:text-rose-400",
};
const CHIP: Record<OrderStatus, { label: string; cls: string }> = {
  PENDING: { label: "Pending", cls: "bg-amber-500/10 text-amber-600" },
  CONFIRMED: { label: "Confirmed", cls: "bg-blue-500/10 text-blue-600" },
  COMPLETED: { label: "Completed", cls: "bg-emerald-500/10 text-emerald-600" },
  CANCELLED: { label: "Cancelled", cls: "bg-rose-500/10 text-rose-600" },
};
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const parse = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const toIso = (d: Date) => iso(d.getFullYear(), d.getMonth(), d.getDate());

export default function ProviderCalendar() {
  const [orders, setOrders] = useState<UiOrder[]>([]);
  const [settings] = useStored<BusinessSettings>(SETTINGS_KEY, DEFAULT_SETTINGS);
  const [blocked, setBlocked] = useStored<BlockedDate[]>(BLOCKED_KEY, INITIAL_BLOCKED);
  const [view, setView] = useState<"month" | "week">("month");
  const [cursor, setCursor] = useState(() => new Date());
  const [selected, setSelected] = useState<string>("");
  const [blockDate, setBlockDate] = useState("");
  const [blockReason, setBlockReason] = useState("");

  const todayIso = toIso(new Date());

  useEffect(() => {
    const list = loadDemoOrders().filter((o) => o.scheduledDate);
    setOrders(list);
    const upcoming = list.filter((o) => o.status === "PENDING" || o.status === "CONFIRMED").map((o) => o.scheduledDate as string).sort();
    const start = upcoming.find((d) => d >= todayIso) || upcoming[0] || todayIso;
    setCursor(new Date(parse(start).getFullYear(), parse(start).getMonth(), 1));
    setSelected(start);
  }, [todayIso]);

  const byDate = useMemo(() => {
    const m: Record<string, UiOrder[]> = {};
    orders.forEach((o) => (m[o.scheduledDate as string] ||= []).push(o));
    Object.values(m).forEach((l) => l.sort((a, b) => (a.scheduledTimeSlot ?? "").localeCompare(b.scheduledTimeSlot ?? "")));
    return m;
  }, [orders]);
  const blockedSet = useMemo(() => new Set(blocked.map((b) => b.date)), [blocked]);

  const y = cursor.getFullYear(), mo = cursor.getMonth();
  const monthCells = useMemo(() => {
    const first = new Date(y, mo, 1).getDay();
    const days = new Date(y, mo + 1, 0).getDate();
    return [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  }, [y, mo]);

  const weekDays = useMemo(() => {
    const base = parse(selected || iso(y, mo, 1));
    const start = new Date(base); start.setDate(base.getDate() - base.getDay());
    return Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return toIso(d); });
  }, [selected, y, mo]);

  const shift = (dir: number) => {
    if (view === "month") setCursor(new Date(y, mo + dir, 1));
    else {
      const base = parse(selected || iso(y, mo, 1)); base.setDate(base.getDate() + dir * 7);
      setSelected(toIso(base)); setCursor(new Date(base.getFullYear(), base.getMonth(), 1));
    }
  };
  const goToday = () => { setCursor(new Date()); setSelected(todayIso); };

  const act = (o: UiOrder, status: OrderStatus) => {
    setDemoOrderStatus(o.id, status);
    setOrders(loadDemoOrders().filter((x) => x.scheduledDate));
    toast.success(`${o.orderNumber} marked ${status.toLowerCase()}`);
  };

  const dayOrders = (selected && byDate[selected]) || [];
  const addBlock = () => {
    if (!blockDate) return toast.error("Pick a date to block");
    if (blockedSet.has(blockDate)) return toast.error("Date already blocked");
    setBlocked((p) => [...p, { id: `bd-${Date.now()}`, date: blockDate, reason: blockReason.trim() || "Unavailable" }].sort((a, b) => a.date.localeCompare(b.date)));
    setBlockDate(""); setBlockReason("");
    toast.success("Date blocked — customers cannot book it");
  };

  const heading = view === "month" ? `${MONTHS[mo]} ${y}` : `${formatDate(weekDays[0], { day: "numeric", month: "short" })} – ${formatDate(weekDays[6], { day: "numeric", month: "short", year: "numeric" })}`;

  // Month stats
  const monthPrefix = `${y}-${pad(mo + 1)}`;
  const monthOrders = orders.filter((o) => (o.scheduledDate as string).startsWith(monthPrefix));
  const STATS = [
    { icon: CalendarDays, label: `Bookings in ${MONTHS[mo]}`, value: String(monthOrders.length) },
    { icon: Hourglass, label: "Awaiting confirmation", value: String(orders.filter((o) => o.status === "PENDING").length) },
    { icon: CalendarCheck, label: "Confirmed upcoming", value: String(orders.filter((o) => o.status === "CONFIRMED" && (o.scheduledDate as string) >= todayIso).length) },
    { icon: Ban, label: "Blocked days", value: String(blocked.length) },
  ];

  return (
    <DashboardPage>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Booking Calendar</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your schedule and availability in one place.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline" className="h-11 gap-2 rounded-xl px-5 text-sm font-semibold"><Link href="/provider/p_orders"><Eye className="h-4 w-4" />All bookings</Link></Button>
          <Button asChild className="h-11 gap-2 rounded-xl px-5 text-sm font-semibold shadow-sm"><Link href="/provider/p_settings"><Settings className="h-4 w-4" />Business hours</Link></Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.label} className="flex items-center gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-2xs sm:p-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><s.icon className="h-5 w-5" /></span>
            <div>
              <p className="text-2xl font-extrabold leading-none text-foreground">{s.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          {/* Calendar */}
          <div className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-muted/30 p-4 sm:px-6">
              <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" onClick={() => shift(-1)} aria-label="Previous" className="h-10 w-10 rounded-xl"><ChevronLeft className="h-4 w-4" /></Button>
                <Button variant="outline" size="icon" onClick={() => shift(1)} aria-label="Next" className="h-10 w-10 rounded-xl"><ChevronRight className="h-4 w-4" /></Button>
                <h2 className="ml-2 text-lg font-extrabold tracking-tight">{heading}</h2>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" onClick={goToday} className="h-10 rounded-xl px-4 text-sm font-semibold">Today</Button>
                <div className="inline-flex rounded-xl border border-border/70 bg-background p-1 text-sm font-semibold">
                  {(["month", "week"] as const).map((v) => (
                    <button key={v} type="button" onClick={() => setView(v)} className={cn("rounded-lg px-4 py-1.5 capitalize transition-colors", view === v ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>{v}</button>
                  ))}
                </div>
              </div>
            </div>

            {view === "month" ? (
              <div className="p-3 sm:p-5">
                <div className="mb-2 grid grid-cols-7 text-center text-xs font-bold uppercase tracking-wider text-muted-foreground">{DOW.map((d) => <div key={d} className="py-2">{d}</div>)}</div>
                <div className="grid grid-cols-7 gap-1.5">
                  {monthCells.map((d, i) => {
                    if (!d) return <div key={`e${i}`} />;
                    const key = iso(y, mo, d); const list = byDate[key] || []; const isSel = key === selected; const isBlocked = blockedSet.has(key); const isToday = key === todayIso;
                    return (
                      <button key={key} type="button" onClick={() => setSelected(key)} className={cn("flex min-h-[68px] flex-col rounded-2xl border p-2 text-left transition-all sm:min-h-[104px]",
                        isSel ? "border-primary bg-primary/5 shadow-sm ring-1 ring-primary" : "border-border/60 hover:border-primary/40 hover:bg-muted/50", isBlocked && "bg-muted/60")}>
                        <span className={cn("flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold", isToday ? "bg-primary text-primary-foreground" : isSel ? "text-primary" : "text-foreground")}>{d}</span>
                        {isBlocked && <span className="mt-auto hidden items-center gap-1 text-xs text-muted-foreground sm:flex"><CalendarOff className="h-3.5 w-3.5" />Off</span>}
                        <div className="mt-1.5 hidden space-y-1 sm:block">
                          {list.slice(0, 2).map((o) => <div key={o.id} className={cn("truncate rounded-md px-1.5 py-0.5 text-xs font-medium", PILL[o.status])}>{(o.scheduledTimeSlot ?? "").split(" - ")[0]} {o.serviceTitle.split(" ")[0]}</div>)}
                          {list.length > 2 && <div className="px-1 text-xs font-semibold text-muted-foreground">+{list.length - 2} more</div>}
                        </div>
                        {list.length > 0 && <div className="mt-auto flex gap-1 sm:hidden">{list.slice(0, 3).map((o) => <span key={o.id} className={cn("h-1.5 w-1.5 rounded-full", o.status === "COMPLETED" ? "bg-emerald-500" : o.status === "CANCELLED" ? "bg-rose-400" : o.status === "PENDING" ? "bg-amber-500" : "bg-primary")} />)}</div>}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="divide-y divide-border/60">
                {weekDays.map((k) => {
                  const list = byDate[k] || []; const d = parse(k); const isToday = k === todayIso;
                  return (
                    <button key={k} type="button" onClick={() => setSelected(k)} className={cn("flex w-full gap-5 p-4 text-left transition-colors hover:bg-muted/40 sm:px-6", k === selected && "bg-primary/5")}>
                      <div className="w-14 shrink-0 text-center">
                        <p className="text-xs font-bold uppercase text-muted-foreground">{DOW[d.getDay()]}</p>
                        <p className={cn("mx-auto mt-1 flex h-10 w-10 items-center justify-center rounded-full text-lg font-extrabold", isToday ? "bg-primary text-primary-foreground" : k === selected ? "text-primary" : "")}>{d.getDate()}</p>
                      </div>
                      <div className="min-w-0 flex-1 space-y-2">
                        {blockedSet.has(k) && <p className="flex items-center gap-1.5 text-sm text-muted-foreground"><CalendarOff className="h-4 w-4" />Blocked: {blocked.find((b) => b.date === k)?.reason}</p>}
                        {list.length === 0 && !blockedSet.has(k) && <p className="text-sm text-muted-foreground">No bookings</p>}
                        {list.map((o) => <div key={o.id} className={cn("rounded-xl px-3 py-2 text-sm font-medium", PILL[o.status])}>{o.scheduledTimeSlot} · {o.serviceTitle} · {o.customer.name}</div>)}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap gap-5 border-t border-border/60 bg-muted/20 px-5 py-3.5 text-xs font-medium text-muted-foreground">
              {([["Pending", "bg-amber-500"], ["Confirmed", "bg-primary"], ["Completed", "bg-emerald-500"], ["Cancelled", "bg-rose-400"]] as const).map(([l, c]) => <span key={l} className="flex items-center gap-2"><span className={cn("h-2.5 w-2.5 rounded-full", c)} />{l}</span>)}
              <span className="flex items-center gap-2"><span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">1</span>Today</span>
            </div>
          </div>

          {/* Availability */}
          <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
            <div className="flex items-start gap-4 border-b border-border/60 bg-muted/30 px-5 py-4 sm:px-6">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><ShieldOff className="h-5 w-5" /></span>
              <div>
                <h2 className="text-lg font-bold tracking-tight text-foreground">Availability</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">Block dates when you cannot take bookings.</p>
              </div>
            </div>
            <div className="grid gap-8 p-5 sm:p-6 lg:grid-cols-2">
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-[170px_minmax(0,1fr)]">
                  <Input type="date" value={blockDate} onChange={(e) => setBlockDate(e.target.value)} aria-label="Date to block" className="h-12 rounded-xl text-sm" />
                  <Input value={blockReason} onChange={(e) => setBlockReason(e.target.value)} placeholder="Reason (optional)" aria-label="Reason" className="h-12 rounded-xl text-sm" />
                </div>
                <Button onClick={addBlock} className="h-12 w-full gap-2 rounded-xl text-sm font-semibold"><Plus className="h-4 w-4" />Block this date</Button>
                <ul className="space-y-2.5">
                  {blocked.map((b) => (
                    <li key={b.id} className="flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-background px-4 py-3 text-sm">
                      <span className="flex items-center gap-3"><CalendarOff className="h-4 w-4 text-muted-foreground" /><span><span className="font-semibold">{formatDate(b.date)}</span> <span className="text-muted-foreground">· {b.reason}</span></span></span>
                      <button type="button" onClick={() => setBlocked((p) => p.filter((x) => x.id !== b.id))} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-600" aria-label="Remove block"><X className="h-4 w-4" /></button>
                    </li>
                  ))}
                  {blocked.length === 0 && <li className="rounded-2xl border border-dashed border-border p-5 text-center text-sm text-muted-foreground">No blocked dates.</li>}
                </ul>
              </div>
              <div>
                <p className="mb-3 text-sm font-bold text-foreground">Weekly working hours</p>
                <ul className="space-y-2 text-sm">
                  {WEEK_DAYS.map((d) => {
                    const h = settings.hours[d];
                    return (
                      <li key={d} className="flex items-center justify-between rounded-xl bg-muted/40 px-4 py-2.5">
                        <span className="font-semibold">{d}</span>
                        {h?.open ? <span className="text-muted-foreground">{h.from} – {h.to}</span> : <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">Closed</span>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </section>
        </div>

        {/* Day panel */}
        <aside className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs xl:sticky xl:top-24">
          <div className="border-b border-border/60 bg-muted/30 p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Selected day</p>
            <h3 className="mt-1 text-lg font-extrabold tracking-tight">{selected ? formatDate(selected, { weekday: "long", day: "numeric", month: "long" }) : "Pick a day"}</h3>
            <p className="mt-0.5 text-sm text-muted-foreground">{dayOrders.length} {dayOrders.length === 1 ? "job" : "jobs"} scheduled</p>
            {selected && blockedSet.has(selected) && <p className="mt-2 flex items-center gap-1.5 rounded-xl bg-muted px-3 py-2 text-sm text-muted-foreground"><CalendarOff className="h-4 w-4" />You are unavailable on this date.</p>}
          </div>
          <div className="space-y-4 p-5">
            {dayOrders.length === 0 && (
              <div className="rounded-2xl border border-dashed border-border p-8 text-center">
                <CalendarDays className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">No jobs scheduled for this day.</p>
              </div>
            )}
            {dayOrders.map((o) => (
              <div key={o.id} className="rounded-2xl border border-border/70 bg-background p-4 transition-shadow hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-base font-bold leading-snug text-foreground">{o.serviceTitle}</p>
                    <p className="mt-0.5 font-mono text-xs text-muted-foreground">{o.orderNumber}</p>
                  </div>
                  <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-bold", CHIP[o.status].cls)}>{CHIP[o.status].label}</span>
                </div>
                <div className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                  <p className="flex items-center gap-2"><Clock className="h-4 w-4 shrink-0" />{o.scheduledTimeSlot}</p>
                  {o.customer.address && <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0" />{o.customer.address}</p>}
                  {o.customer.phone && <p className="flex items-center gap-2"><Phone className="h-4 w-4 shrink-0" />{o.customer.phone}</p>}
                  <p className="flex items-center justify-between border-t border-border/60 pt-2.5"><span className="font-medium text-foreground">{o.customer.name}</span><span className="text-base font-extrabold text-foreground">{formatCurrency(o.totalAmount)}</span></p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {o.status === "PENDING" && <Button size="sm" className="h-10 flex-1 rounded-xl text-sm" onClick={() => act(o, "CONFIRMED")}>Confirm</Button>}
                  {o.status === "CONFIRMED" && <Button size="sm" className="h-10 flex-1 gap-1.5 rounded-xl bg-emerald-600 text-sm text-white hover:bg-emerald-700" onClick={() => act(o, "COMPLETED")}><CheckCircle2 className="h-4 w-4" />Completed</Button>}
                  {(o.status === "PENDING" || o.status === "CONFIRMED") && <Button size="sm" variant="outline" className="h-10 rounded-xl border-rose-200 px-4 text-sm text-rose-600 hover:bg-rose-50 hover:text-rose-700" onClick={() => act(o, "CANCELLED")}>Decline</Button>}
                  <Button asChild size="sm" variant="outline" className="h-10 rounded-xl px-4 text-sm"><Link href={`/provider/p_orders/${o.id}`}>Details</Link></Button>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </DashboardPage>
  );
}

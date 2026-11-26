"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CalendarOff, CheckCircle2, ChevronLeft, ChevronRight, Clock, MapPin, Plus, Settings, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { OrderStatusBadge } from "@/components/customer/StatusBadge";
import { SectionCard } from "@/components/provider/FormBits";
import { useStored } from "@/data/provider/useStored";
import { BLOCKED_KEY, BlockedDate, BusinessSettings, DEFAULT_SETTINGS, INITIAL_BLOCKED, SETTINGS_KEY, WEEK_DAYS } from "@/data/provider/businessData";
import { getStoredOrders, OrderItem, OrderStatus, updateStoredOrderStatus } from "@/data/ordersData";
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
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const parse = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const toIso = (d: Date) => iso(d.getFullYear(), d.getMonth(), d.getDate());

export default function ProviderCalendar() {
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [settings] = useStored<BusinessSettings>(SETTINGS_KEY, DEFAULT_SETTINGS);
  const [blocked, setBlocked] = useStored<BlockedDate[]>(BLOCKED_KEY, INITIAL_BLOCKED);
  const [view, setView] = useState<"month" | "week">("month");
  const [cursor, setCursor] = useState(() => new Date(2026, 9, 1));
  const [selected, setSelected] = useState<string>("");
  const [blockDate, setBlockDate] = useState("");
  const [blockReason, setBlockReason] = useState("");

  useEffect(() => {
    const list = getStoredOrders();
    setOrders(list);
    const upcoming = list.filter((o) => o.status === "PENDING" || o.status === "CONFIRMED").map((o) => o.scheduledDate).sort();
    const start = upcoming[0] || list.map((o) => o.scheduledDate).sort().slice(-1)[0];
    if (start) { setCursor(new Date(parse(start).getFullYear(), parse(start).getMonth(), 1)); setSelected(start); }
  }, []);

  const byDate = useMemo(() => {
    const m: Record<string, OrderItem[]> = {};
    orders.forEach((o) => (m[o.scheduledDate] ||= []).push(o));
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

  const act = (o: OrderItem, status: OrderStatus) => {
    const upd = updateStoredOrderStatus(o.id, status);
    if (upd) { setOrders(getStoredOrders()); toast.success(`${o.orderNumber} marked ${status.toLowerCase()}`); }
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

  return (
    <DashboardPage>
      <PageHeader title="Booking Calendar" description="Your schedule and availability in one place." actions={
        <Button asChild variant="outline" size="sm" className="gap-1.5 rounded-xl"><Link href="/provider/p_settings"><Settings className="h-4 w-4" />Business hours</Link></Button>} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-card shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 p-4">
              <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" onClick={() => shift(-1)} aria-label="Previous"><ChevronLeft className="h-4 w-4" /></Button>
                <Button variant="outline" size="icon" onClick={() => shift(1)} aria-label="Next"><ChevronRight className="h-4 w-4" /></Button>
                <h2 className="ml-1 text-base font-bold">{heading}</h2>
              </div>
              <div className="inline-flex rounded-xl bg-muted p-1 text-xs font-semibold">
                {(["month", "week"] as const).map((v) => <button key={v} onClick={() => setView(v)} className={cn("rounded-lg px-3 py-1.5 capitalize transition-colors", view === v ? "bg-card shadow-sm" : "text-muted-foreground")}>{v}</button>)}
              </div>
            </div>

            {view === "month" ? (
              <div className="p-3 sm:p-4">
                <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-semibold text-muted-foreground">{DOW.map((d) => <div key={d} className="py-1.5">{d}</div>)}</div>
                <div className="grid grid-cols-7 gap-1">
                  {monthCells.map((d, i) => {
                    if (!d) return <div key={`e${i}`} />;
                    const key = iso(y, mo, d); const list = byDate[key] || []; const isSel = key === selected; const isBlocked = blockedSet.has(key);
                    return (
                      <button key={key} onClick={() => setSelected(key)} className={cn("flex min-h-[64px] flex-col rounded-xl border p-1.5 text-left transition-colors sm:min-h-[92px]",
                        isSel ? "border-primary bg-primary/5 ring-1 ring-primary" : "border-border/60 hover:bg-muted/60", isBlocked && "bg-muted/60")}>
                        <span className={cn("text-xs font-semibold", isSel && "text-primary")}>{d}</span>
                        {isBlocked && <span className="mt-auto hidden items-center gap-1 text-[10px] text-muted-foreground sm:flex"><CalendarOff className="h-3 w-3" />Off</span>}
                        <div className="mt-1 hidden space-y-0.5 sm:block">
                          {list.slice(0, 2).map((o) => <div key={o.id} className={cn("truncate rounded px-1 py-0.5 text-[10px] font-medium", PILL[o.status])}>{o.scheduledTimeSlot.split(" - ")[0]} {o.serviceTitle.split(" ")[0]}</div>)}
                          {list.length > 2 && <div className="px-1 text-[10px] font-medium text-muted-foreground">+{list.length - 2} more</div>}
                        </div>
                        {list.length > 0 && <div className="mt-auto flex gap-0.5 sm:hidden">{list.slice(0, 3).map((o) => <span key={o.id} className={cn("h-1.5 w-1.5 rounded-full", o.status === "COMPLETED" ? "bg-emerald-500" : o.status === "CANCELLED" ? "bg-rose-400" : o.status === "PENDING" ? "bg-amber-500" : "bg-primary")} />)}</div>}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="divide-y divide-border/60">
                {weekDays.map((k) => {
                  const list = byDate[k] || []; const d = parse(k);
                  return (
                    <button key={k} onClick={() => setSelected(k)} className={cn("flex w-full gap-4 p-4 text-left transition-colors hover:bg-muted/40", k === selected && "bg-primary/5")}>
                      <div className="w-12 shrink-0 text-center"><p className="text-[11px] font-semibold uppercase text-muted-foreground">{DOW[d.getDay()]}</p><p className={cn("text-xl font-bold", k === selected && "text-primary")}>{d.getDate()}</p></div>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        {blockedSet.has(k) && <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarOff className="h-3.5 w-3.5" />Blocked: {blocked.find((b) => b.date === k)?.reason}</p>}
                        {list.length === 0 && !blockedSet.has(k) && <p className="text-xs text-muted-foreground">No bookings</p>}
                        {list.map((o) => <div key={o.id} className={cn("rounded-lg px-2.5 py-1.5 text-xs font-medium", PILL[o.status])}>{o.scheduledTimeSlot} · {o.serviceTitle} · {o.customer.name}</div>)}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap gap-4 border-t border-border/60 px-4 py-3 text-[11px] text-muted-foreground">
              {([["Pending", "bg-amber-500"], ["Confirmed", "bg-primary"], ["Completed", "bg-emerald-500"], ["Cancelled", "bg-rose-400"]] as const).map(([l, c]) => <span key={l} className="flex items-center gap-1.5"><span className={cn("h-2 w-2 rounded-full", c)} />{l}</span>)}
            </div>
          </div>

          <SectionCard title="Availability" description="Block dates when you cannot take bookings.">
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <Input type="date" value={blockDate} onChange={(e) => setBlockDate(e.target.value)} className="w-44" />
                  <Input value={blockReason} onChange={(e) => setBlockReason(e.target.value)} placeholder="Reason (optional)" className="min-w-[140px] flex-1" />
                  <Button onClick={addBlock} className="gap-1.5"><Plus className="h-4 w-4" />Block</Button>
                </div>
                <ul className="space-y-2">
                  {blocked.map((b) => (
                    <li key={b.id} className="flex items-center justify-between rounded-xl border border-border/60 px-3 py-2 text-sm">
                      <span><span className="font-semibold">{formatDate(b.date)}</span> <span className="text-xs text-muted-foreground">· {b.reason}</span></span>
                      <button onClick={() => setBlocked((p) => p.filter((x) => x.id !== b.id))} className="rounded p-1 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600" aria-label="Remove block"><X className="h-4 w-4" /></button>
                    </li>
                  ))}
                  {blocked.length === 0 && <li className="text-xs text-muted-foreground">No blocked dates.</li>}
                </ul>
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold">Weekly working hours</p>
                <ul className="space-y-1 text-xs">
                  {WEEK_DAYS.map((d) => { const h = settings.hours[d]; return <li key={d} className="flex justify-between rounded-lg bg-muted/40 px-3 py-1.5"><span className="font-medium">{d}</span><span className="text-muted-foreground">{h?.open ? `${h.from} – ${h.to}` : "Closed"}</span></li>; })}
                </ul>
              </div>
            </div>
          </SectionCard>
        </div>

        {/* Day panel */}
        <aside className="h-fit rounded-2xl border border-border bg-card shadow-sm xl:sticky xl:top-20">
          <div className="border-b border-border/60 p-4">
            <p className="text-xs font-medium text-muted-foreground">Selected day</p>
            <h3 className="text-base font-bold">{selected ? formatDate(selected, { weekday: "long", day: "numeric", month: "long" }) : "Pick a day"}</h3>
            {selected && blockedSet.has(selected) && <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><CalendarOff className="h-3.5 w-3.5" />You are unavailable on this date.</p>}
          </div>
          <div className="space-y-3 p-4">
            {dayOrders.length === 0 && <p className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">No jobs scheduled.</p>}
            {dayOrders.map((o) => (
              <div key={o.id} className="rounded-xl border border-border p-3.5">
                <div className="flex items-start justify-between gap-2"><div><p className="text-sm font-semibold leading-snug">{o.serviceTitle}</p><p className="text-[11px] text-muted-foreground">{o.orderNumber}</p></div><OrderStatusBadge status={o.status} /></div>
                <div className="mt-2.5 space-y-1 text-xs text-muted-foreground">
                  <p className="flex items-center gap-2"><Clock className="h-3.5 w-3.5" />{o.scheduledTimeSlot}</p>
                  <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />{o.customer.address}</p>
                  <p>{o.customer.name} · {o.customer.phone} · <span className="font-semibold text-foreground">{formatCurrency(o.totalAmount)}</span></p>
                </div>
                <div className="mt-3 flex gap-2">
                  {o.status === "PENDING" && <Button size="sm" className="flex-1 rounded-lg" onClick={() => act(o, "CONFIRMED")}>Confirm</Button>}
                  {o.status === "CONFIRMED" && <Button size="sm" className="flex-1 gap-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700" onClick={() => act(o, "COMPLETED")}><CheckCircle2 className="h-3.5 w-3.5" />Mark completed</Button>}
                  {(o.status === "PENDING" || o.status === "CONFIRMED") && <Button size="sm" variant="outline" className="rounded-lg text-rose-600 hover:text-rose-600" onClick={() => act(o, "CANCELLED")}>Decline</Button>}
                  <Button asChild size="sm" variant="outline" className="rounded-lg"><Link href={`/provider/p_orders/${o.id}`}>Details</Link></Button>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </DashboardPage>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Ban,
  CalendarCheck,
  CalendarDays,
  CalendarOff,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Hourglass,
  MapPin,
  Phone,
  Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useProviderCalendar } from "@/features/provider-orders/hooks";
import type { ApiOrder } from "@/features/provider-orders/api";
import {
  OrderActions,
  PageError,
  STATUS_META,
  Skel,
  StatusChip,
  addressLine,
  fmtDay,
  money,
  orderNo,
} from "@/features/provider-orders/shared";
import AvailabilityEditor from "./AvailabilityEditor";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const parse = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const toIso = (d: Date) => iso(d.getFullYear(), d.getMonth(), d.getDate());
const todayIn = (tz?: string) => {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
  } catch {
    return toIso(new Date());
  }
};
const startTime = (o: ApiOrder) => (o.slot ?? "").split(/\s*[–-]\s*/)[0];

const LEGEND: { key: keyof typeof STATUS_META; dot: string }[] = [
  { key: "PENDING", dot: "bg-amber-500" },
  { key: "CONFIRMED", dot: "bg-blue-500" },
  { key: "IN_PROGRESS", dot: "bg-violet-500" },
  { key: "COMPLETED", dot: "bg-emerald-500" },
  { key: "NO_SHOW", dot: "bg-slate-500" },
];

export default function ProviderCalendarLive() {
  const [view, setView] = useState<"month" | "week">("month");
  const [tz, setTz] = useState<string | undefined>(undefined);
  const todayIso = todayIn(tz);
  const [cursor, setCursor] = useState(() => {
    const d = parse(todayIn());
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selected, setSelected] = useState<string>(() => todayIn());

  const y = cursor.getFullYear();
  const mo = cursor.getMonth();
  const weekDays = useMemo(() => {
    const base = parse(selected);
    const start = new Date(base);
    start.setDate(base.getDate() - base.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return toIso(d);
    });
  }, [selected]);

  const from = view === "month" ? iso(y, mo, 1) : weekDays[0];
  const to = view === "month" ? iso(y, mo, new Date(y, mo + 1, 0).getDate()) : weekDays[6];
  const { data, isLoading, isError, error, refetch, isFetching } = useProviderCalendar(from, to);
  if (data?.timezone && data.timezone !== tz) setTz(data.timezone);

  const byDate = useMemo(() => {
    const m: Record<string, ApiOrder[]> = {};
    (data?.orders ?? []).forEach((o) => {
      if (o.date) (m[o.date] ||= []).push(o);
    });
    Object.values(m).forEach((l) => l.sort((a, b) => (a.scheduledAt ?? "").localeCompare(b.scheduledAt ?? "")));
    return m;
  }, [data]);
  const blockedMap = useMemo(() => new Map((data?.blockedDates ?? []).map((b) => [b.date, b])), [data]);

  const monthCells = useMemo(() => {
    const first = new Date(y, mo, 1).getDay();
    const days = new Date(y, mo + 1, 0).getDate();
    return [...Array<null>(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  }, [y, mo]);

  const select = (k: string) => {
    setSelected(k);
  };
  const shift = (dir: number) => {
    if (view === "month") {
      const c = new Date(y, mo + dir, 1);
      setCursor(c);
      setSelected(iso(c.getFullYear(), c.getMonth(), 1));
    } else {
      const b = parse(selected);
      b.setDate(b.getDate() + dir * 7);
      setSelected(toIso(b));
      setCursor(new Date(b.getFullYear(), b.getMonth(), 1));
    }
  };
  const goToday = () => {
    const t = parse(todayIso);
    setCursor(new Date(t.getFullYear(), t.getMonth(), 1));
    setSelected(todayIso);
  };
  const switchView = (v: "month" | "week") => {
    setView(v);
    const s = parse(selected);
    setCursor(new Date(s.getFullYear(), s.getMonth(), 1));
  };

  const heading =
    view === "month"
      ? `${MONTHS[mo]} ${y}`
      : `${fmtDay(weekDays[0], { day: "numeric", month: "short" })} – ${fmtDay(weekDays[6], {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}`;
  const orders = data?.orders ?? [];
  const dayOrders = byDate[selected] ?? [];
  const selectedBlock = blockedMap.get(selected);

  const STATS = [
    { icon: CalendarDays, label: view === "month" ? `Bookings in ${MONTHS[mo]}` : "Bookings this week", value: orders.length },
    { icon: Hourglass, label: "Waiting for your answer", value: orders.filter((o) => o.status === "PENDING").length },
    { icon: CalendarCheck, label: "Confirmed", value: orders.filter((o) => o.status === "CONFIRMED").length },
    { icon: Ban, label: "Blocked days", value: data?.blockedDates.length ?? 0 },
  ];

  const Chip = ({ o, compact }: { o: ApiOrder; compact?: boolean }) => (
    <Link
      href={`/provider/p_orders/${o.id}`}
      onClick={(e) => e.stopPropagation()}
      title={`${o.service.title} · ${o.customer.name} · ${STATUS_META[o.status].label}`}
      className={cn(
        "block truncate rounded-sm px-1.5 py-0.5 text-[11px] font-medium hover:ring-1 hover:ring-current",
        STATUS_META[o.status].pill,
        compact && "rounded-md px-3 py-2 text-sm",
      )}
    >
      {compact ? `${o.slot ?? ""} · ${o.service.title} · ${o.customer.name}` : `${startTime(o)} ${o.service.title}`}
    </Link>
  );

  return (
    <div className="p-6">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Booking Calendar</h1>
            <p className="mt-1 text-sm text-muted-foreground">Your schedule and availability in one place.</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button asChild variant="outline" className="h-9 gap-2 rounded-md px-4 text-xs font-semibold">
              <Link href="/provider/p_orders">
                <Eye className="h-4 w-4" />
                All bookings
              </Link>
            </Button>
            <Button asChild className="h-9 gap-2 rounded-md px-4 text-xs font-semibold">
              <Link href="/provider/p_settings">
                <Settings className="h-4 w-4" />
                Business hours
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="flex items-center gap-3.5 rounded-md border border-border/80 bg-card p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                <s.icon className="h-5 w-5" />
              </span>
              <div>
                {isLoading ? (
                  <Skel className="h-7 w-10" />
                ) : (
                  <p className="text-2xl font-bold leading-none text-foreground tabular-nums">{s.value}</p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-6">
            <div className="overflow-hidden rounded-md border border-border/80 bg-card">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 bg-muted/20 p-4 sm:px-5">
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => shift(-1)}
                    aria-label="Previous"
                    className="h-9 w-9 rounded-md"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => shift(1)}
                    aria-label="Next"
                    className="h-9 w-9 rounded-md"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  <h2 className="ml-2 text-base font-bold tracking-tight sm:text-lg">{heading}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" onClick={goToday} className="h-9 rounded-md px-3.5 text-xs font-semibold">
                    Today
                  </Button>
                  <div className="inline-flex rounded-md border border-border/80 bg-background p-0.5 text-xs font-semibold">
                    {(["month", "week"] as const).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => switchView(v)}
                        className={cn(
                          "rounded-sm px-3 py-1.5 capitalize transition-colors",
                          view === v
                            ? "bg-foreground text-background"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {isError && !data ? (
                <div className="p-4">
                  <PageError message={(error as Error)?.message} onRetry={() => refetch()} />
                </div>
              ) : isLoading ? (
                <div className="p-5">
                  <Skel className="h-[420px]" />
                </div>
              ) : view === "month" ? (
                <div className={cn("p-3 transition-opacity sm:p-4", isFetching && "opacity-70")}>
                  <div className="mb-1.5 grid grid-cols-7 text-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {DOW.map((d) => (
                      <div key={d} className="py-1.5">
                        {d}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {monthCells.map((d, i) => {
                      if (!d) return <div key={`e${i}`} />;
                      const key = iso(y, mo, d);
                      const list = byDate[key] ?? [];
                      const isSel = key === selected;
                      const isBlocked = blockedMap.has(key);
                      const isToday = key === todayIso;
                      return (
                        <div
                          key={key}
                          role="button"
                          tabIndex={0}
                          onClick={() => select(key)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              select(key);
                            }
                          }}
                          className={cn(
                            "flex min-h-[68px] cursor-pointer flex-col rounded-md border p-2 text-left transition-colors sm:min-h-[100px]",
                            isSel
                              ? "border-primary bg-primary/5 ring-1 ring-primary"
                              : "border-border/70 hover:border-border hover:bg-muted/40",
                            isBlocked && "bg-muted/50",
                          )}
                        >
                          <span
                            className={cn(
                              "flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold",
                              isToday
                                ? "bg-primary text-primary-foreground"
                                : isSel
                                  ? "text-primary"
                                  : "text-foreground",
                            )}
                          >
                            {d}
                          </span>
                          {isBlocked && (
                            <span className="mt-auto hidden items-center gap-1 text-[11px] text-muted-foreground sm:flex">
                              <CalendarOff className="h-3 w-3" />
                              Day off
                            </span>
                          )}
                          <div className="mt-1.5 hidden space-y-1 sm:block">
                            {list.slice(0, 2).map((o) => (
                              <Chip key={o.id} o={o} />
                            ))}
                            {list.length > 2 && (
                              <div className="px-1 text-[11px] font-medium text-muted-foreground">
                                +{list.length - 2} more
                              </div>
                            )}
                          </div>
                          {list.length > 0 && (
                            <div className="mt-auto flex gap-1 sm:hidden">
                              {list.slice(0, 3).map((o) => (
                                <span
                                  key={o.id}
                                  className={cn("h-1.5 w-1.5 rounded-full", STATUS_META[o.status].dot.split(" ")[0])}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className={cn("divide-y divide-border/60 transition-opacity", isFetching && "opacity-70")}>
                  {weekDays.map((k) => {
                    const list = byDate[k] ?? [];
                    const d = parse(k);
                    const isToday = k === todayIso;
                    const blk = blockedMap.get(k);
                    return (
                      <div
                        key={k}
                        role="button"
                        tabIndex={0}
                        onClick={() => select(k)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") select(k);
                        }}
                        className={cn(
                          "flex w-full cursor-pointer gap-5 p-4 text-left transition-colors hover:bg-muted/40 sm:px-5",
                          k === selected && "bg-primary/5",
                        )}
                      >
                        <div className="w-14 shrink-0 text-center">
                          <p className="text-[11px] font-semibold uppercase text-muted-foreground">
                            {DOW[d.getDay()]}
                          </p>
                          <p
                            className={cn(
                              "mx-auto mt-1 flex h-9 w-9 items-center justify-center rounded-full text-base font-bold",
                              isToday ? "bg-primary text-primary-foreground" : k === selected ? "text-primary" : "",
                            )}
                          >
                            {d.getDate()}
                          </p>
                        </div>
                        <div className="min-w-0 flex-1 space-y-2">
                          {blk && (
                            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                              <CalendarOff className="h-4 w-4" />
                              Day off{blk.reason ? `: ${blk.reason}` : ""}
                            </p>
                          )}
                          {list.length === 0 && !blk && <p className="text-sm text-muted-foreground">No bookings</p>}
                          {list.map((o) => (
                            <Chip key={o.id} o={o} compact />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap gap-4 border-t border-border/70 bg-muted/20 px-4 py-3 text-xs text-muted-foreground sm:px-5">
                {LEGEND.map((l) => (
                  <span key={l.key} className="flex items-center gap-1.5">
                    <span className={cn("h-2 w-2 rounded-full", l.dot)} />
                    {STATUS_META[l.key].label.replace(" action", "")}
                  </span>
                ))}
                <span className="flex items-center gap-1.5">
                  <CalendarOff className="h-3.5 w-3.5" />
                  Day off
                </span>
                <span className="ml-auto">Cancelled bookings are not shown</span>
              </div>
            </div>

            <AvailabilityEditor today={todayIso} />
          </div>

          <aside className="overflow-hidden rounded-md border border-border/80 bg-card xl:sticky xl:top-24">
            <div className="border-b border-border/70 bg-muted/20 p-4 sm:p-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Selected day
              </p>
              <h3 className="mt-1 text-base font-bold tracking-tight sm:text-lg">
                {fmtDay(selected, { weekday: "long", day: "numeric", month: "long" })}
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {dayOrders.length} {dayOrders.length === 1 ? "job" : "jobs"} scheduled
              </p>
              {selectedBlock && (
                <p className="mt-2.5 flex items-center gap-1.5 rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
                  <CalendarOff className="h-3.5 w-3.5 shrink-0" />
                  Day off{selectedBlock.reason ? `: ${selectedBlock.reason}` : ""}. Customers cannot book it.
                </p>
              )}
            </div>
            <div className="space-y-3 p-4 sm:p-5">
              {isLoading && <Skel className="h-32" />}
              {!isLoading && dayOrders.length === 0 && (
                <div className="rounded-md border border-dashed border-border p-6 text-center">
                  <CalendarDays className="mx-auto h-7 w-7 text-muted-foreground" />
                  <p className="mt-2 text-xs text-muted-foreground">No jobs scheduled for this day.</p>
                </div>
              )}
              {dayOrders.map((o) => (
                <div key={o.id} className="rounded-md border border-border/80 bg-background p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/provider/p_orders/${o.id}`}
                        className="text-sm font-semibold leading-snug text-foreground hover:text-primary"
                      >
                        {o.service.title}
                      </Link>
                      <p className="mt-0.5 font-mono text-xs text-muted-foreground">{orderNo(o.number)}</p>
                    </div>
                    <StatusChip status={o.status} className="shrink-0" />
                  </div>
                  <div className="mt-3 space-y-1.5 text-xs text-muted-foreground">
                    {o.slot && (
                      <p className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        {o.slot}
                      </p>
                    )}
                    {o.address && (
                      <p className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        {addressLine(o.address)}
                      </p>
                    )}
                    {o.customer.phone && (
                      <p className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 shrink-0" />
                        {o.customer.phone}
                      </p>
                    )}
                    <p className="flex items-center justify-between border-t border-border/60 pt-2.5">
                      <span className="font-medium text-foreground">{o.customer.name}</span>
                      <span className="text-sm font-bold text-foreground tabular-nums">{money(o.total)}</span>
                    </p>
                  </div>
                  <div className="mt-3.5 space-y-2">
                    <OrderActions order={o} />
                    <Button asChild size="sm" variant="outline" className="h-9 rounded-md px-3.5 text-xs">
                      <Link href={`/provider/p_orders/${o.id}`}>Open details</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

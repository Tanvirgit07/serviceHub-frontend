"use client";

import React, { useState } from "react";
import { ArrowDownRight, ArrowUpRight, CalendarDays, Clock, DollarSign, Eye, Filter, LineChart, Loader2, MapPin, Percent, Repeat, Trophy } from "lucide-react";
import { DashboardPage } from "@/components/customer/PageHeader";
import { FilterPills, FinPanel } from "@/components/provider-fin/ui";
import { BarCompare, LineTrend } from "@/components/provider-p2/charts";
import { cn } from "@/lib/utils";
import { useAnalytics } from "@/features/provider-crm/hooks";
import type { Range } from "@/features/provider-crm/api";

const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

function Kpi({ label, value, delta, icon: Icon, unit = "%" }: { label: string; value: string; delta: number; icon: React.ElementType; unit?: string }) {
  const up = delta >= 0;
  return (
    <div className="rounded-2xl border border-border/70 bg-card p-4 shadow-2xs transition-all hover:-translate-y-0.5 hover:shadow-md sm:p-5">
      <div className="flex items-center justify-between">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span>
        <span className={cn("inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 text-xs font-bold", up ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600")}>
          {up ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}{Math.abs(delta)}{unit}
        </span>
      </div>
      <p className="mt-4 text-3xl font-extrabold leading-none tracking-tight text-foreground">{value}</p>
      <p className="mt-2 text-sm font-medium text-foreground/80">{label}</p>
      <p className="text-xs text-muted-foreground">vs previous period</p>
    </div>
  );
}

/** Provider Analytics backed by the real API (NEXT_PUBLIC_USE_BACKEND_ANALYTICS=true). */
export default function AnalyticsLive() {
  const [range, setRange] = useState<Range>("30d");
  const q = useAnalytics(range);
  const d = q.data;
  const top = Math.max(1, d?.funnel[0]?.value ?? 1);
  const maxRevenue = Math.max(1, ...(d?.topServices.map((s) => s.revenue) ?? [1]));

  return (
    <DashboardPage>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Analytics</h1><p className="mt-1 text-sm text-muted-foreground">Business performance · {d?.label ?? "…"}</p></div>
        <FilterPills value={range} onChange={setRange} items={[{ value: "7d", label: "7 days" }, { value: "30d", label: "30 days" }, { value: "90d", label: "90 days" }, { value: "12m", label: "12 months" }]} />
      </div>

      {q.isLoading ? <div className="flex items-center justify-center gap-2 rounded-3xl border border-border bg-card py-24 text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Crunching your numbers…</div>
        : q.isError || !d ? <div className="rounded-3xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">Couldn&apos;t load analytics. <button type="button" className="font-semibold text-primary hover:underline" onClick={() => q.refetch()}>Try again</button></div> : (
        <div className={cn("space-y-6 transition-opacity", q.isFetching && "opacity-60")}>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <Kpi label="Service views" value={d.kpis.views.toLocaleString()} delta={d.kpis.viewsDelta} icon={Eye} />
            <Kpi label="Conversion rate" value={`${d.kpis.conversion}%`} delta={d.kpis.conversionDelta} unit=" pts" icon={Percent} />
            <Kpi label="Repeat customers" value={`${d.kpis.repeat}%`} delta={d.kpis.repeatDelta} unit=" pts" icon={Repeat} />
            <Kpi label="Avg. order value" value={money(d.kpis.aov)} delta={d.kpis.aovDelta} icon={DollarSign} />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {[["Revenue (completed jobs)", money(d.kpis.revenue), d.kpis.revenueDelta], ["Bookings", String(d.kpis.bookings), d.kpis.bookingsDelta], ["Completed", String(d.kpis.completed), null]].map(([l, v, dl]) => (
              <div key={String(l)} className="rounded-2xl border border-border/70 bg-card p-4 shadow-2xs"><p className="text-xs text-muted-foreground">{l}</p><p className="mt-1 text-2xl font-extrabold">{v}</p>{dl !== null && <p className={cn("text-xs font-semibold", Number(dl) >= 0 ? "text-emerald-600" : "text-rose-600")}>{Number(dl) >= 0 ? "▲" : "▼"} {Math.abs(Number(dl))}% vs previous</p>}</div>))}
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <FinPanel className="xl:col-span-2" icon={LineChart} title="Traffic & bookings" description="Unique daily viewers, inquiries and bookings over time">
              <LineTrend data={d.trend} series={[{ key: "views", label: "Views" }, { key: "inquiries", label: "Inquiries", color: "#f59e0b" }, { key: "bookings", label: "Bookings", color: "#10b981" }]} />
            </FinPanel>
            <FinPanel icon={Filter} title="Conversion funnel" description="From first view to completed job">
              <ul className="space-y-5">{d.funnel.map((s, i) => (
                <li key={s.stage}><div className="mb-2 flex items-center justify-between text-sm"><span className="font-semibold">{s.stage}</span><span className="font-bold">{s.value.toLocaleString()}</span></div>
                  <div className="h-8 overflow-hidden rounded-xl bg-muted"><div className="flex h-full items-center rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground" style={{ width: `${Math.max(12, (s.value / top) * 100)}%`, opacity: 1 - i * 0.15 }}>{Math.round((s.value / top) * 1000) / 10}%</div></div></li>))}</ul>
            </FinPanel>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <FinPanel icon={CalendarDays} title="Bookings by weekday" description="Which days customers book you for"><BarCompare data={d.weekday} series={[{ key: "bookings", label: "Bookings" }]} height={240} /></FinPanel>
            <FinPanel icon={Clock} title="Bookings by hour of day" description="Peak appointment hours"><BarCompare data={d.hour} series={[{ key: "bookings", label: "Bookings", color: "#8b5cf6" }]} height={240} /></FinPanel>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <FinPanel className="xl:col-span-2" icon={Trophy} title="Top services" description="Ranked by revenue" bodyClassName="p-0">
              {d.topServices.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">No views or bookings in this period yet.</p> : (
                <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm">
                  <thead><tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground"><th className="px-6 py-4 font-semibold">Service</th><th className="px-4 py-4 text-right font-semibold">Views</th><th className="px-4 py-4 text-right font-semibold">Bookings</th><th className="px-4 py-4 text-right font-semibold">Conv.</th><th className="px-6 py-4 text-right font-semibold">Revenue</th></tr></thead>
                  <tbody>{d.topServices.map((s, i) => (
                    <tr key={s.id} className="border-b border-border/50 last:border-0 hover:bg-muted/30">
                      <td className="px-6 py-4"><div className="flex items-center gap-3"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-extrabold text-primary">{i + 1}</span><div className="min-w-0"><p className="max-w-[240px] truncate font-semibold">{s.title}</p><div className="mt-1.5 h-1.5 w-40 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(s.revenue / maxRevenue) * 100}%` }} /></div></div></div></td>
                      <td className="px-4 py-4 text-right">{s.views.toLocaleString()}</td><td className="px-4 py-4 text-right">{s.bookings}</td><td className="px-4 py-4 text-right">{s.conversion}%</td><td className="px-6 py-4 text-right text-base font-bold">{money(s.revenue)}</td>
                    </tr>))}</tbody></table></div>)}
            </FinPanel>
            <FinPanel icon={MapPin} title="Customer geography" description="Where your bookings come from">
              {d.geography.length === 0 ? <p className="text-sm text-muted-foreground">No bookings yet.</p> : <ul className="space-y-5">{d.geography.map((g) => (
                <li key={g.area}><div className="mb-2 flex items-center justify-between text-sm"><span className="inline-flex items-center gap-2 font-semibold"><MapPin className="h-4 w-4 text-primary" />{g.area}</span><span className="font-bold">{g.pct}%</span></div><div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all duration-700" style={{ width: `${Math.min(100, g.pct)}%` }} /></div></li>))}</ul>}
            </FinPanel>
          </div>
        </div>)}
    </DashboardPage>
  );
}

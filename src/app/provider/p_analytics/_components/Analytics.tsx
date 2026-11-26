"use client";

import React, { useMemo, useState } from "react";
import { DollarSign, Eye, Percent, Repeat, MapPin } from "lucide-react";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { Panel, PillTabs } from "@/components/provider-p2/Panel";
import { BarCompare, LineTrend } from "@/components/provider-p2/charts";
import { getAnalytics, RANGE_LABEL, type AnalyticsRange } from "@/data/provider/analyticsData";
import { formatCurrency } from "@/data/customerData";
import { cn } from "@/lib/utils";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

function Kpi({ label, value, delta, icon: Icon }: { label: string; value: string; delta: number; icon: React.ElementType }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight">{value}</p>
          <p className={cn("mt-1 inline-flex items-center text-[11px] font-semibold", delta >= 0 ? "text-emerald-600" : "text-rose-600")}>
            {delta >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}{Math.abs(delta)}% <span className="ml-1 font-normal text-muted-foreground">vs previous</span>
          </p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></div>
      </div>
    </div>
  );
}

export default function Analytics() {
  const [range, setRange] = useState<AnalyticsRange>("30d");
  const d = useMemo(() => getAnalytics(range), [range]);
  const top = d.funnel[0].value || 1;

  return (
    <DashboardPage>
      <PageHeader title="Analytics" description={`Business performance · ${RANGE_LABEL[range]}`}
        actions={<PillTabs value={range} onChange={setRange} items={[{ value: "7d", label: "7d" }, { value: "30d", label: "30d" }, { value: "90d", label: "90d" }, { value: "12m", label: "12m" }]} />} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Listing views" value={d.kpis.views.toLocaleString()} delta={d.kpis.viewsDelta} icon={Eye} />
        <Kpi label="Conversion rate" value={`${d.kpis.conversion}%`} delta={d.kpis.conversionDelta} icon={Percent} />
        <Kpi label="Repeat customers" value={`${d.kpis.repeat}%`} delta={d.kpis.repeatDelta} icon={Repeat} />
        <Kpi label="Avg. order value" value={formatCurrency(d.kpis.aov)} delta={d.kpis.aovDelta} icon={DollarSign} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2" title="Traffic & bookings" description="Views, inquiries and bookings over time">
          <LineTrend data={d.trend} series={[{ key: "views", label: "Views" }, { key: "inquiries", label: "Inquiries", color: "#f59e0b" }, { key: "bookings", label: "Bookings", color: "#10b981" }]} />
        </Panel>
        <Panel title="Conversion funnel" description="From first view to completed job">
          <ul className="space-y-4">
            {d.funnel.map((s, i) => (
              <li key={s.stage}>
                <div className="mb-1.5 flex items-center justify-between text-xs"><span className="font-semibold">{s.stage}</span><span className="font-bold">{s.value.toLocaleString()}</span></div>
                <div className="h-6 overflow-hidden rounded-lg bg-muted"><div className="flex h-full items-center rounded-lg bg-primary px-2 text-[10px] font-bold text-primary-foreground" style={{ width: `${Math.max(8, (s.value / top) * 100)}%`, opacity: 1 - i * 0.18 }}>{Math.round((s.value / top) * 1000) / 10}%</div></div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Bookings by weekday"><BarCompare data={d.weekday} series={[{ key: "bookings", label: "Bookings" }]} height={230} /></Panel>
        <Panel title="Bookings by hour of day"><BarCompare data={d.hour} series={[{ key: "bookings", label: "Bookings", color: "#8b5cf6" }]} height={230} /></Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2" title="Top services" bodyClassName="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead><tr className="border-b border-border/70 bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 font-semibold">Service</th><th className="px-5 py-3 text-right font-semibold">Views</th><th className="px-5 py-3 text-right font-semibold">Bookings</th>
                <th className="px-5 py-3 text-right font-semibold">Conv.</th><th className="px-5 py-3 text-right font-semibold">Revenue</th></tr></thead>
              <tbody>
                {d.topServices.map((s) => (
                  <tr key={s.id} className="border-b border-border/50 last:border-0">
                    <td className="max-w-[260px] truncate px-5 py-3 text-xs font-semibold">{s.title}</td>
                    <td className="px-5 py-3 text-right text-xs">{s.views.toLocaleString()}</td><td className="px-5 py-3 text-right text-xs">{s.bookings}</td>
                    <td className="px-5 py-3 text-right text-xs">{s.conversion}%</td><td className="px-5 py-3 text-right text-xs font-bold">{formatCurrency(s.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Customer geography" description="Where your bookings come from">
          <ul className="space-y-3.5">
            {d.geography.map((g) => (
              <li key={g.area}>
                <div className="mb-1 flex items-center justify-between text-xs"><span className="inline-flex items-center gap-1.5 font-semibold"><MapPin className="h-3 w-3 text-primary" />{g.area}</span><span className="text-muted-foreground">{g.pct}%</span></div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${g.pct * 3}%` }} /></div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </DashboardPage>
  );
}

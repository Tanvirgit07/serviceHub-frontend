"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Banknote, Clock, PiggyBank, TrendingUp, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { StatCard } from "@/components/customer/StatCard";
import { Panel, PillTabs } from "@/components/provider-p2/Panel";
import { AreaTrend, BarCompare } from "@/components/provider-p2/charts";
import { WithdrawDialog } from "@/components/provider-p2/WithdrawDialog";
import { dailyEarnings, earningsByService, monthlyEarnings, useFinance } from "@/data/provider/financeData";
import { formatCurrency } from "@/data/customerData";

type Range = "7d" | "30d" | "6m";

export default function Earnings() {
  const f = useFinance();
  const [range, setRange] = useState<Range>("6m");
  const [open, setOpen] = useState(false);

  const series = useMemo(
    () => (range === "6m" ? monthlyEarnings(f.txns, 6) : dailyEarnings(f.txns, range === "7d" ? 7 : 30)),
    [f.txns, range]
  );
  const byService = useMemo(() => earningsByService(f.txns), [f.txns]);
  const top = byService.slice(0, 5);
  const totalGross = byService.reduce((s, x) => s + x.gross, 0);

  return (
    <DashboardPage>
      <PageHeader
        title="Earnings"
        description="Your balance, income trends and which services earn the most."
        actions={
          <>
            <Button asChild variant="outline" className="rounded-xl"><Link href="/provider/p_transactions">View transactions</Link></Button>
            <Button className="gap-2 rounded-xl" onClick={() => setOpen(true)}><Banknote className="h-4 w-4" />Withdraw</Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Available balance" value={formatCurrency(f.balances.available)} hint="Ready to withdraw" icon={Wallet} tone="emerald" />
        <StatCard label="Pending clearance" value={formatCurrency(f.balances.pending)} hint="Orders not yet completed" icon={Clock} tone="amber" />
        <StatCard label="This month" value={formatCurrency(f.balances.thisMonth)} hint="Net of platform fees" icon={TrendingUp} tone="blue" />
        <StatCard label="Lifetime earnings" value={formatCurrency(f.balances.lifetime)} hint="Since you joined" icon={PiggyBank} tone="neutral" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel
          className="lg:col-span-2" title="Earnings over time" description="Net income after platform commission"
          action={<PillTabs value={range} onChange={setRange} items={[{ value: "7d", label: "7 days" }, { value: "30d", label: "30 days" }, { value: "6m", label: "6 months" }]} />}
        >
          <AreaTrend data={series} money series={[{ key: "net", label: "Net earnings" }, ...(range === "6m" ? [{ key: "gross", label: "Gross", color: "#10b981" }] : [])]} />
        </Panel>

        <Panel title="Top services" description="Share of gross revenue">
          {top.length === 0 ? <p className="text-sm text-muted-foreground">No completed orders yet.</p> : (
            <ul className="space-y-4">
              {top.map((s) => {
                const pct = totalGross ? Math.round((s.gross / totalGross) * 100) : 0;
                return (
                  <li key={s.service}>
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-semibold">{s.service}</span>
                      <span className="shrink-0 font-bold">{formatCurrency(s.gross)}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} /></div>
                    <p className="mt-1 text-[11px] text-muted-foreground">{s.orders} orders · {pct}%</p>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Earnings by service" description="Gross revenue per service (all time)">
        <BarCompare layout="vertical" money height={Math.max(220, byService.slice(0, 8).length * 38)} data={byService.slice(0, 8).map((s) => ({ label: s.service.length > 22 ? `${s.service.slice(0, 22)}…` : s.service, gross: s.gross }))} series={[{ key: "gross", label: "Gross revenue" }]} />
      </Panel>

      <div className="flex items-center justify-between rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm">
        <p className="text-muted-foreground">Payouts go out automatically on your schedule — or withdraw any time above $20.</p>
        <Button asChild variant="ghost" size="sm" className="gap-1"><Link href="/provider/p_payouts">Manage payouts <ArrowUpRight className="h-3.5 w-3.5" /></Link></Button>
      </div>

      <WithdrawDialog open={open} onOpenChange={setOpen} available={f.balances.available} methods={f.methods} onRequest={f.requestPayout} />
    </DashboardPage>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Banknote, BarChart3, Clock, LineChart, PiggyBank, Trophy, TrendingUp, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardPage } from "@/components/customer/PageHeader";
import { FilterPills, FinPanel, StatTile } from "@/components/provider-fin/ui";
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
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Earnings</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your balance, income trends and which services earn the most.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button asChild variant="outline" className="h-11 rounded-xl px-5 text-sm"><Link href="/provider/p_transactions">View transactions</Link></Button>
          <Button className="h-11 gap-2 rounded-xl px-5 text-sm font-semibold shadow-sm" onClick={() => setOpen(true)}><Banknote className="h-4 w-4" />Withdraw</Button>
        </div>
      </div>

      {/* Hero balance + stats */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)]">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-primary/70 p-6 text-primary-foreground shadow-md sm:p-8">
          <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 left-1/3 h-52 w-52 rounded-full bg-black/10" />
          <div className="relative">
            <p className="flex items-center gap-2 text-sm font-medium text-primary-foreground/85"><Wallet className="h-4 w-4" />Available balance</p>
            <p className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">{formatCurrency(f.balances.available)}</p>
            <p className="mt-2 text-sm text-primary-foreground/80">Ready to withdraw any time above $20.</p>
            <Button onClick={() => setOpen(true)} className="mt-6 h-11 gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-black shadow-sm hover:bg-white/90">
              <Banknote className="h-4 w-4" />Withdraw now
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatTile label="Pending clearance" value={formatCurrency(f.balances.pending)} hint="Orders not yet completed" icon={Clock} tone="amber" />
          <StatTile label="This month" value={formatCurrency(f.balances.thisMonth)} hint="Net of platform fees" icon={TrendingUp} tone="blue" />
          <StatTile label="Lifetime earnings" value={formatCurrency(f.balances.lifetime)} hint="Since you joined" icon={PiggyBank} tone="emerald" />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <FinPanel
          className="xl:col-span-2" icon={LineChart} title="Earnings over time" description="Net income after platform commission"
          action={<FilterPills value={range} onChange={setRange} items={[{ value: "7d", label: "7 days" }, { value: "30d", label: "30 days" }, { value: "6m", label: "6 months" }]} />}
        >
          <AreaTrend data={series} money series={[{ key: "net", label: "Net earnings" }, ...(range === "6m" ? [{ key: "gross", label: "Gross", color: "#10b981" }] : [])]} />
        </FinPanel>

        <FinPanel icon={Trophy} title="Top services" description="Share of gross revenue">
          {top.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">No completed orders yet.</p> : (
            <ul className="space-y-5">
              {top.map((s, i) => {
                const pct = totalGross ? Math.round((s.gross / totalGross) * 100) : 0;
                return (
                  <li key={s.service}>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-extrabold text-primary">{i + 1}</span>
                        <span className="truncate text-sm font-semibold text-foreground">{s.service}</span>
                      </span>
                      <span className="shrink-0 text-sm font-bold text-foreground">{formatCurrency(s.gross)}</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all duration-700" style={{ width: `${pct}%` }} /></div>
                    <p className="mt-1.5 text-xs text-muted-foreground">{s.orders} orders · {pct}% of revenue</p>
                  </li>
                );
              })}
            </ul>
          )}
        </FinPanel>
      </div>

      <FinPanel icon={BarChart3} title="Earnings by service" description="Gross revenue per service (all time)">
        <BarCompare layout="vertical" money height={Math.max(240, byService.slice(0, 8).length * 42)} data={byService.slice(0, 8).map((s) => ({ label: s.service.length > 22 ? `${s.service.slice(0, 22)}…` : s.service, gross: s.gross }))} series={[{ key: "gross", label: "Gross revenue" }]} />
      </FinPanel>

      <div className="flex flex-col gap-3 rounded-3xl border border-primary/20 bg-primary/5 p-5 text-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <p className="text-muted-foreground">Payouts go out automatically on your schedule — or withdraw any time above $20.</p>
        <Button asChild variant="outline" className="h-10 w-fit gap-1.5 rounded-xl bg-background"><Link href="/provider/p_payouts">Manage payouts <ArrowUpRight className="h-4 w-4" /></Link></Button>
      </div>

      <WithdrawDialog open={open} onOpenChange={setOpen} available={f.balances.available} methods={f.methods} onRequest={f.requestPayout} />
    </DashboardPage>
  );
}

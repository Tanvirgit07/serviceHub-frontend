"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, Banknote, BarChart3, CheckCircle2, Clock, CreditCard, Info, LineChart, Lock, PiggyBank, Percent, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardPage } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { FinPanel, StatTile } from "@/components/provider-fin/ui";
import { AreaTrend } from "@/components/provider-p2/charts";
import { useConfirmPayDue, usePayDue, usePayoutMethods, useProviderEarnings } from "@/features/provider-payments/hooks";
import { RequestPayoutDialog } from "@/features/provider-payments/PayoutDialogs";
import { Notice, PageError, Skel, money, monthLabel } from "@/features/provider-payments/shared";

export default function EarningsLive() {
  const q = useProviderEarnings();
  const methods = usePayoutMethods();
  const payDue = usePayDue();
  const confirmPayDue = useConfirmPayDue();
  const searchParams = useSearchParams();
  const router = useRouter();
  const confirmedRef = useRef<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const sid = searchParams.get("due_session");
    if (sid && confirmedRef.current !== sid) {
      confirmedRef.current = sid;
      confirmPayDue.mutate(sid, {
        onSettled: () => router.replace("/provider/p_earnings"),
      });
    }
  }, [searchParams, confirmPayDue, router]);

  const d = q.data;
  const series = useMemo(() => (d?.monthly ?? []).map((m) => ({ label: monthLabel(m.month), earned: m.earned })), [d]);

  if (q.isError && !d) return <DashboardPage><PageError message={q.error?.message} onRetry={() => q.refetch()} /></DashboardPage>;
  if (!d) {
    return (
      <DashboardPage>
        <Skel className="h-12 w-64" />
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)]"><Skel className="h-52" /><div className="grid gap-4 sm:grid-cols-3"><Skel className="h-28" /><Skel className="h-28" /><Skel className="h-28" /></div></div>
        <Skel className="h-72" /><Skel className="h-64" />
      </DashboardPage>
    );
  }
  const { balance: b, lifetime: l } = d;
  const totalEarned = d.byService.reduce((s, x) => s + x.earned, 0);

  return (
    <DashboardPage>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Earnings</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your balance, income over time and which services earn the most.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button asChild variant="outline" className="h-11 rounded-xl px-5 text-sm"><Link href="/provider/p_transactions">View transactions</Link></Button>
          <Button className="h-11 gap-2 rounded-xl px-5 text-sm font-semibold shadow-sm" onClick={() => setOpen(true)}><Banknote className="h-4 w-4" />Request payout</Button>
        </div>
      </div>

      {b.owed > 0 && (
        <Notice tone="warning" title={d.cash?.paused ? `New cash bookings are paused — you owe the platform ${money(b.owed)}` : `You owe the platform ${money(b.owed)}`}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p>
              This is the platform commission for jobs where the customer paid you in cash. We deduct it from your next card earnings automatically, or you can pay it off now.
              {d.cash?.paused
                ? " Customers can still book you and pay by card; cash bookings come back once this is below the limit."
                : d.cash && d.cash.limit > 0 ? ` New cash bookings pause if it reaches ${money(d.cash.limit)}.` : ""}
            </p>
            <Button
              size="sm"
              className="shrink-0 gap-1.5 rounded-xl bg-amber-600 text-white hover:bg-amber-700"
              disabled={payDue.isPending}
              onClick={() => payDue.mutate({})}
            >
              <CreditCard className="h-4 w-4" />
              {payDue.isPending ? "Processing…" : `Pay due (${money(b.owed)})`}
            </Button>
          </div>
        </Notice>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)]">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-primary/70 p-6 text-primary-foreground shadow-md sm:p-8">
          <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 left-1/3 h-52 w-52 rounded-full bg-black/10" />
          <div className="relative">
            <p className="flex items-center gap-2 text-sm font-medium text-primary-foreground/85"><Wallet className="h-4 w-4" />Available to withdraw</p>
            <p className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">{money(b.available)}</p>
            <p className="mt-2 text-sm text-primary-foreground/80">Money from completed jobs that you can ask us to send you now.</p>
            <Button onClick={() => setOpen(true)} className="mt-6 h-11 gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-black shadow-sm hover:bg-white/90"><Banknote className="h-4 w-4" />Withdraw now</Button>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-2">
          <StatTile label="Pending" value={money(b.pending)} hint="Paid online, job not finished yet. It becomes available once the job is completed." icon={Clock} tone="amber" />
          <StatTile label="Reserved for payouts" value={money(b.reserved)} hint="Already set aside for payout requests you made." icon={Lock} tone="blue" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label="Lifetime earned" value={money(l.earned)} hint={`From ${l.orders} completed job${l.orders === 1 ? "" : "s"}, after commission`} icon={PiggyBank} tone="emerald" />
        <StatTile label="Platform commission" value={money(l.commission)} hint="Charged on the service price only" icon={Percent} tone="amber" />
        <StatTile label="Paid out so far" value={money(l.paidOut)} hint="Money already sent to you" icon={CheckCircle2} tone="primary" />
      </div>

      <Notice title="How your money works">
        <ul className="list-disc space-y-1 pl-5">
          <li>The platform takes a commission on the <b>service price only</b>. Taxes and fees paid by the customer are not part of it.</li>
          <li>Earnings from online payments become <b>withdrawable once the job is completed</b>.</li>
          <li>For cash jobs the customer pays you directly, and the commission is deducted from your next earnings.</li>
        </ul>
      </Notice>

      <FinPanel icon={LineChart} title="Earnings over time" description="What you earned each month, after commission (last 12 months)">
        {series.every((s) => s.earned === 0) ? <p className="py-10 text-center text-sm text-muted-foreground">No earnings in the last 12 months yet.</p> : <AreaTrend data={series} money series={[{ key: "earned", label: "Earned" }]} />}
      </FinPanel>

      <FinPanel icon={BarChart3} title="Earnings by service" description="What each of your services has earned you (all time, after commission)" bodyClassName="p-0">
        {d.byService.length === 0 ? (
          <div className="p-6"><EmptyState icon={BarChart3} title="No earnings yet" description="Once you complete a job, you will see which services earn the most." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead><tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-6 py-4 font-semibold">Service</th><th className="px-4 py-4 text-right font-semibold">Jobs</th><th className="px-4 py-4 text-right font-semibold">Share</th><th className="px-6 py-4 text-right font-semibold">Earned</th></tr></thead>
              <tbody>
                {d.byService.map((s) => {
                  const pct = totalEarned > 0 ? Math.round((s.earned / totalEarned) * 100) : 0;
                  return (
                    <tr key={s.serviceId} className="border-b border-border/50 last:border-0">
                      <td className="px-6 py-4 font-semibold text-foreground">{s.title}</td>
                      <td className="px-4 py-4 text-right text-muted-foreground">{s.orders}</td>
                      <td className="px-4 py-4"><div className="ml-auto flex w-32 items-center justify-end gap-2"><div className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} /></div><span className="w-9 text-right text-xs text-muted-foreground">{pct}%</span></div></td>
                      <td className="px-6 py-4 text-right font-bold text-foreground">{money(s.earned)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </FinPanel>

      <div className="flex flex-col gap-3 rounded-3xl border border-primary/20 bg-primary/5 p-5 text-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <p className="flex items-center gap-2 text-muted-foreground"><Info className="h-4 w-4 shrink-0" />Ask for a payout any time from the Payouts page, where you also manage your bank, bKash and Nagad details.</p>
        <Button asChild variant="outline" className="h-10 w-fit gap-1.5 rounded-xl bg-background"><Link href="/provider/p_payouts">Manage payouts <ArrowUpRight className="h-4 w-4" /></Link></Button>
      </div>

      <RequestPayoutDialog open={open} onOpenChange={setOpen} available={b.available} methods={methods.data ?? []} />
    </DashboardPage>
  );
}

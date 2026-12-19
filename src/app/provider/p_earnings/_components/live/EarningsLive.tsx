"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Banknote,
  BarChart3,
  CheckCircle2,
  Clock,
  CreditCard,
  Info,
  LineChart,
  Lock,
  Percent,
  PiggyBank,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
  const router = useRouter();
  const confirmedRef = useRef<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const sid = new URLSearchParams(window.location.search).get("due_session");
    if (sid && confirmedRef.current !== sid) {
      confirmedRef.current = sid;
      confirmPayDue.mutate(sid, {
        onSettled: () => router.replace("/provider/p_earnings"),
      });
    }
  }, [confirmPayDue, router]);

  const d = q.data;
  const series = useMemo(() => (d?.monthly ?? []).map((m) => ({ label: monthLabel(m.month), earned: m.earned })), [d]);

  if (q.isError && !d) {
    return (
      <div className="p-6">
        <PageError message={q.error?.message} onRetry={() => q.refetch()} />
      </div>
    );
  }
  if (!d) {
    return (
      <div className="space-y-6 p-6">
        <Skel className="h-12 w-64 rounded-md" />
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)]">
          <Skel className="h-48 rounded-md" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Skel className="h-28 rounded-md" />
            <Skel className="h-28 rounded-md" />
          </div>
        </div>
        <Skel className="h-72 rounded-md" />
        <Skel className="h-64 rounded-md" />
      </div>
    );
  }
  const { balance: b, lifetime: l } = d;
  const totalEarned = d.byService.reduce((s, x) => s + x.earned, 0);

  return (
    <div className="p-6">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Earnings</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Your balance, income over time and which services earn the most.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild variant="outline" className="h-9 rounded-md px-4 text-xs font-semibold">
              <Link href="/provider/p_transactions">View transactions</Link>
            </Button>
            <Button className="h-9 gap-1.5 rounded-md px-4 text-xs font-semibold" onClick={() => setOpen(true)}>
              <Banknote className="h-4 w-4" />
              Request payout
            </Button>
          </div>
        </div>

        {b.owed > 0 && (
          <Notice
            tone="warning"
            title={
              d.cash?.paused
                ? `New cash bookings are paused — you owe the platform ${money(b.owed)}`
                : `You owe the platform ${money(b.owed)}`
            }
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p>
                This is the platform commission for jobs where the customer paid you in cash. We deduct it from your next
                card earnings automatically, or you can pay it off now.
                {d.cash?.paused
                  ? " Customers can still book you and pay by card; cash bookings come back once this is below the limit."
                  : d.cash && d.cash.limit > 0
                    ? ` New cash bookings pause if it reaches ${money(d.cash.limit)}.`
                    : ""}
              </p>
              <Button
                size="sm"
                className="h-9 shrink-0 gap-1.5 rounded-md bg-amber-600 px-3.5 text-xs font-semibold text-white hover:bg-amber-700"
                disabled={payDue.isPending}
                onClick={() => payDue.mutate({})}
              >
                <CreditCard className="h-3.5 w-3.5" />
                {payDue.isPending ? "Processing..." : `Pay due (${money(b.owed)})`}
              </Button>
            </div>
          </Notice>
        )}

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)]">
          <div className="rounded-md bg-slate-900 p-6 text-white">
            <p className="flex items-center gap-2 text-xs font-medium text-slate-300">
              <Wallet className="h-4 w-4" />
              Available to withdraw
            </p>
            <p className="mt-2.5 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">{money(b.available)}</p>
            <p className="mt-1.5 text-xs text-slate-300 sm:text-sm">
              Money from completed jobs that you can ask us to send you now.
            </p>
            <Button
              onClick={() => setOpen(true)}
              className="mt-5 h-9 gap-1.5 rounded-md bg-white px-4 text-xs font-semibold text-slate-900 hover:bg-white/90"
            >
              <Banknote className="h-4 w-4" />
              Withdraw now
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <StatTile
              label="Pending"
              value={money(b.pending)}
              hint="Paid online, job not finished yet. It becomes available once the job is completed."
              icon={Clock}
              tone="amber"
            />
            <StatTile
              label="Reserved for payouts"
              value={money(b.reserved)}
              hint="Already set aside for payout requests you made."
              icon={Lock}
              tone="blue"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatTile
            label="Lifetime earned"
            value={money(l.earned)}
            hint={`From ${l.orders} completed job${l.orders === 1 ? "" : "s"}, after commission`}
            icon={PiggyBank}
            tone="emerald"
          />
          <StatTile
            label="Platform commission"
            value={money(l.commission)}
            hint="Charged on the service price only"
            icon={Percent}
            tone="amber"
          />
          <StatTile
            label="Paid out so far"
            value={money(l.paidOut)}
            hint="Money already sent to you"
            icon={CheckCircle2}
            tone="primary"
          />
        </div>

        <Notice title="How your money works">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              The platform takes a commission on the <b>service price only</b>. Taxes and fees paid by the customer are
              not part of it.
            </li>
            <li>
              Earnings from online payments become <b>withdrawable once the job is completed</b>.
            </li>
            <li>
              For cash jobs the customer pays you directly, and the commission is deducted from your next earnings.
            </li>
          </ul>
        </Notice>

        <FinPanel
          icon={LineChart}
          title="Earnings over time"
          description="What you earned each month, after commission (last 12 months)"
        >
          {series.every((s) => s.earned === 0) ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No earnings in the last 12 months yet.</p>
          ) : (
            <AreaTrend data={series} money series={[{ key: "earned", label: "Earned" }]} />
          )}
        </FinPanel>

        <FinPanel
          icon={BarChart3}
          title="Earnings by service"
          description="What each of your services has earned you (all time, after commission)"
          bodyClassName="p-0"
        >
          {d.byService.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={BarChart3}
                title="No earnings yet"
                description="Once you complete a job, you will see which services earn the most."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border/60 bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="px-5 py-3.5 font-semibold">Service</th>
                    <th className="px-4 py-3.5 text-right font-semibold">Jobs</th>
                    <th className="px-4 py-3.5 text-right font-semibold">Share</th>
                    <th className="px-5 py-3.5 text-right font-semibold">Earned</th>
                  </tr>
                </thead>
                <tbody>
                  {d.byService.map((s) => {
                    const pct = totalEarned > 0 ? Math.round((s.earned / totalEarned) * 100) : 0;
                    return (
                      <tr key={s.serviceId} className="border-b border-border/50 last:border-0">
                        <td className="px-5 py-3.5 font-medium text-foreground">{s.title}</td>
                        <td className="px-4 py-3.5 text-right text-muted-foreground tabular-nums">{s.orders}</td>
                        <td className="px-4 py-3.5">
                          <div className="ml-auto flex w-32 items-center justify-end gap-2">
                            <div className="h-2 flex-1 overflow-hidden rounded bg-muted">
                              <div className="h-full rounded bg-primary" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="w-9 text-right text-xs text-muted-foreground tabular-nums">{pct}%</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-foreground tabular-nums">
                          {money(s.earned)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </FinPanel>

        <div className="flex flex-col gap-3 rounded-md border border-border/80 bg-muted/20 p-4 text-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <p className="flex items-center gap-2 text-xs text-muted-foreground sm:text-sm">
            <Info className="h-4 w-4 shrink-0" />
            Ask for a payout any time from the Payouts page, where you also manage your bank, bKash and Nagad details.
          </p>
          <Button asChild variant="outline" className="h-9 w-fit gap-1.5 rounded-md bg-background px-4 text-xs font-semibold">
            <Link href="/provider/p_payouts">
              Manage payouts <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        <RequestPayoutDialog open={open} onOpenChange={setOpen} available={b.available} methods={methods.data ?? []} />
      </div>
    </div>
  );
}

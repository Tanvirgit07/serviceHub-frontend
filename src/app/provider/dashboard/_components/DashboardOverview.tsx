"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSession } from "next-auth/react";
import {
  Banknote, CalendarDays, CheckCircle2, ClipboardList, DollarSign, MessageCircle, Percent, PlusCircle, Sparkles, Star as StarIcon, Timer, ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { StatCard } from "@/components/customer/StatCard";
import { Stars } from "@/components/customer/Stars";
import { Panel } from "@/components/provider-p2/Panel";
import { BarCompare, Donut } from "@/components/provider-p2/charts";
import { getStoredServices, type Service } from "@/data/servicesData";
import { getStoredOrders, type OrderItem } from "@/data/ordersData";
import { monthlyEarnings, useFinance } from "@/data/provider/financeData";
import { formatCurrency, formatDate, getInitials } from "@/data/customerData";
import { useProviderReviewList } from "@/features/reviews/hooks";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardOrders } from "./live/useDashboardOrders";
import UpcomingJobsLive from "./live/UpcomingJobsLive";
import { useDashboardMoney } from "./live/useDashboardMoney";

const STATUS_VARIANT = { PENDING: "warning", CONFIRMED: "info", COMPLETED: "success", CANCELLED: "danger" } as const;

const PROFILE_STEPS = [
  { label: "Business details added", done: true },
  { label: "Documents verified", done: true },
  { label: "At least one service live", done: true },
  { label: "Payout method connected", done: true },
  { label: "Add a business logo & cover", done: false },
];

export default function DashboardOverview() {
  const { data: session } = useSession();
  const finance = useFinance();
  const [services, setServices] = useState<Service[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);

  useEffect(() => {
    setServices(getStoredServices());
    setOrders(getStoredOrders());
  }, []);

  const live = useDashboardOrders();
  const money = useDashboardMoney();
  const reviewsQ = useProviderReviewList({ page: 1, limit: 3 });
  const name = session?.user?.name || "Service Partner";
  const pending = live.on ? { length: live.counts?.PENDING ?? 0 } : orders.filter((o) => o.status === "PENDING");
  const upcoming = orders.filter((o) => o.status === "PENDING" || o.status === "CONFIRMED").sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
  const ratingAvg = reviewsQ.data?.meta.summary.ratingAvg ?? 0;
  const ratingCount = reviewsQ.data?.meta.summary.ratingCount ?? 0;
  const recentReviews = reviewsQ.data?.items ?? [];
  const completedPct = PROFILE_STEPS.filter((s) => s.done).length / PROFILE_STEPS.length;

  const revenue = useMemo(() => monthlyEarnings(finance.txns, 6), [finance.txns]);
  const statusData = useMemo(
    () => (["COMPLETED", "CONFIRMED", "PENDING", "CANCELLED"] as const).map((s) => ({ name: s.charAt(0) + s.slice(1).toLowerCase(), value: live.on ? live.counts?.[s] ?? 0 : orders.filter((o) => o.status === s).length })),
    [orders, live.on, live.counts]
  );
  const prevMonth = revenue.length > 1 ? revenue[revenue.length - 2].net : 0;
  const delta = prevMonth ? Math.round(((finance.balances.thisMonth - prevMonth) / prevMonth) * 100) : 0;

  return (
    <div className="w-full space-y-6 p-6">
      {/* welcome */}
      <div className="rounded-xl bg-slate-900 p-6 text-white sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-[26px]">Welcome back, {name.split(" ")[0]}</h1>
            <p className="mt-1 max-w-md text-sm text-slate-300">
              {pending.length > 0
                ? `You have ${pending.length} booking request${pending.length > 1 ? "s" : ""} waiting for your response.`
                : "No pending requests — a great time to add a new service."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="lg" className="h-10 rounded-lg bg-white px-5 text-sm font-semibold text-slate-900 shadow-none hover:bg-slate-100">
              <Link href="/provider/p_orders">
                Review requests
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-10 rounded-lg border-white/25 bg-transparent px-4 text-sm font-semibold text-white hover:bg-white/10 hover:text-white">
              <Link href="/provider/p_services/create">Add service</Link>
            </Button>
          </div>
        </div>
      </div>

      {/* stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {live.on
          ? <StatCard label="Today's jobs" value={live.todayCount} hint="Pending, confirmed or in progress" icon={CalendarDays} tone="emerald" />
          : money.on
            ? <StatCard label="Earned this month" value={money.loading || money.error ? "--" : formatCurrency(money.thisMonth)} hint={money.error ? "Could not load" : money.deltaPct === null ? "After platform commission" : `${money.deltaPct >= 0 ? "▲" : "▼"} ${Math.abs(money.deltaPct)}% vs last month`} icon={DollarSign} tone="emerald" />
            : <StatCard label="Revenue this month" value={formatCurrency(finance.balances.thisMonth)} hint={`${delta >= 0 ? "▲" : "▼"} ${Math.abs(delta)}% vs last month`} icon={DollarSign} tone="emerald" />}
        <StatCard label="Total orders" value={live.on ? live.total : orders.length} hint={`${pending.length} pending`} icon={ClipboardList} tone="blue" />
        <StatCard
          label="Average rating"
          value={reviewsQ.isLoading ? "--" : ratingCount > 0 ? ratingAvg.toFixed(1) : "–"}
          hint={`${ratingCount} review${ratingCount === 1 ? "" : "s"}`}
          icon={StarIcon}
          tone="amber"
        />
        {money.on
          ? <StatCard label="Available balance" value={money.loading || money.error ? "--" : formatCurrency(money.available)} hint={money.error ? "Could not load" : "Ready to withdraw"} icon={Banknote} tone="neutral" />
          : <StatCard label="Response rate" value="96%" hint="Avg. reply in 18 min" icon={Percent} tone="neutral" />}
      </div>

      {/* charts */}
      <div className="grid gap-6 lg:grid-cols-3">
        {(!live.on || money.on) && <Panel className="lg:col-span-2" title="Revenue" description="Net earnings, last 6 months"
          action={<Button asChild variant="ghost" size="sm" className="gap-1 text-xs"><Link href="/provider/p_earnings">Details <ArrowRight className="h-3 w-3" /></Link></Button>}>
          {money.on
            ? money.loading ? <div className="h-60 animate-pulse rounded-xl bg-muted/70" />
              : money.error ? <div className="py-10 text-center text-sm text-muted-foreground">Could not load your earnings. <button type="button" className="font-semibold text-primary hover:underline" onClick={money.retry}>Try again</button></div>
              : <BarCompare data={money.chart} money series={[{ key: "earned", label: "Earned", color: "#10b981" }]} height={240} />
            : <BarCompare data={revenue} money series={[{ key: "net", label: "Net earnings", color: "#10b981" }]} height={240} />}
        </Panel>}
        <Panel className={live.on && !money.on ? "lg:col-span-3" : undefined} title="Orders by status">
          <Donut data={statusData} colors={["#10b981", "#3b82f6", "#f59e0b", "#f43f5e"]} />
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* upcoming jobs */}
        <Panel className="lg:col-span-2" title="Upcoming jobs" description="Next bookings on your schedule"
          action={<Button asChild variant="ghost" size="sm" className="gap-1 text-xs"><Link href="/provider/p_calendar">Calendar <ArrowRight className="h-3 w-3" /></Link></Button>} bodyClassName="p-0">
          {live.on ? <UpcomingJobsLive loading={live.loading} error={live.error} retry={live.retry} orders={live.upcoming} /> : upcoming.length === 0 ? <p className="p-6 text-sm text-muted-foreground">No upcoming jobs right now.</p> : (
            <ul className="divide-y divide-border/60">
              {upcoming.slice(0, 5).map((o) => (
                <li key={o.id}>
                  <Link href={`/provider/p_orders/${o.id}`} className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-muted/40">
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900">
                      <span className="text-[10px] font-bold uppercase">{new Date(`${o.scheduledDate}T00:00:00`).toLocaleDateString("en-US", { month: "short" })}</span>
                      <span className="text-lg font-bold leading-none">{new Date(`${o.scheduledDate}T00:00:00`).getDate()}</span>
                    </div>
                    <div className="relative hidden h-11 w-11 shrink-0 overflow-hidden rounded-lg sm:block"><Image src={o.serviceImage} alt="" fill sizes="44px" className="object-cover" /></div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{o.serviceTitle}</p>
                      <p className="flex items-center gap-1 truncate text-xs text-muted-foreground"><Timer className="h-3 w-3" />{o.scheduledTimeSlot} · {o.customer.name}</p>
                    </div>
                    <div className="text-right"><p className="text-sm font-bold">{formatCurrency(o.price)}</p><Badge variant={STATUS_VARIANT[o.status]}>{o.status.charAt(0) + o.status.slice(1).toLowerCase()}</Badge></div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* profile strength + quick actions */}
        <div className="space-y-6">
          <Panel
            title="Profile strength"
            description="Complete your profile to build customer trust"
            action={
              <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {Math.round(completedPct * 100)}%
              </span>
            }
          >
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${completedPct * 100}%` }} />
            </div>
            <ul className="mt-4 space-y-2 text-xs">
              {PROFILE_STEPS.map((s) => (
                <li key={s.label} className={`flex items-center gap-2 ${s.done ? "text-muted-foreground" : "font-semibold text-foreground"}`}>
                  <CheckCircle2 className={`h-4 w-4 shrink-0 ${s.done ? "text-emerald-600" : "text-muted-foreground/40"}`} />
                  <span>{s.label}</span>
                </li>
              ))}
            </ul>
            <Link href="/provider/p_profile" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-foreground hover:underline">
              Complete profile <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Panel>

          <Panel title="Quick actions">
            <div className="grid grid-cols-2 gap-3">
              {[
                { href: "/provider/p_services/create", label: "Add service", icon: PlusCircle },
                { href: "/provider/p_calendar", label: "View calendar", icon: CalendarDays },
                { href: "/provider/p_earnings", label: "Withdraw", icon: Banknote },
                { href: "/provider/p_messages", label: "Messages", icon: MessageCircle },
              ].map((a) => (
                <Link key={a.label} href={a.href} className="group flex flex-col items-center gap-2 rounded-lg border border-border/80 p-4 text-center text-xs font-semibold transition-colors hover:border-slate-400 dark:hover:border-slate-600">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-foreground transition-colors group-hover:bg-slate-900 group-hover:text-white dark:group-hover:bg-slate-100 dark:group-hover:text-slate-900"><a.icon className="h-4 w-4" /></span>
                  {a.label}
                </Link>
              ))}
            </div>
            <div className="mt-4 rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
              <p className="flex items-center gap-1.5 font-semibold text-foreground"><Sparkles className="h-3.5 w-3.5 text-emerald-600" />{services.filter((s) => s.availability).length} active services</p>
              <p className="mt-1">Available balance: <b className="text-foreground">{money.on ? (money.loading || money.error ? "--" : formatCurrency(money.available)) : formatCurrency(finance.balances.available)}</b></p>
            </div>
          </Panel>
        </div>
      </div>

      {/* recent reviews */}
      <Panel title="Recent reviews" className="border-0" action={<Button asChild variant="ghost" size="sm" className="gap-1 text-xs"><Link href="/provider/p_reviews">All reviews <ArrowRight className="h-3 w-3" /></Link></Button>}>
        {reviewsQ.isLoading ? (
          <div className="grid gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-lg" />
            ))}
          </div>
        ) : reviewsQ.isError ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Could not load recent reviews.{" "}
            <button type="button" className="font-semibold text-primary hover:underline" onClick={() => reviewsQ.refetch()}>
              Try again
            </button>
          </p>
        ) : recentReviews.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <StarIcon className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-semibold text-foreground">No reviews yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Customer reviews from completed orders will appear here.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {recentReviews.map((r) => (
              <div key={r.id} className="rounded-lg bg-muted/35 p-4">
                <div className="flex items-center gap-3">
                  <Avatar className="h-9 w-9">
                    {r.customer.avatarUrl && <AvatarImage src={r.customer.avatarUrl} alt={r.customer.name} />}
                    <AvatarFallback className="bg-muted text-[11px] font-bold text-foreground">{getInitials(r.customer.name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{r.customer.name}</p>
                    <Stars value={r.rating} />
                  </div>
                </div>
                {r.text && <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-muted-foreground">“{r.text}”</p>}
                <p className="mt-2 truncate text-[11px] font-medium text-muted-foreground">
                  {r.service.title} · {formatDate(r.createdAt, { day: "numeric", month: "short" })}
                </p>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}

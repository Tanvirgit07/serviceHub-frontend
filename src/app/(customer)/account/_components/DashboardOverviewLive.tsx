"use client";

import React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { ArrowRight, CalendarClock, CheckCircle2, ChevronRight, Clock, Compass, CreditCard, Heart, Hourglass, LifeBuoy, MapPin, ShoppingBag, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AccountPage, PageHeader } from "@/components/customer/PageHeader";
import { StatCard } from "@/components/customer/StatCard";
import { ServiceCard } from "@/components/customer/ServiceCard";
import { formatCurrency } from "@/data/customerData";
import { useCatalogCards } from "@/features/catalog/hooks";
import { useMyOrders } from "@/features/orders/hooks";
import { STATUS_LABEL, addressLine, isoDay, totalCount } from "@/features/orders/adapter";
import type { ApiOrderStatus } from "@/features/orders/api";
import { OrderPayChip } from "./live/PaymentBits";
import { ErrorBox, LiveStatusBadge, Thumb, shortDate } from "./live/OrderBits";

const QUICK = [
  { label: "Explore services", href: "/services", icon: Compass },
  { label: "View orders", href: "/account/my-orders", icon: ShoppingBag },
  { label: "My favorites", href: "/account/favorites", icon: Heart },
  { label: "Contact support", href: "/account/support", icon: LifeBuoy },
];
const BAR: Record<ApiOrderStatus, string> = { PENDING: "bg-amber-500", CONFIRMED: "bg-blue-500", IN_PROGRESS: "bg-indigo-500", COMPLETED: "bg-emerald-500", CANCELLED: "bg-rose-500", NO_SHOW: "bg-zinc-500" };

export default function DashboardOverviewLive() {
  const { data: session } = useSession();
  const recentQ = useMyOrders({ limit: 4, sort: "newest" });
  const nextQ = useMyOrders({ limit: 1, sort: "scheduled_asc", status: "PENDING,CONFIRMED", from: isoDay(new Date()) });
  const recoQ = useCatalogCards({ sort: "popular", limit: 3 });

  const counts = recentQ.data?.meta.counts;
  const recent = recentQ.data?.items ?? [];
  const next = nextQ.data?.items[0];
  const first = (session?.user?.name || "").split(" ")[0] || "there";
  const active = counts ? counts.PENDING + counts.CONFIRMED : 0;
  const total = counts ? Math.max(totalCount(counts), 1) : 1;

  return (
    <AccountPage>
      <div className="rounded-xl bg-slate-900 p-6 text-white sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-[26px]">Welcome back, {first}</h1>
            <p className="mt-1 max-w-md text-sm text-slate-300">
              {counts ? `You have ${active} active booking${active === 1 ? "" : "s"}. ` : ""}Need something fixed or cleaned today?
            </p>
          </div>
          <Button asChild size="lg" className="h-10 rounded-lg bg-white px-5 text-sm font-semibold text-slate-900 shadow-none hover:bg-slate-100">
            <Link href="/services">
              Book a service
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      {recentQ.isError && <ErrorBox message={recentQ.error.message} onRetry={() => recentQ.refetch()} retrying={recentQ.isFetching} />}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
        {recentQ.isLoading ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />) : (
          <>
            <StatCard label="Total orders" value={counts ? totalCount(counts) : 0} hint="All time" icon={ShoppingBag} />
            <StatCard label="Upcoming bookings" value={counts?.CONFIRMED ?? 0} hint="Confirmed" icon={CalendarClock} tone="blue" />
            <StatCard label="Pending requests" value={counts?.PENDING ?? 0} hint="Awaiting provider" icon={Hourglass} tone="amber" />
            <StatCard label="Completed services" value={counts?.COMPLETED ?? 0} hint="Successfully done" icon={CheckCircle2} tone="emerald" />
          </>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-xl border border-border/80 bg-card p-5">
            <h2 className="text-sm font-semibold">Next booking</h2>
            {nextQ.isLoading ? <Skeleton className="mt-4 h-20 rounded-lg" /> : next ? (
              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900">
                  {next.date && <><span className="text-[10px] font-bold tracking-wider opacity-75">{new Date(`${next.date}T00:00:00`).toLocaleDateString("en-US", { month: "short" }).toUpperCase()}</span><span className="text-2xl font-bold leading-none">{Number(next.date.slice(8, 10))}</span></>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{next.service.title}</p><LiveStatusBadge status={next.status} /></div>
                  <p className="mt-1 text-xs text-muted-foreground">with {next.provider.name}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{next.slot}</span>
                    {next.address && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{addressLine(next.address)}</span>}
                  </div>
                </div>
                <Button asChild variant="outline" className="rounded-lg shadow-none"><Link href={`/account/bookings/${next.id}`}>View booking</Link></Button>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No upcoming bookings. <Link href="/services" className="font-semibold text-foreground underline">Find a service</Link></p>
            )}
          </section>

          <section className="rounded-xl border border-border/80 bg-card p-5">
            <div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Recent orders</h2><Link href="/account/my-orders" className="text-xs font-medium text-muted-foreground hover:text-foreground">View all →</Link></div>
            {recentQ.isLoading ? <div className="mt-3 space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-12 rounded-lg" />)}</div> : (
              <ul className="mt-3 divide-y divide-border/60">
                {recent.map((o) => (
                  <li key={o.id}>
                    <Link href={`/account/my-orders/${o.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-muted/40">
                      <Thumb src={o.service.image} size={44} />
                      <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{o.service.title}</p><p className="text-[11px] text-muted-foreground">{o.number} · {shortDate(o.date)}</p></div>
                      <div className="hidden text-right sm:block"><p className="text-sm font-semibold">{formatCurrency(o.total)}</p></div>
                      <LiveStatusBadge status={o.status} /><OrderPayChip order={o} />
                    </Link>
                  </li>
                ))}
                {!recent.length && <li className="py-6 text-center text-sm text-muted-foreground">No orders yet.</li>}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-xl border border-border/80 bg-card p-5">
            <h2 className="text-sm font-semibold">Orders by status</h2>
            <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-muted">
              {counts && (Object.keys(BAR) as ApiOrderStatus[]).map((k) => counts[k] > 0 && <div key={k} className={BAR[k]} style={{ width: `${(counts[k] / total) * 100}%` }} />)}
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-2 text-xs">
              {(Object.keys(BAR) as ApiOrderStatus[]).map((k) => (
                <li key={k} className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${BAR[k]}`} /><span className="text-muted-foreground">{STATUS_LABEL[k]}</span><span className="ml-auto font-semibold">{counts?.[k] ?? 0}</span></li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-border/80 bg-card p-5">
            <h2 className="text-sm font-semibold">Account shortcuts</h2>
            <ul className="mt-3 divide-y divide-border/60 text-xs">
              {[
                { label: "Saved addresses", href: "/account/addresses", icon: MapPin },
                { label: "Payments & receipts", href: "/account/payments", icon: CreditCard },
                { label: "My reviews", href: "/account/reviews", icon: Star },
              ].map(({ label, href, icon: Icon }) => (
                <li key={href}>
                  <Link href={href} className="-mx-2 flex items-center gap-2.5 rounded-lg px-2 py-2.5 font-medium text-foreground transition-colors hover:bg-muted/50">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                    <span className="flex-1">{label}</span>
                    <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-border/80 bg-muted/35 p-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-background text-foreground">
                <LifeBuoy className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-semibold">Need help with an order?</h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Have a question about a booking, refund, or provider? Our support team is ready to help.
            </p>
            <div className="mt-4 flex gap-2">
              <Button asChild size="sm" variant="outline" className="h-8 flex-1 rounded-lg bg-background text-xs font-semibold">
                <Link href="/account/support">Contact support</Link>
              </Button>
              <Button asChild size="sm" variant="ghost" className="h-8 rounded-lg text-xs font-semibold">
                <Link href="/faq">FAQs</Link>
              </Button>
            </div>
          </section>
        </div>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold">Quick actions</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {QUICK.map(({ label, href, icon: Icon }) => (
            <Link key={href} href={href} className="group flex items-center gap-3 rounded-xl border border-border/80 bg-card p-4 transition-colors hover:border-slate-400 dark:hover:border-slate-600">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-foreground transition-colors group-hover:bg-slate-900 group-hover:text-white dark:group-hover:bg-slate-100 dark:group-hover:text-slate-900"><Icon className="h-4 w-4" /></div>
              <span className="text-sm font-medium">{label}</span>
            </Link>
          ))}
        </div>
      </section>

      {(recoQ.data?.length ?? 0) > 0 && (
        <section>
          <PageHeader className="mb-4 sm:items-center" title="Recommended for you" description="Popular services on ServiceHub" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{recoQ.data!.map((s) => <ServiceCard key={s.id} service={s} />)}</div>
        </section>
      )}
    </AccountPage>
  );
}

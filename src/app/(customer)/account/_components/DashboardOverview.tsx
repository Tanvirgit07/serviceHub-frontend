"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Bell, CalendarClock, CheckCircle2, Clock, Compass, Heart, LifeBuoy, ShoppingBag, Sparkles, Hourglass, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { StatCard } from "@/components/customer/StatCard";
import { ServiceCard } from "@/components/customer/ServiceCard";
import { OrderStatusBadge } from "@/components/customer/StatusBadge";
import { getStoredOrders, type OrderItem } from "@/data/ordersData";
import { getStoredServices, type Service } from "@/data/servicesData";
import { CURRENT_CUSTOMER, INITIAL_NOTIFICATIONS, formatCurrency, formatDate } from "@/data/customerData";
import { byScheduleAsc, isActiveOrder, monthDay } from "./orderHelpers";

const QUICK = [
  { label: "Explore services", href: "/services", icon: Compass },
  { label: "View orders", href: "/account/my-orders", icon: ShoppingBag },
  { label: "My favorites", href: "/account/favorites", icon: Heart },
  { label: "Contact support", href: "/account/support", icon: LifeBuoy },
];

const BAR = { PENDING: "bg-amber-500", CONFIRMED: "bg-blue-500", COMPLETED: "bg-emerald-500", CANCELLED: "bg-rose-500" } as const;

export default function DashboardOverview() {
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  useEffect(() => { setOrders(getStoredOrders()); setServices(getStoredServices()); }, []);

  const active = useMemo(() => orders.filter(isActiveOrder).sort(byScheduleAsc), [orders]);
  const next = active[0];
  const count = (s: OrderItem["status"]) => orders.filter((o) => o.status === s).length;
  const recent = [...orders].sort((a, b) => b.bookingDate.localeCompare(a.bookingDate)).slice(0, 4);
  const recommended = services.filter((s) => !orders.some((o) => o.serviceId === s.id)).slice(0, 3);
  const first = CURRENT_CUSTOMER.name.split(" ")[0];

  return (
    <DashboardPage>
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-800 to-red-900 p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-red-500/25 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold backdrop-blur"><Sparkles className="h-3 w-3 text-emerald-300" />Member since {formatDate(CURRENT_CUSTOMER.memberSince, { month: "short", year: "numeric" })}</span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Welcome back, {first} 👋</h1>
            <p className="mt-1.5 max-w-md text-sm text-white/70">You have {active.length} active booking{active.length === 1 ? "" : "s"}. Need something fixed or cleaned today?</p>
          </div>
          <Button asChild size="lg" className="bg-white text-zinc-900 hover:bg-white/90"><Link href="/services">Book a service<ArrowRight className="ml-1" /></Link></Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
        <StatCard label="Total orders" value={orders.length} hint="All time" icon={ShoppingBag} />
        <StatCard label="Upcoming bookings" value={count("CONFIRMED")} hint="Confirmed" icon={CalendarClock} tone="blue" />
        <StatCard label="Pending requests" value={count("PENDING")} hint="Awaiting provider" icon={Hourglass} tone="amber" />
        <StatCard label="Completed services" value={count("COMPLETED")} hint="Successfully done" icon={CheckCircle2} tone="emerald" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="text-sm font-semibold">Next booking</h2>
            {next ? (
              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                  <span className="text-[11px] font-bold tracking-wider opacity-70">{monthDay(next.scheduledDate).month}</span>
                  <span className="text-3xl font-bold leading-none">{monthDay(next.scheduledDate).day}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{next.serviceTitle}</p><OrderStatusBadge status={next.status} /></div>
                  <p className="mt-1 text-xs text-muted-foreground">with {next.provider.name}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{next.scheduledTimeSlot}</span>
                    <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{next.customer.address}</span>
                  </div>
                </div>
                <Button asChild variant="outline"><Link href={`/account/bookings/${next.id}`}>View booking</Link></Button>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No upcoming bookings. <Link href="/services" className="font-semibold text-foreground underline">Find a service</Link></p>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Recent orders</h2><Link href="/account/my-orders" className="text-xs font-medium text-muted-foreground hover:text-foreground">View all →</Link></div>
            <ul className="mt-3 divide-y divide-border/60">
              {recent.map((o) => (
                <li key={o.id}>
                  <Link href={`/account/my-orders/${o.id}`} className="flex items-center gap-3 py-3 transition-colors hover:bg-muted/40 -mx-2 px-2 rounded-lg">
                    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-muted"><Image src={o.serviceImage} alt="" fill sizes="44px" className="object-cover" /></div>
                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{o.serviceTitle}</p><p className="text-[11px] text-muted-foreground">{o.orderNumber} · {formatDate(o.bookingDate)}</p></div>
                    <div className="hidden text-right sm:block"><p className="text-sm font-semibold">{formatCurrency(o.totalAmount)}</p></div>
                    <OrderStatusBadge status={o.status} />
                  </Link>
                </li>
              ))}
              {!recent.length && <li className="py-6 text-center text-sm text-muted-foreground">No orders yet.</li>}
            </ul>
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h2 className="text-sm font-semibold">Orders by status</h2>
            <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-muted">
              {(Object.keys(BAR) as (keyof typeof BAR)[]).map((k) => count(k) > 0 && <div key={k} className={BAR[k]} style={{ width: `${(count(k) / Math.max(orders.length, 1)) * 100}%` }} />)}
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-2 text-xs">
              {(Object.keys(BAR) as (keyof typeof BAR)[]).map((k) => (
                <li key={k} className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${BAR[k]}`} /><span className="capitalize text-muted-foreground">{k.toLowerCase()}</span><span className="ml-auto font-semibold">{count(k)}</span></li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Notifications</h2><Link href="/account/notifications" className="text-xs font-medium text-muted-foreground hover:text-foreground">All →</Link></div>
            <ul className="mt-3 space-y-1">
              {INITIAL_NOTIFICATIONS.slice(0, 4).map((n) => (
                <li key={n.id}>
                  <Link href={n.href} className="flex gap-3 rounded-lg p-2 -mx-2 transition-colors hover:bg-muted/50">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-muted"><Bell className="h-3.5 w-3.5 text-muted-foreground" /></div>
                    <div className="min-w-0"><p className="flex items-center gap-1.5 text-xs font-semibold">{n.title}{!n.read && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />}</p><p className="line-clamp-1 text-[11px] text-muted-foreground">{n.body}</p></div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold">Quick actions</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {QUICK.map(({ label, href, icon: Icon }) => (
            <Link key={href} href={href} className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground"><Icon className="h-5 w-5" /></div>
              <span className="text-sm font-medium">{label}</span>
            </Link>
          ))}
        </div>
      </section>

      {recommended.length > 0 && (
        <section>
          <PageHeader className="mb-4 sm:items-center" title="Recommended for you" description="Popular services you haven't tried yet" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{recommended.map((s) => <ServiceCard key={s.id} service={s} />)}</div>
        </section>
      )}
    </DashboardPage>
  );
}

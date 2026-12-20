"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  SearchX,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/customer/EmptyState";
import RichText from "@/components/shared/RichText";
import { NotFoundError } from "@/features/public-provider/api";
import { usePublicProvider } from "@/features/public-provider/hooks";
import { formatCurrency, getInitials } from "@/data/customerData";
import { isOptimizable } from "@/lib/image";
import PublicReviews from "@/components/customer/PublicReviews";
import { USE_BACKEND_REVIEWS } from "@/lib/flags";
import { cn } from "@/lib/utils";

const DAYS = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const to12h = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${(h! % 12) || 12}:${String(m).padStart(2, "0")} ${h! >= 12 ? "PM" : "AM"}`;
};

/** Public business page backed by the real API — verified businesses only (NEXT_PUBLIC_USE_BACKEND_BUSINESS=true). */
export default function ProviderProfileLive({ providerId }: { providerId: string }) {
  const q = usePublicProvider(providerId);

  if (q.isLoading) {
    return (
      <div className="min-h-screen bg-muted/20 pb-16">
        <div className="h-44 sm:h-56 w-full animate-pulse bg-muted" />
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="-mt-12 rounded-xl border border-border bg-card p-6 space-y-4">
            <div className="flex flex-wrap items-end gap-4">
              <div className="h-20 w-20 animate-pulse rounded-xl bg-muted ring-4 ring-card" />
              <div className="flex-1 space-y-2">
                <div className="h-6 w-56 animate-pulse rounded bg-muted" />
                <div className="h-4 w-72 animate-pulse rounded bg-muted/60" />
              </div>
              <div className="h-10 w-32 animate-pulse rounded-lg bg-muted" />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-14 animate-pulse rounded-lg bg-muted/50" />
              ))}
            </div>
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
            <div className="space-y-6">
              <div className="h-36 animate-pulse rounded-xl border border-border bg-card p-6" />
              <div className="grid gap-4 sm:grid-cols-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-64 animate-pulse rounded-xl border border-border bg-card" />
                ))}
              </div>
            </div>
            <div className="h-72 animate-pulse rounded-xl border border-border bg-card" />
          </div>
        </div>
      </div>
    );
  }
  if (q.error instanceof NotFoundError) {
    return (
      <div className="container mx-auto px-4 py-16">
        <EmptyState
          icon={SearchX}
          title="Provider not found"
          description="This business does not exist or has not been verified yet."
        />
        <div className="mt-6 flex justify-center">
          <Button asChild variant="outline" className="rounded-xl">
            <Link href="/services">Browse services</Link>
          </Button>
        </div>
      </div>
    );
  }
  if (q.isError || !q.data) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="font-semibold">We could not load this provider</p>
        <p className="mt-1 text-sm text-muted-foreground">Please check your connection and try again.</p>
        <Button variant="outline" className="mt-5 gap-2 rounded-xl" onClick={() => q.refetch()}>
          <RefreshCw className="h-4 w-4" />
          Try again
        </Button>
      </div>
    );
  }

  const p = q.data;
  const location = [p.address, p.city].filter(Boolean).join(", ");
  const since = new Date(p.memberSince).toLocaleDateString("en-US", { month: "short", year: "numeric" });
  const todayName = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const todayHours = p.hours[todayName];

  const stats = [
    p.experienceYears != null && { icon: Clock, label: "Experience", value: `${p.experienceYears} yrs` },
    p.employees != null && { icon: Users, label: "Team size", value: `${p.employees} ${p.employees === 1 ? "member" : "members"}` },
    { icon: Briefcase, label: "Published services", value: String(p.services.length) },
    { icon: CalendarDays, label: "Member since", value: since },
  ].filter(Boolean) as { icon: React.ElementType; label: string; value: string }[];

  return (
    <div className="min-h-screen bg-muted/20 pb-16">
      {/* Cover banner */}
      <div className="relative h-48 w-full overflow-hidden bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 sm:h-64">
        {p.coverUrl && (
          <Image
            src={p.coverUrl}
            alt={`${p.businessName} cover`}
            fill
            priority
            unoptimized={!isOptimizable(p.coverUrl)}
            sizes="100vw"
            className="object-cover object-center"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Profile Header Card — circular avatar cleanly overlaps cover edge while text stays inside card */}
        <div className="relative z-10 -mt-10 rounded-xl border border-border/80 bg-card p-6 sm:-mt-12 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-6">
              <Avatar className="-mt-16 h-28 w-28 shrink-0 rounded-full border-4 border-card bg-background ring-1 ring-border/60 sm:-mt-20 sm:h-32 sm:w-32">
                {p.logoUrl && (
                  <AvatarImage src={p.logoUrl} alt={p.businessName} className="rounded-full object-cover" />
                )}
                <AvatarFallback className="rounded-full bg-primary/10 text-2xl font-extrabold text-primary">
                  {getInitials(p.businessName)}
                </AvatarFallback>
              </Avatar>

              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                    {p.businessName}
                  </h1>
                  <Badge variant="success" className="gap-1 rounded-full px-2.5 py-0.5 text-xs">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Verified
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                  {p.category && (
                    <Link
                      href={`/categories/${p.category.slug}`}
                      className="font-semibold text-primary hover:underline"
                    >
                      {p.category.name}
                    </Link>
                  )}
                  {p.category && location && <span aria-hidden>·</span>}
                  {location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
                      {location}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right actions & availability */}
            <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold",
                  p.isAcceptingOrders
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                    : "border-border bg-muted text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    p.isAcceptingOrders ? "bg-emerald-500" : "bg-muted-foreground",
                  )}
                />
                {p.isAcceptingOrders ? "Accepting orders" : "Not accepting orders"}
              </span>

              <Button asChild className="h-10 gap-2 rounded-xl px-5 font-semibold shadow-none">
                <Link href={`/account/messages?provider=${p.id}`}>
                  <MessageCircle className="h-4 w-4" />
                  Message
                </Link>
              </Button>
            </div>
          </div>

          {/* Stats row */}
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-border/70 pt-6 sm:grid-cols-4">
            {stats.map((s) => (
              <div
                key={s.label}
                className="flex items-center gap-3 rounded-xl border border-border/60 bg-muted/30 px-4 py-3"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <s.icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-base font-extrabold tracking-tight text-foreground">{s.value}</p>
                  <p className="truncate text-[11px] font-medium text-muted-foreground">{s.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Main 2-column body */}
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="min-w-0 space-y-8">
            {/* About & Service Areas */}
            <section className="rounded-xl border border-border/80 bg-card p-6 sm:p-8">
              <h2 className="text-lg font-extrabold tracking-tight">About {p.businessName}</h2>
              {p.description ? (
                <RichText html={p.description} className="mt-3 leading-relaxed text-muted-foreground" />
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">
                  This business has not added a description yet.
                </p>
              )}

              {p.serviceAreas.length > 0 && (
                <div className="mt-6 border-t border-border/70 pt-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Service Coverage Areas
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {p.serviceAreas.map((a) => (
                      <span
                        key={a}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-muted/40 px-3 py-1 text-xs font-semibold text-foreground"
                      >
                        <MapPin className="h-3 w-3 text-primary" />
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Services */}
            <section id="services" className="scroll-mt-24">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-xl font-extrabold tracking-tight">
                  Services by {p.businessName}
                </h2>
                <span className="text-xs font-semibold text-muted-foreground">
                  {p.services.length} {p.services.length === 1 ? "service" : "services"}
                </span>
              </div>

              {p.services.length === 0 ? (
                <EmptyState
                  icon={Briefcase}
                  title="No services listed yet"
                  description="This provider has not published any services."
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {p.services.map((s) => (
                    <Link
                      key={s.id}
                      href={`/services/${s.id}`}
                      className="group flex flex-col justify-between rounded-xl border border-border/80 bg-card p-5 transition-colors duration-200 hover:border-primary/50"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-bold tracking-tight text-foreground transition-colors group-hover:text-primary">
                          {s.title}
                        </h3>
                        <Badge
                          variant={s.availability ? "success" : "muted"}
                          className="shrink-0 rounded-full text-[11px]"
                        >
                          {s.availability ? "Available" : "Unavailable"}
                        </Badge>
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3.5 text-sm">
                        <span className="font-extrabold tabular-nums text-foreground">
                          From {formatCurrency(s.price)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                          View &amp; book
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {/* Reviews */}
            {USE_BACKEND_REVIEWS && <PublicReviews kind="provider" id={p.id} showService />}
          </div>

          {/* Sticky Sidebar */}
          <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
            {/* Contact & Trust Card */}
            <div className="rounded-xl border border-border/80 bg-card p-6">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                <ShieldCheck className="h-4 w-4" />
                Verified Provider
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Identity and business details have been reviewed by ServiceHub.
                {p.verifiedAt && (
                  <> Verified on {new Date(p.verifiedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}.</>
                )}
              </p>

              <div className="mt-5 space-y-2.5 border-t border-border/70 pt-5">
                {p.phone && (
                  <Button asChild variant="outline" className="h-11 w-full justify-start gap-2.5 rounded-xl font-semibold shadow-none">
                    <a href={`tel:${p.phone.replace(/\s/g, "")}`}>
                      <Phone className="h-4 w-4 text-primary" />
                      {p.phone}
                    </a>
                  </Button>
                )}
                <Button asChild className="h-11 w-full justify-center gap-2 rounded-xl font-semibold shadow-none">
                  <Link href={`/account/messages?provider=${p.id}`}>
                    <MessageCircle className="h-4 w-4" />
                    Chat with {p.businessName}
                  </Link>
                </Button>
              </div>

              {location && (
                <div className="mt-5 flex items-start gap-2.5 border-t border-border/70 pt-4 text-xs text-muted-foreground">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>{location}</span>
                </div>
              )}
            </div>

            {/* Operating Hours Card */}
            <div className="rounded-xl border border-border/80 bg-card p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold tracking-tight">Operating hours</h3>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                    todayHours?.open
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  {todayHours?.open ? "Open today" : "Closed today"}
                </span>
              </div>
              <ul className="mt-4 space-y-2 text-xs">
                {DAYS.map((d) => {
                  const h = p.hours[d];
                  const isToday = d === todayName;
                  return (
                    <li
                      key={d}
                      className={cn(
                        "flex items-center justify-between rounded-lg px-2.5 py-1.5",
                        isToday ? "bg-primary/5 font-semibold text-foreground" : "text-muted-foreground",
                      )}
                    >
                      <span className={isToday ? "text-primary" : ""}>
                        {d} {isToday && "(Today)"}
                      </span>
                      <span className="tabular-nums font-medium text-foreground">
                        {h?.open ? `${to12h(h.from)} – ${to12h(h.to)}` : "Closed"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

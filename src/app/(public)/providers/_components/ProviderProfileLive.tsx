"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { BadgeCheck, Briefcase, CalendarDays, Clock, Loader2, MapPin, MessageCircle, Phone, RefreshCw, SearchX, Users } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/customer/EmptyState";
import RichText from "@/components/shared/RichText";
import { NotFoundError } from "@/features/public-provider/api";
import { usePublicProvider } from "@/features/public-provider/hooks";
import { getInitials } from "@/data/customerData";
import { isOptimizable } from "@/lib/image";
import PublicReviews from "@/components/customer/PublicReviews";
import { USE_BACKEND_REVIEWS } from "@/lib/flags";

const DAYS = ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const to12h = (t: string) => { const [h, m] = t.split(":").map(Number); return `${(h! % 12) || 12}:${String(m).padStart(2, "0")} ${h! >= 12 ? "PM" : "AM"}`; };

/** Public business page backed by the real API — verified businesses only (NEXT_PUBLIC_USE_BACKEND_BUSINESS=true). */
export default function ProviderProfileLive({ providerId }: { providerId: string }) {
  const q = usePublicProvider(providerId);

  if (q.isLoading) return <div className="flex min-h-[50vh] items-center justify-center gap-3 text-muted-foreground"><Loader2 className="h-6 w-6 animate-spin" />Loading provider…</div>;
  if (q.error instanceof NotFoundError) {
    return (
      <div className="container mx-auto px-4 py-16">
        <EmptyState icon={SearchX} title="Provider not found" description="This business does not exist or has not been verified yet." />
        <div className="mt-6 flex justify-center"><Button asChild variant="outline" className="rounded-xl"><Link href="/services">Browse services</Link></Button></div>
      </div>
    );
  }
  if (q.isError || !q.data) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <p className="font-semibold">We could not load this provider</p>
        <p className="mt-1 text-sm text-muted-foreground">Please check your connection and try again.</p>
        <Button variant="outline" className="mt-5 gap-2 rounded-xl" onClick={() => q.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button>
      </div>
    );
  }

  const p = q.data;
  const location = [p.address, p.city].filter(Boolean).join(", ");
  const since = new Date(p.memberSince).toLocaleDateString("en-US", { month: "short", year: "numeric" });
  const stats = [
    p.experienceYears != null && { icon: Clock, label: "Experience", value: `${p.experienceYears} yrs` },
    p.employees != null && { icon: Users, label: "Team size", value: String(p.employees) },
    { icon: Briefcase, label: "Services", value: String(p.services.length) },
    { icon: CalendarDays, label: "Member since", value: since },
  ].filter(Boolean) as { icon: React.ElementType; label: string; value: string }[];

  return (
    <div className="bg-background pb-16">
      <div className="relative h-48 w-full overflow-hidden bg-gradient-to-br from-primary/20 via-primary/10 to-muted sm:h-64">
        {p.coverUrl && <Image src={p.coverUrl} alt="" fill priority unoptimized={!isOptimizable(p.coverUrl)} sizes="100vw" className="object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-black/5" />
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="-mt-14 flex flex-col gap-5 sm:-mt-16 sm:flex-row sm:items-end">
          <Avatar className="h-28 w-28 rounded-2xl border-4 border-background shadow-lg sm:h-32 sm:w-32">
            {p.logoUrl && <AvatarImage src={p.logoUrl} alt={p.businessName} className="object-cover" />}
            <AvatarFallback className="rounded-2xl text-2xl">{getInitials(p.businessName)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 pb-1">
            <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold tracking-tight sm:text-3xl">
              {p.businessName}
              <Badge variant="success" className="gap-1"><BadgeCheck className="h-3.5 w-3.5" />Verified</Badge>
            </h1>
            {p.category && <p className="mt-1 text-sm text-muted-foreground">{p.category.name}</p>}
            {location && <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="h-3.5 w-3.5" />{location}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2 pb-1">
            <Badge variant={p.isAcceptingOrders ? "success" : "muted"}>{p.isAcceptingOrders ? "Accepting orders" : "Not accepting orders right now"}</Badge>
            <Button asChild className="gap-2 rounded-xl"><Link href={`/account/messages?provider=${p.id}`}><MessageCircle className="h-4 w-4" />Message</Link></Button>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
              <s.icon className="h-4 w-4 text-primary" />
              <p className="mt-2 text-xl font-bold">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_320px]">
          <div className="min-w-0 space-y-12">
            <section>
              <h2 className="text-lg font-bold">About</h2>
              {p.description ? <RichText html={p.description} className="mt-3 leading-relaxed text-muted-foreground" /> : <p className="mt-3 text-muted-foreground">This business has not added a description yet.</p>}
              {p.serviceAreas.length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{p.serviceAreas.map((a) => <Badge key={a} variant="muted"><MapPin className="h-3 w-3" />{a}</Badge>)}</div>}
            </section>

            <section id="services" className="scroll-mt-24">
              <h2 className="mb-4 text-lg font-bold">Services by {p.businessName}</h2>
              {p.services.length === 0 ? (
                <EmptyState icon={Briefcase} title="No services listed yet" description="This provider has not published any services." />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {p.services.map((s) => (
                    <Link key={s.id} href={`/services/${s.id}`} className="group rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                      <p className="font-semibold group-hover:text-primary">{s.title}</p>
                      <div className="mt-3 flex items-center justify-between text-sm">
                        <span className="font-bold">From ${s.price.toLocaleString("en-US")}</span>
                        <Badge variant={s.availability ? "success" : "muted"}>{s.availability ? "Available" : "Unavailable"}</Badge>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            {USE_BACKEND_REVIEWS && <PublicReviews kind="provider" id={p.id} showService />}
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <h3 className="text-sm font-bold">Operating hours</h3>
              <ul className="mt-3 space-y-2 text-xs">
                {DAYS.map((d) => { const h = p.hours[d]; return (
                  <li key={d} className="flex justify-between"><span className="text-muted-foreground">{d}</span><span className="font-medium">{h?.open ? `${to12h(h.from)} – ${to12h(h.to)}` : "Closed"}</span></li>
                ); })}
              </ul>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <h3 className="text-sm font-bold">Contact</h3>
              <ul className="mt-3 space-y-2.5 text-xs">
                <li className="flex items-center gap-2.5 text-muted-foreground"><Phone className="h-4 w-4" /><a href={`tel:${p.phone.replace(/\s/g, "")}`} className="hover:text-foreground">{p.phone}</a></li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

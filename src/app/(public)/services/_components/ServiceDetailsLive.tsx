"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import {
  Clock, ShieldCheck, CheckCircle2, XCircle, MapPin, CalendarCheck, MessageCircle, BadgeCheck,
  ChevronRight, Sparkles, RefreshCcw, Lock, Award,
} from "lucide-react";
import RichText from "@/components/shared/RichText";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Stars } from "@/components/customer/Stars";
import { FavoriteButton, ServiceCard } from "@/components/customer/ServiceCard";
import { formatCurrency, getInitials } from "@/data/customerData";
import { useCatalogDetail } from "@/features/catalog/hooks";
import { NotFoundError } from "@/features/catalog/api";
import { isOptimizable } from "@/lib/image";
import PublicReviews from "@/components/customer/PublicReviews";
import { USE_BACKEND_REVIEWS } from "@/lib/flags";

const memberSince = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en", { month: "short", year: "numeric" }); };

function Message({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="container mx-auto flex min-h-[70vh] flex-col items-center justify-center px-4 py-16 text-center">
      <h2 className="text-2xl font-bold">{title}</h2>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">{text}</p>
      <div className="mt-6 flex gap-2">{children}</div>
    </div>
  );
}

export default function ServiceDetailsLive() {
  const serviceId = (useParams()?.serviceId as string) ?? "";
  const q = useCatalogDetail(serviceId);
  const [activeImg, setActiveImg] = useState(0);
  useEffect(() => setActiveImg(0), [serviceId]);

  if (q.isPending) {
    return (
      <div className="container mx-auto px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-4 w-64 animate-pulse rounded bg-muted" />
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-4"><div className="aspect-[16/9] animate-pulse rounded-2xl bg-muted" /><div className="h-8 w-2/3 animate-pulse rounded bg-muted" /><div className="h-24 animate-pulse rounded bg-muted" /></div>
          <div className="hidden h-80 animate-pulse rounded-2xl bg-muted lg:block" />
        </div>
      </div>
    );
  }
  if (q.error instanceof NotFoundError) {
    return <Message title="Service Not Found" text="The service you are looking for does not exist or is no longer available."><Button asChild><Link href="/services">Browse All Services</Link></Button></Message>;
  }
  if (q.isError || !q.data) {
    return (
      <Message title="Couldn't load this service" text={q.error instanceof Error ? q.error.message : "Something went wrong."}>
        <Button onClick={() => q.refetch()} disabled={q.isFetching}>{q.isFetching ? "Retrying..." : "Try again"}</Button>
        <Button asChild variant="outline"><Link href="/services">All services</Link></Button>
      </Message>
    );
  }

  const { service, html, images, included, excluded, features, provider, related } = q.data;
  const isNew = service.reviewsCount === 0;
  const hasDuration = !!service.live?.hasDuration;
  const gallery = images.length ? images : [service.imageUrl];
  const cur = gallery[Math.min(activeImg, gallery.length - 1)];
  const categorySlug = service.category;

  const BookingCard = (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-lg">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Starting at</p>
          <p className="text-3xl font-bold tracking-tight">{formatCurrency(service.price)}</p>
        </div>
        <Badge variant={service.availability ? "success" : "danger"}>{service.availability ? "Available" : "Unavailable"}</Badge>
      </div>
      <ul className="mt-4 space-y-2.5 border-y border-border/60 py-4 text-sm">
        {hasDuration && <li className="flex items-center gap-2.5 text-muted-foreground"><Clock className="h-4 w-4" />Duration: <span className="font-medium text-foreground">{service.duration}</span></li>}
        <li className="flex items-center gap-2.5 text-muted-foreground"><CalendarCheck className="h-4 w-4" />Pick your date & time next</li>
        <li className="flex items-center gap-2.5 text-muted-foreground"><RefreshCcw className="h-4 w-4" />Free cancellation up to 24 hrs</li>
      </ul>
      <Button asChild size="lg" disabled={!service.availability} className="mt-4 w-full gap-2 rounded-xl">
        <Link href={`/book/${service.id}`}><CalendarCheck className="h-4 w-4" />Book now</Link>
      </Button>
      <div className="mt-2.5 grid grid-cols-[1fr_auto] gap-2">
        <Button asChild variant="outline" className="gap-2 rounded-xl">
          <Link href={`/account/messages?provider=${provider.id}`}><MessageCircle className="h-4 w-4" />Message provider</Link>
        </Button>
        <FavoriteButton serviceId={service.id} className="h-9 w-9 border border-border" />
      </div>
      <div className="mt-5 space-y-2 text-xs text-muted-foreground">
        {provider.verified && <p className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-600" />Verified provider</p>}
        <p className="flex items-center gap-2"><Lock className="h-4 w-4 text-emerald-600" />Pay securely after the provider accepts</p>
        <p className="flex items-center gap-2"><Award className="h-4 w-4 text-emerald-600" />30-day service guarantee</p>
      </div>
    </div>
  );

  return (
    <div className="bg-background pb-24 lg:pb-0">
      <div className="container mx-auto px-4 py-6 sm:px-6 lg:px-8">
        <nav className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-foreground">Home</Link><ChevronRight className="h-3 w-3" />
          <Link href="/services" className="hover:text-foreground">Services</Link><ChevronRight className="h-3 w-3" />
          <Link href={`/services?category=${encodeURIComponent(categorySlug)}`} className="hover:text-foreground">{service.category}</Link><ChevronRight className="h-3 w-3" />
          <span className="truncate font-medium text-foreground">{service.title}</span>
        </nav>

        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="min-w-0 space-y-10">
            <div className="space-y-3">
              <div className="relative aspect-[16/9] overflow-hidden rounded-2xl border border-border bg-muted">
                <Image src={cur} alt={service.title} fill priority unoptimized={!isOptimizable(cur)} sizes="(max-width:1024px) 100vw, 60vw" className="object-cover" />
                <Badge variant="secondary" className="absolute left-4 top-4 bg-background/90 backdrop-blur">{service.category}</Badge>
              </div>
              {gallery.length > 1 && (
                <div className="grid grid-cols-4 gap-3">
                  {gallery.slice(0, 8).map((g, i) => (
                    <button key={g + i} type="button" onClick={() => setActiveImg(i)} aria-label={`Show image ${i + 1}`} className={`relative aspect-[16/10] overflow-hidden rounded-xl border-2 transition ${i === activeImg ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"}`}>
                      <Image src={g} alt="" fill unoptimized={!isOptimizable(g)} sizes="20vw" className="object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{service.title}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                {isNew ? (
                  <Badge variant="success">New</Badge>
                ) : (
                  <span className="inline-flex items-center gap-1.5"><Stars value={service.rating} /><b>{service.rating.toFixed(1)}</b><span className="text-muted-foreground">({service.reviewsCount} reviews)</span></span>
                )}
                {hasDuration && <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Clock className="h-4 w-4" />{service.duration}</span>}
                {provider.city && <span className="inline-flex items-center gap-1.5 text-muted-foreground"><MapPin className="h-4 w-4" />{provider.city}</span>}
              </div>
              <RichText html={html} className="mt-4 leading-relaxed text-muted-foreground" />
            </div>

            <Link href={`/providers/${provider.id}`} className="group flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm transition hover:shadow-md">
              <Avatar className="h-14 w-14 border border-border">
                <AvatarImage src={provider.logoUrl ?? undefined} alt={provider.name} />
                <AvatarFallback>{getInitials(provider.name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate font-semibold">{provider.name}{provider.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-500" />}</p>
                <p className="text-xs text-muted-foreground">
                  {[`${provider.servicesCount} service${provider.servicesCount === 1 ? "" : "s"}`, provider.experienceYears ? `${provider.experienceYears} yrs experience` : null, provider.memberSince ? `Member since ${memberSince(provider.memberSince)}` : null].filter(Boolean).join(" · ")}
                </p>
              </div>
              <span className="hidden text-xs font-semibold group-hover:underline sm:inline">View profile →</span>
            </Link>

            {(included.length > 0 || excluded.length > 0) && (
              <section className="grid gap-5 sm:grid-cols-2">
                {included.length > 0 && (
                  <div className="rounded-2xl border border-border bg-card p-5">
                    <h2 className="mb-4 text-sm font-bold">What’s included</h2>
                    <ul className="space-y-2.5">{included.map((i, n) => <li key={n} className="flex gap-2.5 text-sm text-muted-foreground"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />{i}</li>)}</ul>
                  </div>
                )}
                {excluded.length > 0 && (
                  <div className="rounded-2xl border border-border bg-card p-5">
                    <h2 className="mb-4 text-sm font-bold">Not included</h2>
                    <ul className="space-y-2.5">{excluded.map((i, n) => <li key={n} className="flex gap-2.5 text-sm text-muted-foreground"><XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />{i}</li>)}</ul>
                  </div>
                )}
              </section>
            )}

            {features.length > 0 && (
              <section>
                <h2 className="mb-4 text-lg font-bold">Why customers choose this</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  {features.map((f, n) => <div key={n} className="flex items-start gap-3 rounded-2xl bg-emerald-500/5 p-4 text-sm ring-1 ring-emerald-500/15"><Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{f}</div>)}
                </div>
              </section>
            )}

            <section className="grid gap-5 sm:grid-cols-2">
              <div className="rounded-2xl border border-border bg-card p-5">
                <h2 className="text-sm font-bold">Service area</h2>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {[...(provider.city ? [provider.city] : []), ...provider.serviceAreas].filter((a, i, arr) => arr.indexOf(a) === i).map((a) => <Badge key={a} variant="muted">{a}</Badge>)}
                </div>
                {!provider.isAcceptingOrders && <p className="mt-3 text-xs text-amber-600">This provider is not accepting new orders right now.</p>}
              </div>
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5">
                <h2 className="flex items-center gap-2 text-sm font-bold"><RefreshCcw className="h-4 w-4 text-amber-600" />Cancellation policy</h2>
                <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-muted-foreground">
                  <li>• Free cancellation up to 24 hours before the scheduled time.</li>
                  <li>• Within 24 hours: a small fee may apply per provider policy.</li>
                  <li>• Refunds return to the original payment method in 3–5 days.</li>
                </ul>
              </div>
            </section>

            {USE_BACKEND_REVIEWS && <PublicReviews kind="service" id={service.id} />}

            {related.length > 0 && (
              <section>
                <h2 className="mb-5 text-lg font-bold">Related services</h2>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{related.slice(0, 3).map((s) => <ServiceCard key={s.id} service={s} />)}</div>
              </section>
            )}
          </div>

          <aside className="hidden lg:block"><div className="sticky top-24">{BookingCard}</div></aside>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 border-t border-border bg-background/95 px-4 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur lg:hidden">
        <div><p className="text-[10px] uppercase text-muted-foreground">Starting at</p><p className="text-xl font-bold">{formatCurrency(service.price)}</p></div>
        <Button asChild size="lg" className="flex-1 rounded-xl sm:flex-none"><Link href={`/book/${service.id}`}>Book now</Link></Button>
      </div>
    </div>
  );
}

"use client";

import RichText from "@/components/shared/RichText";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import {
  Clock, ShieldCheck, CheckCircle2, XCircle, MapPin, CalendarCheck, MessageCircle, BadgeCheck,
  ChevronRight, Sparkles, RefreshCcw, Lock, Award,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Stars } from "@/components/customer/Stars";
import { FavoriteButton, ServiceCard } from "@/components/customer/ServiceCard";
import {
  Service, getStoredServiceById, getStoredServices, INITIAL_SERVICES,
} from "@/data/servicesData";
import { formatCurrency, formatDate, getInitials, getProviderById, getReviewsForService } from "@/data/customerData";

export default function ServiceDetails() {
  const params = useParams();
  const serviceId = params?.serviceId as string;
  const [loading, setLoading] = useState(true);
  const [service, setService] = useState<Service | null>(null);
  const [related, setRelated] = useState<Service[]>([]);
  const [activeImg, setActiveImg] = useState(0);

  useEffect(() => {
    if (serviceId) {
      const found = getStoredServiceById(serviceId) || INITIAL_SERVICES.find((s) => s.id === serviceId) || null;
      setService(found);
      setRelated(found ? getStoredServices().filter((s) => s.category === found.category && s.id !== found.id).slice(0, 3) : []);
      setActiveImg(0);
    }
    setLoading(false);
  }, [serviceId]);

  const reviews = useMemo(() => (service ? getReviewsForService(service.id) : []), [service]);
  const breakdown = useMemo(
    () => [5, 4, 3, 2, 1].map((n) => ({ n, c: reviews.filter((r) => r.rating === n).length })),
    [reviews]
  );

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-8 space-y-6">
        <div className="h-4 w-56 animate-pulse rounded bg-muted" />
        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            <div className="aspect-[16/10] w-full animate-pulse rounded-xl bg-muted" />
            <div className="space-y-3">
              <div className="h-7 w-3/4 animate-pulse rounded bg-muted" />
              <div className="h-4 w-1/2 animate-pulse rounded bg-muted/60" />
            </div>
            <div className="h-44 w-full animate-pulse rounded-xl border border-border bg-card" />
          </div>
          <div className="h-80 animate-pulse rounded-xl border border-border bg-card p-6 space-y-4">
            <div className="h-7 w-28 animate-pulse rounded bg-muted" />
            <div className="h-11 w-full animate-pulse rounded-lg bg-muted/60" />
            <div className="h-11 w-full animate-pulse rounded-lg bg-muted" />
          </div>
        </div>
      </div>
    );
  }

  if (!service) {
    return (
      <div className="container mx-auto flex min-h-[70vh] flex-col items-center justify-center px-4 py-16 text-center">
        <h2 className="text-2xl font-bold">Service Not Found</h2>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">The service you are looking for does not exist or has been removed.</p>
        <Button asChild className="mt-6"><Link href="/services">Browse All Services</Link></Button>
      </div>
    );
  }

  const provider = getProviderById(service.provider.id);
  const gallery = [service.imageUrl, ...(provider?.gallery ?? [])].filter((v, i, a) => a.indexOf(v) === i).slice(0, 4);

  const BookingCard = (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Starting at</p>
          <p className="text-3xl font-bold tracking-tight">{formatCurrency(service.price)}</p>
        </div>
        <Badge variant={service.availability ? "success" : "danger"}>{service.availability ? "Available" : "Unavailable"}</Badge>
      </div>
      <ul className="mt-4 space-y-2.5 border-y border-border/60 py-4 text-sm">
        <li className="flex items-center gap-2.5 text-muted-foreground"><Clock className="h-4 w-4" />Duration: <span className="font-medium text-foreground">{service.duration}</span></li>
        <li className="flex items-center gap-2.5 text-muted-foreground"><CalendarCheck className="h-4 w-4" />Pick your date & time next</li>
        <li className="flex items-center gap-2.5 text-muted-foreground"><RefreshCcw className="h-4 w-4" />Free cancellation up to 24 hrs</li>
      </ul>
      <Button asChild size="lg" disabled={!service.availability} className="mt-4 w-full gap-2 rounded-xl">
        <Link href={`/book/${service.id}`}><CalendarCheck className="h-4 w-4" />Book now</Link>
      </Button>
      <div className="mt-2.5 grid grid-cols-[1fr_auto] gap-2">
        <Button asChild variant="outline" className="gap-2 rounded-xl">
          <Link href="/account/messages"><MessageCircle className="h-4 w-4" />Message provider</Link>
        </Button>
        <FavoriteButton serviceId={service.id} className="h-9 w-9 border border-border" />
      </div>
      <div className="mt-5 space-y-2 text-xs text-muted-foreground">
        <p className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-600" />Verified & background-checked pro</p>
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
          <Link href={`/services?category=${service.category}`} className="hover:text-foreground">{service.category}</Link><ChevronRight className="h-3 w-3" />
          <span className="truncate font-medium text-foreground">{service.title}</span>
        </nav>

        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="min-w-0 space-y-10">
            {/* Gallery */}
            <div className="space-y-3">
              <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-border bg-muted">
                <Image src={gallery[activeImg] ?? service.imageUrl} alt={service.title} fill priority sizes="(max-width:1024px) 100vw, 60vw" className="object-cover" />
                <Badge variant="secondary" className="absolute left-4 top-4 bg-background/90 backdrop-blur">{service.category}</Badge>
              </div>
              {gallery.length > 1 && (
                <div className="grid grid-cols-4 gap-3">
                  {gallery.map((g, i) => (
                    <button key={g} onClick={() => setActiveImg(i)} className={`relative aspect-[16/10] overflow-hidden rounded-xl border-2 transition ${i === activeImg ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"}`}>
                      <Image src={g} alt="" fill sizes="20vw" className="object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Title */}
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{service.title}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                <span className="inline-flex items-center gap-1.5"><Stars value={service.rating} /><b>{service.rating.toFixed(1)}</b><span className="text-muted-foreground">({service.reviewsCount} reviews)</span></span>
                <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Clock className="h-4 w-4" />{service.duration}</span>
                <span className="inline-flex items-center gap-1.5 text-muted-foreground"><MapPin className="h-4 w-4" />{provider?.location ?? "Dhaka"}</span>
              </div>
              <RichText html={service.description} className="mt-4 leading-relaxed text-muted-foreground" />
            </div>

            {/* Provider summary */}
            <Link href={`/providers/${service.provider.id}`} className="group flex items-center gap-4 rounded-xl border border-border bg-card p-4 transition">
              <Avatar className="h-14 w-14 border border-border">
                <AvatarImage src={service.provider.avatar} alt={service.provider.name} />
                <AvatarFallback>{getInitials(service.provider.name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate font-semibold">{service.provider.name}{provider?.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-500" />}</p>
                <p className="text-xs text-muted-foreground">★ {service.provider.rating} · {service.provider.jobsCompleted}+ jobs completed{provider ? ` · ${provider.yearsExperience} yrs experience` : ""}</p>
              </div>
              <span className="hidden text-xs font-semibold group-hover:underline sm:inline">View profile →</span>
            </Link>

            {/* Included / excluded */}
            <section className="grid gap-5 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-card p-5">
                <h2 className="mb-4 text-sm font-bold">What’s included</h2>
                <ul className="space-y-2.5">{service.inclusions.map((i) => <li key={i} className="flex gap-2.5 text-sm text-muted-foreground"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />{i}</li>)}</ul>
              </div>
              <div className="rounded-xl border border-border bg-card p-5">
                <h2 className="mb-4 text-sm font-bold">Not included</h2>
                <ul className="space-y-2.5">{service.exclusions.map((i) => <li key={i} className="flex gap-2.5 text-sm text-muted-foreground"><XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />{i}</li>)}</ul>
              </div>
            </section>

            {/* Features */}
            <section>
              <h2 className="mb-4 text-lg font-bold">Why customers choose this</h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {service.features.map((f) => (
                  <div key={f} className="flex items-start gap-3 rounded-xl bg-emerald-500/5 p-4 text-sm ring-1 ring-emerald-500/15"><Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{f}</div>
                ))}
              </div>
            </section>

            {/* Area, availability, cancellation */}
            <section className="grid gap-5 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-card p-5">
                <h2 className="text-sm font-bold">Service area & availability</h2>
                <div className="mt-3 flex flex-wrap gap-1.5">{(provider?.serviceAreas ?? ["Dhaka"]).map((a) => <Badge key={a} variant="muted">{a}</Badge>)}</div>
                <ul className="mt-4 space-y-1.5 text-xs text-muted-foreground">{(provider?.hours ?? []).map((h) => <li key={h.day} className="flex justify-between"><span>{h.day}</span><span className="font-medium text-foreground">{h.time}</span></li>)}</ul>
              </div>
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5">
                <h2 className="flex items-center gap-2 text-sm font-bold"><RefreshCcw className="h-4 w-4 text-amber-600" />Cancellation policy</h2>
                <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-muted-foreground">
                  <li>• Free cancellation up to 24 hours before the scheduled time.</li>
                  <li>• Within 24 hours: a small fee may apply per provider policy.</li>
                  <li>• Refunds return to the original payment method in 3–5 days.</li>
                </ul>
              </div>
            </section>

            {/* Reviews */}
            <section>
              <h2 className="mb-5 text-lg font-bold">Customer reviews</h2>
              <div className="grid gap-6 rounded-xl border border-border bg-card p-5 sm:grid-cols-[200px_1fr]">
                <div className="text-center sm:border-r sm:border-border sm:pr-6">
                  <p className="text-5xl font-bold">{service.rating.toFixed(1)}</p>
                  <Stars value={service.rating} size="md" className="mt-2" />
                  <p className="mt-1 text-xs text-muted-foreground">{service.reviewsCount} reviews</p>
                </div>
                <div className="space-y-2">
                  {breakdown.map((b) => (
                    <div key={b.n} className="flex items-center gap-3 text-xs">
                      <span className="w-6 text-muted-foreground">{b.n}★</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-amber-400" style={{ width: `${(b.c / Math.max(reviews.length, 1)) * 100}%` }} /></div>
                      <span className="w-4 text-right text-muted-foreground">{b.c}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-5 space-y-4">
                {reviews.map((r) => (
                  <article key={r.id} className="rounded-xl border border-border bg-card p-5">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9"><AvatarImage src={r.avatar} alt={r.author} /><AvatarFallback>{getInitials(r.author)}</AvatarFallback></Avatar>
                      <div className="flex-1"><p className="text-sm font-semibold">{r.author}</p><p className="text-[11px] text-muted-foreground">{formatDate(r.date)}</p></div>
                      <Stars value={r.rating} />
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{r.comment}</p>
                  </article>
                ))}
              </div>
            </section>

            {related.length > 0 && (
              <section>
                <h2 className="mb-5 text-lg font-bold">Related services</h2>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{related.map((s) => <ServiceCard key={s.id} service={s} />)}</div>
              </section>
            )}
          </div>

          <aside className="hidden lg:block"><div className="sticky top-24">{BookingCard}</div></aside>
        </div>
      </div>

      {/* Mobile sticky bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 border-t border-border bg-background/95 px-4 py-3 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur lg:hidden">
        <div><p className="text-[10px] uppercase text-muted-foreground">Starting at</p><p className="text-xl font-bold">{formatCurrency(service.price)}</p></div>
        <Button asChild size="lg" className="flex-1 rounded-xl sm:flex-none"><Link href={`/book/${service.id}`}>Book now</Link></Button>
      </div>
    </div>
  );
}

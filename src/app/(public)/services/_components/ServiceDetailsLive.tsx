"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import {
  Clock, ShieldCheck, CheckCircle2, XCircle, MapPin, CalendarCheck, MessageCircle, BadgeCheck,
  ChevronRight, Sparkles, RefreshCcw, Lock, Award, ArrowRight, ShoppingBag, Users, Layers,
} from "lucide-react";
import RichText from "@/components/shared/RichText";
import { stripHtml } from "@/lib/richText";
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
          <div className="space-y-4"><div className="aspect-[16/9] animate-pulse rounded-xl bg-muted" /><div className="h-8 w-2/3 animate-pulse rounded bg-muted" /><div className="h-24 animate-pulse rounded bg-muted" /></div>
          <div className="hidden h-80 animate-pulse rounded-xl bg-muted lg:block" />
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

  const { service, categorySlug, subCategory, html, images, included, excluded, features, provider, related } = q.data;
  const isNew = service.reviewsCount === 0;
  const hasDuration = !!service.live?.hasDuration;
  const ordersCount = service.live?.ordersCount ?? 0;
  const isFeatured = !!service.live?.isFeatured;
  const gallery = images.length ? images : [service.imageUrl];
  const cur = gallery[Math.min(activeImg, gallery.length - 1)];
  const catParam = service.category;
  const providerBio = stripHtml(provider.description);

  const BookingCard = (
    <div className="rounded-xl bg-card p-6 ring-1 ring-border/50">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Starting at</p>
          <p className="mt-0.5 text-3xl font-extrabold tabular-nums tracking-tight text-foreground">
            {formatCurrency(service.price)}
          </p>
        </div>
        <Badge variant={service.availability ? "success" : "danger"} className="rounded-full px-3 py-1 text-xs">
          {service.availability ? "Available" : "Unavailable"}
        </Badge>
      </div>

      <ul className="mt-5 space-y-2.5 border-y border-border/50 py-4 text-sm">
        {hasDuration && (
          <li className="flex items-center gap-2.5 text-muted-foreground">
            <Clock className="h-4 w-4 shrink-0 text-primary" />
            <span>
              Duration: <span className="font-semibold text-foreground">{service.duration}</span>
            </span>
          </li>
        )}
        <li className="flex items-center gap-2.5 text-muted-foreground">
          <CalendarCheck className="h-4 w-4 shrink-0 text-primary" />
          <span>Pick your date &amp; time next</span>
        </li>
        <li className="flex items-center gap-2.5 text-muted-foreground">
          <RefreshCcw className="h-4 w-4 shrink-0 text-primary" />
          <span>Free cancellation up to 24 hrs</span>
        </li>
      </ul>

      <Button asChild size="lg" disabled={!service.availability} className="mt-5 h-11 w-full gap-2 rounded-xl font-semibold shadow-none">
        <Link href={`/book/${service.id}`}>
          <CalendarCheck className="h-4 w-4" />
          Book now
        </Link>
      </Button>

      <div className="mt-2.5 grid grid-cols-[1fr_auto] gap-2">
        <Button asChild variant="outline" className="h-11 gap-2 rounded-xl font-semibold shadow-none">
          <Link href={`/account/messages?provider=${provider.id}`}>
            <MessageCircle className="h-4 w-4" />
            Message provider
          </Link>
        </Button>
        <FavoriteButton serviceId={service.id} className="h-11 w-11 rounded-xl border border-border/70" />
      </div>

      <div className="mt-5 space-y-2.5 rounded-xl bg-muted/40 p-4 text-xs text-muted-foreground">
        {provider.verified && (
          <p className="flex items-center gap-2 font-medium text-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            Verified provider
          </p>
        )}
        <p className="flex items-center gap-2">
          <Lock className="h-4 w-4 shrink-0 text-emerald-600" />
          Pay securely after the provider accepts
        </p>
        <p className="flex items-center gap-2">
          <Award className="h-4 w-4 shrink-0 text-emerald-600" />
          30-day service guarantee
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background pb-24 lg:pb-12">
      <div className="container mx-auto px-4 py-6 sm:px-6 lg:px-8">
        <nav className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-foreground">Home</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href="/services" className="hover:text-foreground">Services</Link>
          <ChevronRight className="h-3 w-3" />
          <Link
            href={categorySlug ? `/categories/${categorySlug}` : `/services?category=${encodeURIComponent(catParam)}`}
            className="hover:text-foreground"
          >
            {service.category}
          </Link>
          {subCategory && (
            <>
              <ChevronRight className="h-3 w-3" />
              <Link
                href={`/services?category=${encodeURIComponent(catParam)}&search=${encodeURIComponent(subCategory)}`}
                className="hover:text-foreground"
              >
                {subCategory}
              </Link>
            </>
          )}
          <ChevronRight className="h-3 w-3" />
          <span className="truncate font-medium text-foreground">{service.title}</span>
        </nav>

        <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_360px]">
          <div className="min-w-0 space-y-9">
            {/* Gallery — clean, no outer box border */}
            <div className="space-y-3">
              <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-muted">
                <Image
                  src={cur}
                  alt={service.title}
                  fill
                  priority
                  unoptimized={!isOptimizable(cur)}
                  sizes="(max-width:1024px) 100vw, 60vw"
                  className="object-cover"
                />
                <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
                  <Badge variant="secondary" className="rounded-full bg-background/95 px-3 py-1 text-xs font-semibold backdrop-blur">
                    {service.category}
                  </Badge>
                  {isFeatured && (
                    <Badge className="rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-amber-950 hover:bg-amber-400">
                      Featured
                    </Badge>
                  )}
                </div>
              </div>
              {gallery.length > 1 && (
                <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6">
                  {gallery.slice(0, 6).map((g, i) => (
                    <button
                      key={g + i}
                      type="button"
                      onClick={() => setActiveImg(i)}
                      aria-label={`Show image ${i + 1}`}
                      className={`relative aspect-[16/10] overflow-hidden rounded-xl border-2 transition ${
                        i === activeImg ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                    >
                      <Image src={g} alt="" fill unoptimized={!isOptimizable(g)} sizes="15vw" className="object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Title, Key Metrics & Description — open on canvas */}
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                  {service.title}
                </h1>
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                  {isNew ? (
                    <Badge variant="success" className="rounded-full px-3 py-0.5 text-xs">New service</Badge>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Stars value={service.rating} />
                      <span>{service.rating.toFixed(1)}</span>
                      <span className="font-normal text-muted-foreground">({service.reviewsCount} reviews)</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <ShoppingBag className="h-4 w-4 text-primary" />
                    {ordersCount} {ordersCount === 1 ? "booking" : "bookings"} completed
                  </span>
                  {hasDuration && (
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <Clock className="h-4 w-4 text-primary" />
                      {service.duration}
                    </span>
                  )}
                  {provider.city && (
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                      <MapPin className="h-4 w-4 text-primary" />
                      {provider.city}
                    </span>
                  )}
                </div>
              </div>

              {/* Quick Specs Strip */}
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted/35 p-4 sm:grid-cols-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Category</p>
                  <p className="mt-0.5 truncate text-sm font-bold text-foreground">{service.category}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Service Type</p>
                  <p className="mt-0.5 truncate text-sm font-bold text-foreground">{subCategory ?? "Standard"}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Est. Duration</p>
                  <p className="mt-0.5 truncate text-sm font-bold text-foreground">{service.duration}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Status</p>
                  <p className={`mt-0.5 truncate text-sm font-bold ${service.availability ? "text-emerald-600" : "text-rose-600"}`}>
                    {service.availability ? "Available now" : "Unavailable"}
                  </p>
                </div>
              </div>

              <div>
                <h2 className="text-base font-extrabold tracking-tight text-foreground">About this service</h2>
                <RichText html={html} className="mt-2.5 leading-relaxed text-muted-foreground" />
              </div>
            </div>

            {/* Provider Card */}
            <Link
              href={`/providers/${provider.id}`}
              className="group block rounded-xl bg-muted/40 p-5 transition-colors hover:bg-muted/70"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-4">
                  <Avatar className="h-14 w-14 shrink-0 rounded-full">
                    <AvatarImage src={provider.logoUrl ?? undefined} alt={provider.name} className="rounded-full object-cover" />
                    <AvatarFallback className="rounded-full bg-primary/10 font-bold text-primary">
                      {getInitials(provider.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="flex items-center gap-1.5 truncate text-base font-bold text-foreground transition-colors group-hover:text-primary">
                        {provider.name}
                        {provider.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-500" />}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          provider.isAcceptingOrders
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {provider.isAcceptingOrders ? "Accepting orders" : "Paused"}
                      </span>
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Layers className="h-3.5 w-3.5 text-primary" />
                        {provider.servicesCount} service{provider.servicesCount === 1 ? "" : "s"}
                      </span>
                      {provider.experienceYears != null && (
                        <span>{provider.experienceYears} yrs experience</span>
                      )}
                      {provider.employees != null && (
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-primary" />
                          {provider.employees} team
                        </span>
                      )}
                      {provider.memberSince && (
                        <span>Member since {memberSince(provider.memberSince)}</span>
                      )}
                    </p>
                  </div>
                </div>
                <span className="hidden shrink-0 items-center gap-1 text-xs font-semibold text-primary group-hover:underline sm:inline-flex">
                  View profile
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
              {providerBio && (
                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {providerBio}
                </p>
              )}
            </Link>

            {(included.length > 0 || excluded.length > 0) && (
              <section className="grid gap-5 sm:grid-cols-2">
                {included.length > 0 && (
                  <div className="rounded-xl bg-muted/35 p-6">
                    <h2 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-foreground">
                      What’s included
                    </h2>
                    <ul className="space-y-2.5">
                      {included.map((i, n) => (
                        <li key={n} className="flex gap-2.5 text-sm text-muted-foreground">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                          <span>{i}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {excluded.length > 0 && (
                  <div className="rounded-xl bg-muted/35 p-6">
                    <h2 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-foreground">
                      Not included
                    </h2>
                    <ul className="space-y-2.5">
                      {excluded.map((i, n) => (
                        <li key={n} className="flex gap-2.5 text-sm text-muted-foreground">
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                          <span>{i}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}

            {features.length > 0 && (
              <section>
                <h2 className="mb-4 text-lg font-extrabold tracking-tight">Why customers choose this</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  {features.map((f, n) => (
                    <div
                      key={n}
                      className="flex items-start gap-3 rounded-xl bg-emerald-500/5 p-4 text-sm text-foreground"
                    >
                      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="grid gap-5 sm:grid-cols-2">
              <div className="rounded-xl bg-muted/35 p-6">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-foreground">Service area</h2>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {[...(provider.city ? [provider.city] : []), ...provider.serviceAreas]
                    .filter((a, i, arr) => arr.indexOf(a) === i)
                    .map((a) => (
                      <span
                        key={a}
                        className="inline-flex items-center gap-1 rounded-full bg-background px-3 py-1 text-xs font-medium text-foreground"
                      >
                        <MapPin className="h-3 w-3 text-primary" />
                        {a}
                      </span>
                    ))}
                </div>
                {!provider.isAcceptingOrders && (
                  <p className="mt-3 text-xs font-medium text-amber-600">
                    This provider is not accepting new orders right now.
                  </p>
                )}
              </div>
              <div className="rounded-xl bg-amber-500/5 p-6">
                <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-foreground">
                  <RefreshCcw className="h-4 w-4 text-amber-600" />
                  Cancellation policy
                </h2>
                <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-muted-foreground">
                  <li>• Free cancellation up to 24 hours before the scheduled time.</li>
                  <li>• Within 24 hours: a small fee may apply per provider policy.</li>
                  <li>• Refunds return to the original payment method in 3–5 days.</li>
                </ul>
              </div>
            </section>

            {/* How Booking Works */}
            <section className="rounded-xl bg-muted/35 p-6">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-foreground">How booking works</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {[
                  { step: "1", title: "Choose date & address", desc: "Pick a convenient time slot and enter your location." },
                  { step: "2", title: "Provider confirms", desc: "The verified provider reviews and accepts your request." },
                  { step: "3", title: "Pay & get it done", desc: "Pay securely via card, online gateway, or cash on completion." },
                ].map((item) => (
                  <div key={item.step} className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-extrabold text-primary">
                      {item.step}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-foreground">{item.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {USE_BACKEND_REVIEWS && <PublicReviews kind="service" id={service.id} />}

            {related.length > 0 && (
              <section>
                <h2 className="mb-5 text-xl font-extrabold tracking-tight">Related services</h2>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {related.slice(0, 3).map((s) => (
                    <ServiceCard key={s.id} service={s} />
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-24">{BookingCard}</div>
          </aside>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 border-t border-border/60 bg-background/95 px-4 py-3 backdrop-blur lg:hidden">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Starting at</p>
          <p className="text-xl font-extrabold tabular-nums">{formatCurrency(service.price)}</p>
        </div>
        <Button asChild size="lg" className="h-11 flex-1 rounded-xl font-semibold shadow-none sm:flex-none sm:px-8">
          <Link href={`/book/${service.id}`}>Book now</Link>
        </Button>
      </div>
    </div>
  );
}

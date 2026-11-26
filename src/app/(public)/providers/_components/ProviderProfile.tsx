"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { BadgeCheck, MapPin, Briefcase, Clock, Phone, Mail, MessageCircle, Zap, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Stars } from "@/components/customer/Stars";
import { ServiceCard } from "@/components/customer/ServiceCard";
import { EmptyState } from "@/components/customer/EmptyState";
import { getProviderById, getServicesByProvider, getReviewsForProvider, formatDate, getInitials } from "@/data/customerData";
import type { Service } from "@/data/servicesData";

export default function ProviderProfile({ providerId }: { providerId: string }) {
  const provider = getProviderById(providerId)!;
  const [services, setServices] = useState<Service[]>([]);
  useEffect(() => setServices(getServicesByProvider(providerId)), [providerId]);
  const reviews = getReviewsForProvider(providerId);

  const stats = [
    { icon: Star, label: "Rating", value: provider.rating.toFixed(1) },
    { icon: Briefcase, label: "Jobs done", value: `${provider.jobsCompleted}+` },
    { icon: Clock, label: "Experience", value: `${provider.yearsExperience} yrs` },
    { icon: Zap, label: "Response", value: provider.responseTime.replace("Replies within ", "< ") },
  ];

  return (
    <div className="bg-background pb-16">
      <div className="relative h-48 w-full overflow-hidden bg-muted sm:h-64">
        <Image src={provider.cover} alt="" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-black/10" />
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="-mt-14 flex flex-col gap-5 sm:-mt-16 sm:flex-row sm:items-end">
          <Avatar className="h-28 w-28 rounded-2xl border-4 border-background shadow-lg sm:h-32 sm:w-32">
            <AvatarImage src={provider.avatar} alt={provider.name} className="object-cover" />
            <AvatarFallback className="rounded-2xl text-2xl">{getInitials(provider.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 pb-1">
            <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold tracking-tight sm:text-3xl">
              {provider.name}
              {provider.verified && <Badge variant="success" className="gap-1"><BadgeCheck className="h-3.5 w-3.5" />Verified</Badge>}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{provider.tagline}</p>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="h-3.5 w-3.5" />{provider.location}</p>
          </div>
          <div className="flex gap-2 pb-1">
            <Button asChild className="gap-2 rounded-xl"><Link href="/account/messages"><MessageCircle className="h-4 w-4" />Message</Link></Button>
            <Button asChild variant="outline" className="rounded-xl"><Link href="#services">View services</Link></Button>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
              <s.icon className="h-4 w-4 text-emerald-600" />
              <p className="mt-2 text-xl font-bold">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_320px]">
          <div className="min-w-0 space-y-12">
            <section>
              <h2 className="text-lg font-bold">About</h2>
              <p className="mt-3 leading-relaxed text-muted-foreground">{provider.bio}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">{provider.serviceAreas.map((a) => <Badge key={a} variant="muted"><MapPin className="h-3 w-3" />{a}</Badge>)}</div>
            </section>

            {provider.gallery.length > 0 && (
              <section>
                <h2 className="mb-4 text-lg font-bold">Gallery</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {provider.gallery.map((g, i) => (
                    <div key={g + i} className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-border bg-muted">
                      <Image src={g} alt={`${provider.name} work ${i + 1}`} fill sizes="(max-width:640px) 100vw, 40vw" className="object-cover" />
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section id="services" className="scroll-mt-24">
              <h2 className="mb-4 text-lg font-bold">Services by {provider.name}</h2>
              {services.length === 0 ? (
                <EmptyState icon={Briefcase} title="No services listed yet" description="This provider has not published any services." />
              ) : (
                <div className="grid gap-5 sm:grid-cols-2">{services.map((s) => <ServiceCard key={s.id} service={s} />)}</div>
              )}
            </section>

            <section>
              <h2 className="mb-4 text-lg font-bold">Customer reviews</h2>
              {reviews.length === 0 ? (
                <EmptyState icon={Star} title="No reviews yet" description="Be the first to book and review this provider." />
              ) : (
                <div className="space-y-4">
                  {reviews.map((r) => (
                    <article key={r.id} className="rounded-2xl border border-border bg-card p-5">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9"><AvatarImage src={r.avatar} alt={r.author} /><AvatarFallback>{getInitials(r.author)}</AvatarFallback></Avatar>
                        <div className="flex-1"><p className="text-sm font-semibold">{r.author}</p><p className="text-[11px] text-muted-foreground">{formatDate(r.date)}</p></div>
                        <Stars value={r.rating} />
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{r.comment}</p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <h3 className="text-sm font-bold">Operating hours</h3>
              <ul className="mt-3 space-y-2 text-xs">{provider.hours.map((h) => <li key={h.day} className="flex justify-between"><span className="text-muted-foreground">{h.day}</span><span className="font-medium">{h.time}</span></li>)}</ul>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <h3 className="text-sm font-bold">Contact</h3>
              <ul className="mt-3 space-y-2.5 text-xs">
                <li className="flex items-center gap-2.5 text-muted-foreground"><Phone className="h-4 w-4" />{provider.phone}</li>
                <li className="flex items-center gap-2.5 break-all text-muted-foreground"><Mail className="h-4 w-4 shrink-0" />{provider.email}</li>
              </ul>
              <p className="mt-4 text-[11px] text-emerald-700 dark:text-emerald-400">{provider.responseTime}</p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

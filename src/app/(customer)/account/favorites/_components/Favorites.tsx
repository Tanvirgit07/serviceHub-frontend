"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { BadgeCheck, Heart, MapPin, Star, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { getStoredServices, type Service } from "@/data/servicesData";
import { PROVIDERS, formatCurrency, getFavoriteIds, toggleFavoriteId } from "@/data/customerData";
import { cn } from "@/lib/utils";

export default function Favorites() {
  const [ids, setIds] = useState<string[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [tab, setTab] = useState<"services" | "providers">("services");
  useEffect(() => { setIds(getFavoriteIds()); setServices(getStoredServices()); }, []);

  const saved = services.filter((s) => ids.includes(s.id));
  const providers = PROVIDERS.filter((p) => saved.some((s) => s.provider.id === p.id));
  const remove = (id: string) => setIds(toggleFavoriteId(id));

  return (
    <DashboardPage>
      <PageHeader title="Favorites" description="Services and providers you've saved for later." />
      <div className="flex gap-1 rounded-xl border border-border bg-card p-1 sm:w-fit">
        {([["services", "Services", saved.length, Heart], ["providers", "Providers", providers.length, Users]] as const).map(([k, label, n, Icon]) => (
          <button key={k} onClick={() => setTab(k)} className={cn("flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors", tab === k ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}><Icon className="h-3.5 w-3.5" />{label}<span className={cn("rounded-full px-1.5 text-[10px]", tab === k ? "bg-primary-foreground/20" : "bg-muted")}>{n}</span></button>
        ))}
      </div>

      {tab === "services" ? (
        saved.length === 0 ? (
          <EmptyState icon={Heart} title="No saved services yet" description="Tap the heart on any service to save it here." action={<Button asChild><Link href="/services">Explore services</Link></Button>} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {saved.map((s) => (
              <div key={s.id} className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all hover:shadow-lg">
                <div className="relative aspect-[16/10] bg-muted">
                  <Image src={s.imageUrl} alt={s.title} fill sizes="(max-width:1024px) 50vw, 33vw" className="object-cover" />
                  <Badge variant="secondary" className="absolute left-3 top-3 bg-background/90">{s.category}</Badge>
                  <button onClick={() => remove(s.id)} aria-label="Remove from favorites" className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-background/90 text-rose-500 shadow-sm transition hover:scale-105"><Trash2 className="h-4 w-4" /></button>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="line-clamp-2 text-sm font-semibold">{s.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{s.provider.name}</p>
                  <div className="mt-2 flex items-center gap-1 text-xs"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /><b>{s.rating.toFixed(1)}</b><span className="text-muted-foreground">({s.reviewsCount})</span><span className="ml-auto text-base font-bold">{formatCurrency(s.price)}</span></div>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <Button asChild variant="outline" size="sm"><Link href={`/services/${s.id}`}>View details</Link></Button>
                    <Button asChild size="sm"><Link href={`/book/${s.id}`}>Book now</Link></Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : providers.length === 0 ? (
        <EmptyState icon={Users} title="No saved providers" description="Providers of your favorite services will show up here." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {providers.map((p) => (
            <Link key={p.id} href={`/providers/${p.id}`} className="rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex items-center gap-3">
                <div className="relative h-14 w-14 overflow-hidden rounded-full bg-muted"><Image src={p.avatar} alt="" fill sizes="56px" className="object-cover" /></div>
                <div className="min-w-0"><p className="flex items-center gap-1 truncate text-sm font-semibold">{p.name}{p.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-500" />}</p><p className="truncate text-xs text-muted-foreground">{p.tagline}</p></div>
              </div>
              <div className="mt-4 flex items-center gap-3 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /><b className="text-foreground">{p.rating}</b></span><span>{p.jobsCompleted} jobs</span><span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{p.location}</span></div>
            </Link>
          ))}
        </div>
      )}
    </DashboardPage>
  );
}

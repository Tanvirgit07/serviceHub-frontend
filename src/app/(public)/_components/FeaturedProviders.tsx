import React from "react";
import Link from "next/link";
import Image from "next/image";
import { BadgeCheck, MapPin, Star } from "lucide-react";
import { SectionHeading } from "@/components/customer/PageHeader";
import { PROVIDERS } from "@/data/customerData";

export default function FeaturedProviders() {
  const top = PROVIDERS.filter((p) => p.verified).slice(0, 4);
  return (
    <section className="border-b border-border/40 bg-background py-16 sm:py-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading eyebrow="Providers" title="Meet our top professionals" description="Verified businesses with outstanding customer ratings." />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {top.map((p) => (
            <Link key={p.id} href={`/providers/${p.id}`} className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg">
              <div className="relative h-24 bg-muted">
                <Image src={p.cover} alt="" fill sizes="25vw" className="object-cover" />
                <div className="absolute inset-0 bg-black/20" />
              </div>
              <div className="px-5 pb-5">
                <div className="-mt-8 relative h-16 w-16 overflow-hidden rounded-2xl border-4 border-card bg-muted shadow">
                  <Image src={p.avatar} alt={p.name} fill sizes="64px" className="object-cover" />
                </div>
                <p className="mt-3 flex items-center gap-1.5 text-sm font-bold">{p.name}<BadgeCheck className="h-4 w-4 shrink-0 text-emerald-500" /></p>
                <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{p.tagline}</p>
                <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1 font-semibold text-foreground"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{p.rating}</span>
                  <span>{p.jobsCompleted}+ jobs</span>
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{p.location.split(",")[0]}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

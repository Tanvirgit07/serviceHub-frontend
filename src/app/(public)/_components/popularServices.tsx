"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/customer/PageHeader";
import { ServiceCard } from "@/components/customer/ServiceCard";
import { USE_BACKEND_CATALOG } from "@/lib/flags";
import { useCatalogCards } from "@/features/catalog/hooks";
import { getStoredServices, INITIAL_SERVICES, Service } from "@/data/servicesData";

export default function PopularServices() {
  const [services, setServices] = useState<Service[]>(INITIAL_SERVICES);
  useEffect(() => { if (!USE_BACKEND_CATALOG) setServices(getStoredServices()); }, []);
  const live = useCatalogCards({ sort: "popular", limit: 6 });
  const top = USE_BACKEND_CATALOG ? live.data ?? [] : [...services].sort((a, b) => b.reviewsCount - a.reviewsCount).slice(0, 6);
  // Live: nothing published yet (or the API is down) → hide the section instead of showing an empty block.
  if (USE_BACKEND_CATALOG && !live.isPending && top.length === 0) return null;

  return (
    <section className="border-b border-border/40 bg-background py-16 sm:py-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Popular"
          title="Most booked services"
          description="Highly rated services trusted by thousands of customers."
          action={<Button asChild variant="outline" className="gap-2 self-start sm:self-auto"><Link href="/services">View all <ArrowRight className="h-4 w-4" /></Link></Button>}
        />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {USE_BACKEND_CATALOG && live.isPending
            ? Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-[420px] animate-pulse rounded-2xl bg-muted" />)
            : top.map((s) => <ServiceCard key={s.id} service={s} />)}
        </div>
      </div>
    </section>
  );
}

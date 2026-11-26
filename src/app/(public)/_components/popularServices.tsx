"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/customer/PageHeader";
import { ServiceCard } from "@/components/customer/ServiceCard";
import { getStoredServices, INITIAL_SERVICES, Service } from "@/data/servicesData";

export default function PopularServices() {
  const [services, setServices] = useState<Service[]>(INITIAL_SERVICES);
  useEffect(() => setServices(getStoredServices()), []);
  const top = [...services].sort((a, b) => b.reviewsCount - a.reviewsCount).slice(0, 6);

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
          {top.map((s) => <ServiceCard key={s.id} service={s} />)}
        </div>
      </div>
    </section>
  );
}

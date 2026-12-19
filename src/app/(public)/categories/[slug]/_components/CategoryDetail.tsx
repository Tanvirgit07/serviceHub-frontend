"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ChevronRight, Layers, Search, Sparkles, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PublicContainer, SectionHeading } from "@/components/customer/PageHeader";
import { ServiceCard } from "@/components/customer/ServiceCard";
import { EmptyState } from "@/components/customer/EmptyState";
import { CATEGORY_INFO } from "@/data/customerData";
import { getStoredServices, type Service } from "@/data/servicesData";
import { toCategoryInfo } from "@/features/categories/adapter";
import { useCatalogCards, useCatalogCategories } from "@/features/catalog/hooks";
import { USE_BACKEND_CATALOG, USE_BACKEND_CATEGORIES } from "@/lib/flags";
import { isOptimizable } from "@/lib/image";
import { stripHtml } from "@/lib/richText";
import { CATEGORY_ICONS } from "../../_components/CategoryIcon";

const enc = encodeURIComponent;

export default function CategoryDetail({ slug }: { slug: string }) {
  const apiCats = useCatalogCategories();
  const [dummyServices, setDummyServices] = useState<Service[]>([]);

  useEffect(() => {
    if (!USE_BACKEND_CATALOG) setDummyServices(getStoredServices());
  }, []);

  const isLoadingCat = USE_BACKEND_CATEGORIES && apiCats.isPending;

  const apiCat = useMemo(
    () => (apiCats.data ?? []).find((c) => c.slug === slug),
    [apiCats.data, slug],
  );

  const info = useMemo(() => {
    if (USE_BACKEND_CATEGORIES) return apiCat ? toCategoryInfo(apiCat) : null;
    return CATEGORY_INFO.find((c) => c.slug === slug) ?? null;
  }, [apiCat, slug]);

  const liveServices = useCatalogCards({
    categoryId: apiCat?.id,
    limit: 6,
  });

  const services = useMemo(() => {
    if (!info) return [];
    if (USE_BACKEND_CATALOG) return apiCat ? (liveServices.data ?? []) : [];
    return dummyServices.filter((s) => s.category === info.name).slice(0, 6);
  }, [info, apiCat, liveServices.data, dummyServices]);

  const servicesCount = USE_BACKEND_CATALOG ? (apiCat?.servicesCount ?? 0) : services.length;

  if (isLoadingCat) {
    return (
      <div className="min-h-screen bg-background py-10">
        <PublicContainer className="space-y-8">
          <div className="h-5 w-48 animate-pulse rounded bg-muted" />
          <div className="h-64 animate-pulse rounded-xl bg-muted" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        </PublicContainer>
      </div>
    );
  }

  if (!info) {
    return (
      <div className="min-h-screen bg-background py-16">
        <PublicContainer>
          <EmptyState
            icon={Layers}
            title="Category not found"
            description="This category may have been removed or is currently unavailable."
            action={
              <Button asChild>
                <Link href="/categories">
                  <ArrowLeft className="h-4 w-4" />
                  Back to categories
                </Link>
              </Button>
            }
          />
        </PublicContainer>
      </div>
    );
  }

  const Icon = CATEGORY_ICONS[info.icon] ?? Sparkles;
  const subCategories = USE_BACKEND_CATEGORIES
    ? (apiCat?.subCategories ?? []).map((s) => ({ id: s.id, name: s.name, description: s.description ?? "", image: s.image ?? null }))
    : info.subcategories.map((name) => ({ id: name, name, description: "", image: null as string | null }));
  const rawDesc = apiCat?.description ? stripHtml(apiCat.description) : info.description;
  const coverImage = apiCat ? apiCat.image : info.image;

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header / Hero */}
      <section className="border-b border-border/60 bg-muted/30 py-8 sm:py-12">
        <PublicContainer>
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Link href="/" className="hover:text-foreground">Home</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href="/categories" className="hover:text-foreground">Categories</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-semibold text-foreground">{info.name}</span>
          </nav>

          <div className="mt-6 grid gap-6 overflow-hidden rounded-xl border border-border bg-card p-5 sm:p-8 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
                <Icon className="h-3.5 w-3.5" />
                Service Category
              </div>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">{info.name}</h1>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {rawDesc || `Explore verified ${info.name.toLowerCase()} professionals and bookable services.`}
              </p>

              <div className="mt-5 flex flex-wrap gap-3 text-xs font-semibold">
                <span className="rounded-xl border border-border bg-muted/50 px-3.5 py-2">
                  {subCategories.length} Service Type{subCategories.length === 1 ? "" : "s"}
                </span>
                <span className="rounded-xl border border-border bg-muted/50 px-3.5 py-2">
                  {servicesCount} Available Service{servicesCount === 1 ? "" : "s"}
                </span>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild size="lg" className="rounded-xl px-6 font-semibold">
                  <Link href={`/services?category=${enc(info.name)}`}>
                    Explore All Services
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="rounded-xl px-5">
                  <Link href="/categories">
                    <ArrowLeft className="h-4 w-4" />
                    All Categories
                  </Link>
                </Button>
              </div>
            </div>

            <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-border/60 bg-muted">
              {coverImage ? (
                <Image
                  src={coverImage}
                  alt={info.name}
                  fill
                  unoptimized={!isOptimizable(coverImage)}
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-primary/10 via-muted to-muted text-muted-foreground">
                  <Icon className="h-10 w-10 text-primary/70" />
                  <span className="text-xs font-medium">No cover image</span>
                </div>
              )}
            </div>
          </div>
        </PublicContainer>
      </section>

      {/* Service Types (Sub-categories) */}
      <PublicContainer className="mt-10 space-y-14">
        <section>
          <SectionHeading
            eyebrow="Service Types"
            title={`What's included in ${info.name}`}
            description="Choose a specific service type to filter matching professionals and packages."
          />
          {subCategories.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center">
              <p className="text-sm text-muted-foreground">No service types listed under this category yet.</p>
              <Button asChild variant="outline" className="mt-4">
                <Link href={`/services?category=${enc(info.name)}`}>Browse all {info.name} services</Link>
              </Button>
            </div>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {subCategories.map((sub, idx) => (
                <Link
                  key={sub.id}
                  href={`/services?category=${enc(info.name)}&search=${enc(sub.name)}`}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-border/80 bg-card p-5 transition-[border-color,box-shadow,background-color] duration-200 hover:border-primary/50 hover:bg-primary/[0.02]"
                >
                  <div className="flex items-start gap-3.5">
                    {sub.image ? (
                      <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-border/70 bg-muted">
                        <Image src={sub.image} alt={sub.name} fill unoptimized={!isOptimizable(sub.image)} sizes="48px" className="object-cover transition-transform duration-300 group-hover:scale-105" />
                      </div>
                    ) : (
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-muted/60 text-xs font-extrabold text-foreground/75 transition-colors group-hover:border-primary/30 group-hover:bg-primary group-hover:text-primary-foreground">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-[15px] font-extrabold tracking-tight text-foreground transition-colors group-hover:text-primary">
                        {sub.name}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs font-medium leading-relaxed text-foreground/75">
                        {sub.description || `Browse verified ${sub.name.toLowerCase()} services and packages.`}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3 text-xs font-bold text-foreground/80 transition-colors group-hover:text-primary">
                    <span>Explore {sub.name}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Popular / Available Services in this category */}
        <section>
          <SectionHeading
            eyebrow="Services"
            title={`${info.name} Services`}
            description="Ready-to-book service packages from verified providers."
            action={
              <Button asChild variant="outline" className="gap-2 self-start sm:self-auto">
                <Link href={`/services?category=${enc(info.name)}`}>
                  View all
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            }
          />

          <div className="mt-8">
            {USE_BACKEND_CATALOG && liveServices.isPending ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-[400px] animate-pulse rounded-xl bg-muted" />
                ))}
              </div>
            ) : services.length === 0 ? (
              <EmptyState
                icon={Search}
                title={`No ${info.name} services published yet`}
                description="Providers haven't published services in this category yet. Check back soon or explore other categories."
                action={
                  <Button asChild variant="outline">
                    <Link href="/services">Explore all services</Link>
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {services.map((s) => (
                  <ServiceCard key={s.id} service={s} />
                ))}
              </div>
            )}
          </div>
        </section>
      </PublicContainer>
    </div>
  );
}

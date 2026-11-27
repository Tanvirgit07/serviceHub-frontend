"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { BadgeCheck, Clock, Flame, Heart, MapPin, Sparkles, Star, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Service } from "@/data/servicesData";
import { getFavoriteIds, toggleFavoriteId, formatCurrency, getProviderById } from "@/data/customerData";
import { coverageOf } from "@/data/locations";
import { USE_BACKEND_CATALOG } from "@/lib/flags";
import { isOptimizable } from "@/lib/image";
import { useFavorites } from "@/features/catalog/hooks";

/** Reusable favourite toggle (persists to localStorage — dummy). */
export function FavoriteButton({ serviceId, className }: { serviceId: string; className?: string }) {
  return USE_BACKEND_CATALOG ? <LiveFavoriteButton serviceId={serviceId} className={className} /> : <DummyFavoriteButton serviceId={serviceId} className={className} />;
}

const heartClass = "flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-neutral-800 shadow-md backdrop-blur transition hover:scale-110 active:scale-95 disabled:opacity-60 disabled:hover:scale-100";

/** Live: optimistic POST/DELETE /me/favorites/:id. Hidden for providers/admins; signed-out users go to sign-in. */
function LiveFavoriteButton({ serviceId, className }: { serviceId: string; className?: string }) {
  const { canFavorite, isFav, toggle, pending } = useFavorites();
  if (!canFavorite) return null;
  const fav = isFav(serviceId);
  return (
    <button
      type="button"
      aria-label={fav ? "Remove from favorites" : "Save to favorites"}
      aria-pressed={fav}
      disabled={pending}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(serviceId); }}
      className={cn(heartClass, className)}
    >
      <Heart className={cn("h-4 w-4 transition-colors", fav ? "fill-primary text-primary" : "")} />
    </button>
  );
}

function DummyFavoriteButton({ serviceId, className }: { serviceId: string; className?: string }) {
  const [fav, setFav] = useState(false);
  useEffect(() => setFav(getFavoriteIds().includes(serviceId)), [serviceId]);

  return (
    <button
      type="button"
      aria-label={fav ? "Remove from favorites" : "Save to favorites"}
      aria-pressed={fav}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setFav(toggleFavoriteId(serviceId).includes(serviceId));
      }}
      className={cn(heartClass, className)}
    >
      <Heart className={cn("h-4 w-4 transition-colors", fav ? "fill-primary text-primary" : "")} />
    </button>
  );
}

/** One short highlight per card, most meaningful first. */
function highlight(s: Service): { label: string; icon: React.ElementType; tone: string } | null {
  if (s.rating >= 4.9 && s.reviewsCount >= 100) return { label: "Top rated", icon: Trophy, tone: "bg-amber-400 text-amber-950" };
  if (s.reviewsCount >= 300) return { label: "Popular", icon: Flame, tone: "bg-primary text-primary-foreground" };
  const ageDays = (Date.now() - new Date(s.createdAt).getTime()) / 86_400_000;
  if (ageDays < 45) return { label: "New", icon: Sparkles, tone: "bg-emerald-500 text-white" };
  return null;
}

export function ServiceCard({
  service,
  className,
  actionLabel = "Book now",
  location,
}: {
  service: Service;
  className?: string;
  actionLabel?: string;
  /** area shown on the card; defaults to the first area the provider covers */
  location?: string;
}) {
  const live = service.live;
  const provider = live ? undefined : getProviderById(service.provider.id);
  const area = live ? live.city : location && location !== "Any area" ? location : coverageOf(service.provider.id)[0] ?? "Dhaka";
  const verified = live ? live.verified : provider?.verified ?? true;
  const tag = highlight(service);
  const TagIcon = tag?.icon;

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl hover:shadow-black/5",
        className
      )}
    >
      {/* image */}
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <Image
          src={service.imageUrl}
          alt={service.title}
          fill
          unoptimized={!isOptimizable(service.imageUrl)}
          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
          className="object-cover transition-transform duration-700 group-hover:scale-110"
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />

        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-neutral-800 shadow-sm backdrop-blur">
          {service.category}
        </span>
        <FavoriteButton serviceId={service.id} className="absolute right-3 top-3 z-10" />

        {tag && TagIcon && (
          <span className={cn("absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-md", tag.tone)}>
            <TagIcon className="h-3 w-3" />
            {tag.label}
          </span>
        )}
        {service.availability && (
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            Available
          </span>
        )}
      </div>

      {/* body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {/* provider */}
        <div className="flex items-center gap-2.5">
          <div className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full border border-border bg-muted">
            {service.provider.avatar && <Image src={service.provider.avatar} alt="" fill unoptimized={!isOptimizable(service.provider.avatar)} sizes="28px" className="object-cover" />}
          </div>
          <p className="flex min-w-0 items-center gap-1 text-xs font-medium text-muted-foreground">
            <span className="truncate">{service.provider.name}</span>
            {verified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-label="Verified provider" />}
          </p>
        </div>

        {/* title — its link stretches over the whole card */}
        <h3 className="mt-3 text-base font-bold leading-snug text-foreground">
          <Link href={`/services/${service.id}`} className="line-clamp-2 outline-none after:absolute after:inset-0 after:z-[1] focus-visible:after:ring-2 focus-visible:after:ring-ring">
            {service.title}
          </Link>
        </h3>

        {/* rating */}
        <div className="mt-2 flex items-center gap-1.5 text-xs">
          {live && live.ratingCount === 0 ? (
            <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-bold text-emerald-700">New</span>
          ) : (
            <>
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span className="font-bold text-foreground">{service.rating.toFixed(1)}</span>
              <span className="text-muted-foreground">({service.reviewsCount.toLocaleString()} reviews)</span>
            </>
          )}
        </div>

        {/* meta */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          {(!live || live.hasDuration) && (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              {service.duration}
            </span>
          )}
          {area && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" />
              {area}
            </span>
          )}
        </div>

        {/* price + action */}
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-dashed border-border pt-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Starting at</p>
            <p className="text-xl font-extrabold tabular-nums tracking-tight text-foreground">{formatCurrency(service.price)}</p>
          </div>
          <Link
            href={`/book/${service.id}`}
            className="relative z-10 inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-bold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 hover:shadow-md active:scale-95"
          >
            {actionLabel}
          </Link>
        </div>
      </div>
    </article>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BadgeCheck, Clock, Flame, Heart, MapPin, Sparkles, Star, Trash2, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Service } from "@/data/servicesData";
import { getFavoriteIds, toggleFavoriteId, formatCurrency, getProviderById, getInitials } from "@/data/customerData";
import { coverageOf } from "@/data/locations";
import { USE_BACKEND_CATALOG } from "@/lib/flags";
import { isOptimizable } from "@/lib/image";
import { useFavorites } from "@/features/catalog/hooks";

/** Reusable favourite toggle (persists to localStorage — dummy). */
export function FavoriteButton({ serviceId, className, variant = "heart" }: { serviceId: string; className?: string; variant?: "heart" | "delete" }) {
  return USE_BACKEND_CATALOG
    ? <LiveFavoriteButton serviceId={serviceId} className={className} variant={variant} />
    : <DummyFavoriteButton serviceId={serviceId} className={className} variant={variant} />;
}

const heartClass = "flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-neutral-800 backdrop-blur transition hover:scale-110 active:scale-95 disabled:opacity-60 disabled:hover:scale-100";

/** Live: optimistic POST/DELETE /me/favorites/:id. Hidden for providers/admins; signed-out users go to sign-in. */
function LiveFavoriteButton({ serviceId, className, variant = "heart" }: { serviceId: string; className?: string; variant?: "heart" | "delete" }) {
  const { canFavorite, isFav, toggle, pending } = useFavorites();
  if (!canFavorite) return null;
  const fav = isFav(serviceId);
  const isDelete = variant === "delete";
  return (
    <button
      type="button"
      aria-label={isDelete ? "Remove from favorites" : fav ? "Remove from favorites" : "Save to favorites"}
      title={isDelete ? "Remove from favorites" : undefined}
      aria-pressed={!isDelete ? fav : undefined}
      disabled={pending}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(serviceId); }}
      className={cn(heartClass, isDelete && "hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive", className)}
    >
      {isDelete ? (
        <Trash2 className="h-3.5 w-3.5" />
      ) : (
        <Heart className={cn("h-4 w-4 transition-colors", fav ? "fill-primary text-primary" : "")} />
      )}
    </button>
  );
}

function DummyFavoriteButton({ serviceId, className, variant = "heart" }: { serviceId: string; className?: string; variant?: "heart" | "delete" }) {
  const [fav, setFav] = useState(false);
  useEffect(() => setFav(getFavoriteIds().includes(serviceId)), [serviceId]);
  const isDelete = variant === "delete";

  return (
    <button
      type="button"
      aria-label={isDelete ? "Remove from favorites" : fav ? "Remove from favorites" : "Save to favorites"}
      title={isDelete ? "Remove from favorites" : undefined}
      aria-pressed={!isDelete ? fav : undefined}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setFav(toggleFavoriteId(serviceId).includes(serviceId));
      }}
      className={cn(heartClass, isDelete && "hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive", className)}
    >
      {isDelete ? (
        <Trash2 className="h-3.5 w-3.5" />
      ) : (
        <Heart className={cn("h-4 w-4 transition-colors", fav ? "fill-primary text-primary" : "")} />
      )}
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
  favoriteVariant = "heart",
}: {
  service: Service;
  className?: string;
  actionLabel?: string;
  /** area shown on the card; defaults to the first area the provider covers */
  location?: string;
  favoriteVariant?: "heart" | "delete";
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
        "group relative flex flex-col overflow-hidden rounded-xl border border-border/80 bg-card transition-[border-color,box-shadow] duration-300 hover:border-primary/50 hover:shadow-[0_14px_30px_-12px_rgba(227,11,23,0.18)]",
        className
      )}
    >
      {/* Top: Provider header (distinguishes a service card from a product card) */}
      <div className="flex items-center justify-between gap-2 border-b border-border/50 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="relative flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-primary/10 text-[10px] font-bold text-primary">
            {service.provider.avatar ? (
              <Image src={service.provider.avatar} alt={service.provider.name} fill unoptimized={!isOptimizable(service.provider.avatar)} sizes="28px" className="object-cover" />
            ) : (
              <span>{getInitials(service.provider.name)}</span>
            )}
          </div>
          <p className="flex min-w-0 items-center gap-1 text-xs font-bold text-foreground">
            <span className="truncate">{service.provider.name}</span>
            {verified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-label="Verified provider" />}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {live && live.ratingCount === 0 ? (
            <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">New</span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              {service.rating.toFixed(1)}
              <span className="font-medium opacity-75">({service.reviewsCount})</span>
            </span>
          )}
          <FavoriteButton
            serviceId={service.id}
            variant={favoriteVariant}
            className="relative z-10 h-7 w-7 border border-border/60 bg-background shadow-none hover:bg-muted"
          />
        </div>
      </div>

      {/* Prominent Service Image */}
      <div className="relative h-44 overflow-hidden bg-muted">
        <Image
          src={service.imageUrl}
          alt={service.title}
          fill
          unoptimized={!isOptimizable(service.imageUrl)}
          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 to-transparent" />
        <span className="absolute left-3 top-3 rounded-lg bg-white/95 px-2.5 py-1 text-[11px] font-bold text-neutral-900 backdrop-blur">
          {service.category}
        </span>
        {tag && TagIcon && (
          <span className={cn("absolute bottom-2.5 left-3 inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold shadow", tag.tone)}>
            <TagIcon className="h-3 w-3" />
            {tag.label}
          </span>
        )}
        {service.availability && (
          <span className="absolute bottom-2.5 right-3 inline-flex items-center gap-1.5 rounded-lg bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Available
          </span>
        )}
      </div>

      {/* Body: Title, meta, price & booking CTA */}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-[16px] font-extrabold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary">
          <Link href={`/services/${service.id}`} className="line-clamp-2 outline-none after:absolute after:inset-0 after:z-[1] focus-visible:after:ring-2 focus-visible:after:ring-ring">
            {service.title}
          </Link>
        </h3>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-foreground/75">
          {(!live || live.hasDuration) && (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-primary/80" />
              {service.duration}
            </span>
          )}
          {area && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-primary/80" />
              {area}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-border/60 pt-3.5 mt-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-foreground/60">Service Fee</p>
            <p className="text-lg font-extrabold tabular-nums tracking-tight text-foreground">{formatCurrency(service.price)}</p>
          </div>
          <Link
            href={`/book/${service.id}`}
            className="relative z-10 inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {actionLabel}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}

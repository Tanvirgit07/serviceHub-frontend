"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AccountPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { formatCurrency } from "@/data/customerData";
import { useFavorites, useFavoritesList } from "@/features/catalog/hooks";
import { toService } from "@/features/catalog/adapter";
import { isOptimizable } from "@/lib/image";

/** Live favourites (GET /me/favorites). Providers are not part of the API, so only services are listed. */
export default function FavoritesLive() {
  const q = useFavoritesList();
  const fav = useFavorites();
  const items = (q.data?.pages ?? []).flatMap((p) => p.items);

  return (
    <AccountPage>
      <PageHeader title="Favorites" description="Services you've saved for later." />
      {q.isPending ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-72 animate-pulse rounded-2xl bg-muted" />)}</div>
      ) : q.isError ? (
        <EmptyState icon={Heart} title="Couldn't load your favorites" description={q.error instanceof Error ? q.error.message : "Something went wrong."} action={<Button onClick={() => q.refetch()} disabled={q.isFetching}>{q.isFetching ? "Retrying..." : "Try again"}</Button>} />
      ) : items.length === 0 ? (
        <EmptyState icon={Heart} title="No saved services yet" description="Tap the heart on any service to save it here." action={<Button asChild><Link href="/services">Explore services</Link></Button>} />
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const s = toService(item);
              return (
                <div key={s.id} className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all hover:shadow-lg">
                  <div className="relative aspect-[16/10] bg-muted">
                    <Image src={s.imageUrl} alt={s.title} fill unoptimized={!isOptimizable(s.imageUrl)} sizes="(max-width:1024px) 50vw, 33vw" className="object-cover" />
                    <Badge variant="secondary" className="absolute left-3 top-3 bg-background/90">{s.category}</Badge>
                    <button
                      type="button" onClick={() => fav.toggle(s.id)} disabled={fav.pending}
                      aria-label="Remove from favorites"
                      className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-background/90 text-rose-500 shadow-sm transition hover:scale-105 disabled:opacity-60"
                    ><Trash2 className="h-4 w-4" /></button>
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="line-clamp-2 text-sm font-semibold">{s.title}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">{s.provider.name}</p>
                    <div className="mt-2 flex items-center gap-1 text-xs">
                      {s.reviewsCount === 0 ? <span className="font-bold text-emerald-700">New</span> : <><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /><b>{s.rating.toFixed(1)}</b><span className="text-muted-foreground">({s.reviewsCount})</span></>}
                      <span className="ml-auto text-base font-bold">{formatCurrency(s.price)}</span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <Button asChild variant="outline" size="sm"><Link href={`/services/${s.id}`}>View details</Link></Button>
                      <Button asChild size="sm"><Link href={`/book/${s.id}`}>Book now</Link></Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {q.hasNextPage && (
            <div className="flex justify-center">
              <Button variant="outline" className="rounded-full px-8" disabled={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>{q.isFetchingNextPage ? "Loading..." : "Load more"}</Button>
            </div>
          )}
        </>
      )}
    </AccountPage>
  );
}

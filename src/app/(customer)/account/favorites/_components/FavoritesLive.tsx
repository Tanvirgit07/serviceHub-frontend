"use client";

import React from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AccountPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { ServiceCard } from "@/components/customer/ServiceCard";
import { useFavoritesList } from "@/features/catalog/hooks";
import { toService } from "@/features/catalog/adapter";

/** Live favourites (GET /me/favorites). Providers are not part of the API, so only services are listed. */
export default function FavoritesLive() {
  const q = useFavoritesList();
  const items = (q.data?.pages ?? []).flatMap((p) => p.items);

  return (
    <AccountPage>
      <PageHeader title="Favorites" description="Services you've saved for later." />
      {q.isPending ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-72 animate-pulse rounded-xl bg-muted" />)}</div>
      ) : q.isError ? (
        <EmptyState icon={Heart} title="Couldn't load your favorites" description={q.error instanceof Error ? q.error.message : "Something went wrong."} action={<Button onClick={() => q.refetch()} disabled={q.isFetching}>{q.isFetching ? "Retrying..." : "Try again"}</Button>} />
      ) : items.length === 0 ? (
        <EmptyState icon={Heart} title="No saved services yet" description="Tap the heart on any service to save it here." action={<Button asChild><Link href="/services">Explore services</Link></Button>} />
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const s = toService(item);
              return <ServiceCard key={s.id} service={s} favoriteVariant="delete" />;
            })}
          </div>
          {q.hasNextPage && (
            <div className="flex justify-center">
              <Button variant="outline" className="rounded-lg px-8" disabled={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>{q.isFetchingNextPage ? "Loading..." : "Load more"}</Button>
            </div>
          )}
        </>
      )}
    </AccountPage>
  );
}

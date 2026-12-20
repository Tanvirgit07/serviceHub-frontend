"use client";

import React, { useState } from "react";
import { Star } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState } from "@/components/customer/EmptyState";
import { Stars } from "@/components/customer/Stars";
import { formatDate, getInitials } from "@/data/customerData";
import { useProviderReviews, useServiceReviews } from "@/features/reviews/hooks";
import type { PublicSort } from "@/features/reviews/api";
import { cn } from "@/lib/utils";

const PAGE = 6;

/** Customer reviews of a service or a business, read from the real API (NEXT_PUBLIC_USE_BACKEND_REVIEWS=true). */
export default function PublicReviews({ kind, id, showService = false }: { kind: "service" | "provider"; id: string; showService?: boolean }) {
  const [page, setPage] = useState(1);
  const [rating, setRating] = useState<number | undefined>();
  const [sort, setSort] = useState<PublicSort>("newest");
  const q = { page, limit: PAGE, rating, sort };
  const service = useServiceReviews(kind === "service" ? id : "", q);
  const provider = useProviderReviews(kind === "provider" ? id : "", q);
  const query = kind === "service" ? service : provider;
  const data = query.data;
  const summary = data?.meta.summary;
  const total = summary?.ratingCount ?? 0;

  const pick = (r: number | undefined) => { setRating(r); setPage(1); };

  return (
    <section id="reviews" className="scroll-mt-24">
      <h2 className="mb-5 text-lg font-bold">Customer reviews</h2>

      {query.isLoading ? (
        <div className="space-y-4">
          <div className="grid gap-6 rounded-xl border border-border bg-card p-5 sm:grid-cols-[200px_1fr]">
            <div className="flex flex-col items-center justify-center space-y-2 sm:border-r sm:border-border sm:pr-6">
              <div className="h-12 w-16 animate-pulse rounded bg-muted" />
              <div className="h-4 w-24 animate-pulse rounded bg-muted/60" />
            </div>
            <div className="space-y-2.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-3 w-full animate-pulse rounded-full bg-muted/60" />
              ))}
            </div>
          </div>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 animate-pulse rounded-full bg-muted" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-4 w-32 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-20 animate-pulse rounded bg-muted/60" />
                </div>
              </div>
              <div className="h-4 w-full animate-pulse rounded bg-muted/50" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-muted/50" />
            </div>
          ))}
        </div>
      ) : query.isError ? (
        <div className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
          Couldn&apos;t load reviews. <button type="button" className="font-semibold text-primary hover:underline" onClick={() => query.refetch()}>Try again</button>
        </div>
      ) : total === 0 && rating === undefined ? (
        <EmptyState icon={Star} title="No reviews yet" description={kind === "service" ? "Be the first to book and review this service." : "Be the first to book and review this provider."} />
      ) : (
        <>
          <div className="grid gap-6 rounded-xl border border-border bg-card p-5 sm:grid-cols-[200px_1fr]">
            <div className="text-center sm:border-r sm:border-border sm:pr-6">
              <p className="text-5xl font-bold">{(summary?.ratingAvg ?? 0).toFixed(1)}</p>
              <Stars value={summary?.ratingAvg ?? 0} size="md" className="mt-2" />
              <p className="mt-1 text-xs text-muted-foreground">{total} review{total === 1 ? "" : "s"}</p>
            </div>
            <div className="space-y-2">
              {([5, 4, 3, 2, 1] as const).map((n) => {
                const c = summary?.distribution[String(n) as "1"] ?? 0;
                return (
                  <button key={n} type="button" onClick={() => pick(rating === n ? undefined : n)} aria-pressed={rating === n}
                    className={cn("flex w-full items-center gap-3 rounded-md px-1 text-xs transition", rating === n ? "bg-primary/5" : "hover:bg-muted/50")}>
                    <span className="w-6 text-left text-muted-foreground">{n}★</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-amber-400" style={{ width: `${(c / Math.max(total, 1)) * 100}%` }} /></div>
                    <span className="w-5 text-right text-muted-foreground">{c}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              {rating !== undefined ? <>Showing <b>{rating}★</b> reviews · <button type="button" className="font-semibold text-primary hover:underline" onClick={() => pick(undefined)}>Show all</button></> : "Tap a bar to filter by rating"}
            </p>
            <Select value={sort} onValueChange={(v) => { setSort(v as PublicSort); setPage(1); }}>
              <SelectTrigger aria-label="Sort reviews" className="h-9 w-[170px] rounded-xl text-xs"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="newest">Newest first</SelectItem><SelectItem value="highest">Highest rated</SelectItem><SelectItem value="lowest">Lowest rated</SelectItem></SelectContent>
            </Select>
          </div>

          <div className={cn("mt-4 space-y-4 transition-opacity", query.isFetching && "opacity-60")}>
            {data?.items.length === 0 && <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No reviews with this rating.</p>}
            {data?.items.map((r) => (
              <article key={r.id} className="rounded-xl border border-border bg-card p-5">
                <div className="flex items-center gap-3">
                  <Avatar className="h-9 w-9"><AvatarImage src={r.customer.avatarUrl ?? undefined} alt={r.customer.name} /><AvatarFallback>{getInitials(r.customer.name)}</AvatarFallback></Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{r.customer.name}</p>
                    <p className="text-[11px] text-muted-foreground">{formatDate(r.createdAt)}{r.editedAt ? " · edited" : ""}{showService ? ` · ${r.service.title}` : ""}</p>
                  </div>
                  <Stars value={r.rating} />
                </div>
                {r.text && <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{r.text}</p>}
                {r.reply && (
                  <div className="mt-3 rounded-xl border-l-4 border-primary bg-primary/5 p-3">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-primary">Response from the provider</p>
                    <p className="mt-1 whitespace-pre-line text-sm leading-relaxed">{r.reply.text}</p>
                  </div>
                )}
              </article>
            ))}
          </div>

          {data && data.meta.totalPages > 1 && (
            <div className="mt-5 flex items-center justify-center gap-3">
              <Button variant="outline" size="sm" className="rounded-xl" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <span className="text-xs text-muted-foreground">Page {data.meta.page} of {data.meta.totalPages}</span>
              <Button variant="outline" size="sm" className="rounded-xl" disabled={page >= data.meta.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

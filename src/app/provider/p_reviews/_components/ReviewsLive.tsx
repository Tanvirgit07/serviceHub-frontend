"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Clock,
  EyeOff,
  Flag,
  MessageSquareReply,
  Search,
  Star as StarIcon,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Stars } from "@/components/customer/Stars";
import { formatDate, getInitials } from "@/data/customerData";
import { useProviderReviewList, useProviderReviewMutations } from "@/features/reviews/hooks";
import type { ProviderReview } from "@/features/reviews/api";
import { cn } from "@/lib/utils";

type StarFilter = "ALL" | "5" | "4" | "3" | "2" | "1";
type Replied = "ALL" | "REPLIED" | "UNREPLIED";
const LIMIT = 15;
const STAR_TABS: StarFilter[] = ["ALL", "5", "4", "3", "2", "1"];

/** Provider Reviews backed by the real API (NEXT_PUBLIC_USE_BACKEND_REVIEWS=true). */
export default function ReviewsLive() {
  const [stars, setStars] = useState<StarFilter>("ALL");
  const [replied, setReplied] = useState<Replied>("ALL");
  const [service, setService] = useState("ALL");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [drafting, setDrafting] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [reporting, setReporting] = useState<ProviderReview | null>(null);
  const [reason, setReason] = useState("");
  const [known, setKnown] = useState<Record<string, string>>({});

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [query]);

  const q = {
    page,
    limit: LIMIT,
    search: search || undefined,
    rating: stars === "ALL" ? undefined : Number(stars),
    replied: replied === "ALL" ? undefined : replied === "REPLIED",
    serviceId: service === "ALL" ? undefined : service,
  };
  const list = useProviderReviewList(q);
  const { reply, removeReply, report } = useProviderReviewMutations();
  const data = list.data;
  const items = useMemo(() => data?.items ?? [], [data]);
  const summary = data?.meta.summary;
  const counts = data?.meta.counts;

  // the service filter is built from the services we have seen so far
  useEffect(() => {
    if (!items.length) return;
    setKnown((k) => {
      const n = { ...k };
      for (const r of items) n[r.service.id] = r.service.title;
      return Object.keys(n).length === Object.keys(k).length ? k : n;
    });
  }, [items]);

  const hasFilters = stars !== "ALL" || replied !== "ALL" || service !== "ALL" || query !== "";
  const reset = () => {
    setStars("ALL");
    setReplied("ALL");
    setService("ALL");
    setQuery("");
    setSearch("");
    setPage(1);
  };
  const dist = summary?.distribution;
  const starCount = (s: StarFilter) => (s === "ALL" ? summary?.ratingCount ?? 0 : dist?.[s] ?? 0);

  const saveReply = (id: string) => {
    if (draft.trim().length < 2) return toast.error("Write a reply first");
    reply.mutate(
      { id, text: draft.trim() },
      {
        onSuccess: () => {
          setDrafting(null);
          setDraft("");
        },
      },
    );
  };
  const sendReport = () => {
    if (!reporting) return;
    if (reason.trim().length < 3) return toast.error("Please tell us what is wrong with this review");
    report.mutate(
      { id: reporting.id, reason: reason.trim() },
      {
        onSuccess: () => {
          setReporting(null);
          setReason("");
        },
      },
    );
  };

  const total = summary?.ratingCount ?? 0;
  const STATS = [
    { icon: StarIcon, label: "Average rating", value: (summary?.ratingAvg ?? 0).toFixed(1) },
    { icon: Award, label: "Total reviews", value: String(total) },
    { icon: ThumbsUp, label: "Positive (4★+)", value: `${summary?.positivePercent ?? 0}%` },
    { icon: Clock, label: "Need a reply", value: String(counts?.unreplied ?? 0) },
  ];

  return (
    <div className="p-6">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Reviews</h1>
          <p className="mt-1 text-sm text-muted-foreground">Customer feedback across all of your services.</p>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.label} className="flex items-center gap-3.5 rounded-md border border-border/80 bg-card p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                <s.icon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-2xl font-bold leading-none text-foreground tabular-nums">{s.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="overflow-hidden rounded-md border border-border/80 bg-card lg:col-span-2">
            <div className="flex items-center gap-3 border-b border-border/70 bg-muted/20 px-5 py-3.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-muted text-foreground">
                <StarIcon className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-foreground sm:text-base">Rating breakdown</h2>
                <p className="text-xs text-muted-foreground">How customers rate your work</p>
              </div>
            </div>
            <div className="flex flex-col items-center gap-6 p-5 sm:flex-row sm:gap-10">
              <div className="text-center">
                <p className="text-5xl font-bold tracking-tight text-foreground tabular-nums">
                  {(summary?.ratingAvg ?? 0).toFixed(1)}
                </p>
                <Stars value={summary?.ratingAvg ?? 0} size="lg" className="mt-2 justify-center" />
                <p className="mt-1 text-xs text-muted-foreground">
                  {total} review{total === 1 ? "" : "s"}
                </p>
              </div>
              <ul className="w-full flex-1 space-y-2.5">
                {([5, 4, 3, 2, 1] as const).map((n) => {
                  const c = dist?.[String(n) as "1"] ?? 0;
                  return (
                    <li key={n} className="flex items-center gap-3 text-xs sm:text-sm">
                      <span className="flex w-8 items-center gap-1 font-semibold">
                        {n}
                        <StarIcon className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-amber-400 transition-all"
                          style={{ width: `${(c / Math.max(total, 1)) * 100}%` }}
                        />
                      </div>
                      <span className="w-6 text-right text-muted-foreground tabular-nums">{c}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>

          <section className="overflow-hidden rounded-md border border-border/80 bg-card">
            <div className="flex items-center gap-3 border-b border-border/70 bg-muted/20 px-5 py-3.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-muted text-foreground">
                <MessageSquareReply className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-foreground sm:text-base">Response rate</h2>
                <p className="text-xs text-muted-foreground">Replying builds trust</p>
              </div>
            </div>
            <div className="p-5">
              <p className="text-4xl font-bold tracking-tight text-foreground tabular-nums">
                {summary?.responseRate ?? 0}%
              </p>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${summary?.responseRate ?? 0}%` }}
                />
              </div>
              <p className="mt-3 text-xs text-muted-foreground sm:text-sm">
                {counts?.replied ?? 0} of {total} reviews answered
              </p>
            </div>
          </section>
        </div>

        <div className="space-y-3 rounded-md border border-border/80 bg-card p-4">
          <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by customer, comment, service or order..."
                aria-label="Search reviews"
                className="h-9 rounded-md border-border/80 bg-muted/30 pl-9 pr-8 text-sm focus-visible:bg-background"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Select
                value={replied}
                onValueChange={(v) => {
                  setReplied(v as Replied);
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Reply status" className="h-9 w-[180px] rounded-md border-border/80 bg-muted/30 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Replied &amp; unreplied</SelectItem>
                  <SelectItem value="REPLIED">Replied</SelectItem>
                  <SelectItem value="UNREPLIED">Needs reply</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={service}
                onValueChange={(v) => {
                  setService(v);
                  setPage(1);
                }}
              >
                <SelectTrigger aria-label="Service" className="h-9 w-[210px] rounded-md border-border/80 bg-muted/30 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All services</SelectItem>
                  {Object.entries(known).map(([id, t]) => (
                    <SelectItem key={id} value={id}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {STAR_TABS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setStars(t);
                    setPage(1);
                  }}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                    stars === t
                      ? "bg-foreground text-background"
                      : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {t === "ALL" ? "All" : `${t} ★`}
                  <span
                    className={cn(
                      "rounded px-1.5 py-0.5 text-[11px] leading-none tabular-nums",
                      stars === t ? "bg-background/20 text-background" : "bg-background text-muted-foreground",
                    )}
                  >
                    {starCount(t)}
                  </span>
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Showing <span className="font-semibold text-foreground">{items.length}</span> of {data?.meta.total ?? 0}
              {hasFilters && (
                <button
                  type="button"
                  onClick={reset}
                  className="ml-3 inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear filters
                </button>
              )}
            </p>
          </div>
        </div>

        {list.isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-36 animate-pulse rounded-md border border-border/80 bg-card" />
            ))}
          </div>
        ) : list.isError ? (
          <div className="rounded-md border border-border/80 bg-card p-8 text-center">
            <p className="text-sm text-muted-foreground">
              {list.error instanceof Error ? list.error.message : "Couldn't load reviews."}
            </p>
            <Button variant="outline" size="sm" className="mt-4 rounded-md" onClick={() => list.refetch()}>
              Try again
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-md border border-dashed border-border bg-card p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-muted text-muted-foreground">
              <StarIcon className="h-6 w-6" />
            </div>
            <h3 className="mt-3 text-base font-semibold text-foreground">
              {hasFilters ? "No reviews match your filters" : "No reviews yet"}
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {hasFilters
                ? "Try a different search or rating."
                : "Reviews appear here after customers rate their completed orders."}
            </p>
            {hasFilters && (
              <Button variant="outline" size="sm" className="mt-4 h-9 rounded-md" onClick={reset}>
                Reset filters
              </Button>
            )}
          </div>
        ) : (
          <div className={cn("space-y-3 transition-opacity", list.isFetching && "opacity-60")}>
            {items.map((r) => {
              const hidden = r.status === "HIDDEN";
              const reportOpen = r.report?.status === "OPEN";
              return (
                <article key={r.id} className="rounded-md border border-border/80 bg-card p-5">
                  <div className="flex items-start gap-3.5">
                    <Avatar className="h-11 w-11 border border-border/80">
                      <AvatarImage src={r.customer.avatarUrl ?? undefined} alt={r.customer.name} />
                      <AvatarFallback className="bg-muted text-xs font-semibold text-foreground">
                        {getInitials(r.customer.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <p className="text-sm font-bold text-foreground sm:text-base">{r.customer.name}</p>
                        <Stars value={r.rating} />
                        <span className="text-xs text-muted-foreground">{formatDate(r.createdAt)}</span>
                        {hidden && (
                          <span className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                            <EyeOff className="h-3 w-3" />
                            Hidden by ServiceHub
                          </span>
                        )}
                        {reportOpen && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-600">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                            Reported · under review
                          </span>
                        )}
                        {r.report?.status === "DISMISSED" && (
                          <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                            Report dismissed
                          </span>
                        )}
                        {!r.reply && !hidden && (
                          <span className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                            Needs reply
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {r.service.title} ·{" "}
                        <Link href="/provider/p_orders" className="font-mono hover:text-primary hover:underline">
                          {r.order.number}
                        </Link>
                      </p>
                      {r.text ? (
                        <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-foreground">{r.text}</p>
                      ) : (
                        <p className="mt-2.5 text-xs italic text-muted-foreground">No written comment.</p>
                      )}

                      {r.reply && drafting !== r.id && (
                        <div className="mt-3.5 rounded-md border-l-2 border-primary bg-muted/40 p-3.5">
                          <p className="text-[11px] font-bold uppercase tracking-wide text-primary">Your reply</p>
                          <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-foreground">
                            {r.reply.text}
                          </p>
                        </div>
                      )}

                      {drafting === r.id && (
                        <div className="mt-3.5 space-y-2.5">
                          <Textarea
                            value={draft}
                            maxLength={1000}
                            onChange={(e) => setDraft(e.target.value)}
                            placeholder="Write a public reply..."
                            autoFocus
                            className="min-h-[96px] rounded-md text-sm"
                          />
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              className="h-9 rounded-md px-4 text-xs font-semibold"
                              disabled={reply.isPending}
                              onClick={() => saveReply(r.id)}
                            >
                              {reply.isPending ? "Publishing..." : "Publish reply"}
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-9 rounded-md text-xs"
                              onClick={() => {
                                setDrafting(null);
                                setDraft("");
                              }}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}

                      {drafting !== r.id && !hidden && (
                        <div className="mt-3.5 flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 gap-1.5 rounded-md px-3 text-xs font-semibold"
                            onClick={() => {
                              setDrafting(r.id);
                              setDraft(r.reply?.text ?? "");
                            }}
                          >
                            <MessageSquareReply className="h-3.5 w-3.5" />
                            {r.reply ? "Edit reply" : "Reply"}
                          </Button>
                          {r.reply && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 gap-1.5 rounded-md px-3 text-xs text-muted-foreground hover:text-destructive"
                              disabled={removeReply.isPending}
                              onClick={() => removeReply.mutate(r.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Remove reply
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 gap-1.5 rounded-md px-3 text-xs text-muted-foreground"
                            disabled={reportOpen}
                            onClick={() => {
                              setReporting(r);
                              setReason("");
                            }}
                          >
                            <Flag className="h-3.5 w-3.5" />
                            {reportOpen ? "Reported" : "Report"}
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {data && data.meta.totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-1">
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-md"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-2 text-xs text-muted-foreground">
              Page {data.meta.page} of {data.meta.totalPages}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-md"
              disabled={page >= data.meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
              aria-label="Next page"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      <Dialog open={!!reporting} onOpenChange={(o) => !o && !report.isPending && setReporting(null)}>
        <DialogContent className="rounded-md sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Report this review</DialogTitle>
            <DialogDescription>
              ServiceHub will check it against the review guidelines. The review stays public until a decision is made.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={reason}
            maxLength={500}
            onChange={(e) => setReason(e.target.value)}
            placeholder="What is wrong with this review? (e.g. fake, abusive, wrong service)"
            className="min-h-[100px] rounded-md text-sm"
          />
          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-md"
              disabled={report.isPending}
              onClick={() => setReporting(null)}
            >
              Cancel
            </Button>
            <Button className="rounded-md" disabled={report.isPending} onClick={sendReport}>
              {report.isPending ? "Sending..." : "Send report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

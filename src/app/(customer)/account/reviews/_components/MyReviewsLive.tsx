"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Loader2, MessageSquare, Pencil, ShieldCheck, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AccountPage, PageHeader } from "@/components/customer/PageHeader";
import { StatCard } from "@/components/customer/StatCard";
import { EmptyState } from "@/components/customer/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { Stars, StarPicker } from "@/components/customer/Stars";
import { formatDate } from "@/data/customerData";
import { useMyPendingReviews, useMyReviews, useReviewMutations } from "@/features/reviews/hooks";
import type { MyReview, PendingReview } from "@/features/reviews/api";
import { isOptimizable } from "@/lib/image";

const Thumb = ({ src, alt, size }: { src: string | null; alt: string; size: number }) =>
  src ? <Image src={src} alt={alt} fill unoptimized={!isOptimizable(src)} sizes={`${size}px`} className="object-cover" /> : <div className="flex h-full w-full items-center justify-center text-muted-foreground"><Star className="h-5 w-5" /></div>;

/** My Reviews backed by the real API (NEXT_PUBLIC_USE_BACKEND_REVIEWS=true). */
export default function MyReviewsLive() {
  const params = useSearchParams();
  const mine = useMyReviews();
  const pendingQ = useMyPendingReviews();
  const { create, update, remove } = useReviewMutations();

  const [target, setTarget] = useState<{ order?: PendingReview; review?: MyReview } | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [deleting, setDeleting] = useState<MyReview | null>(null);

  const reviews = mine.data?.items ?? [];
  const pending = pendingQ.data?.items ?? [];
  const windowDays = mine.data?.meta.editWindowDays ?? 0;
  const busy = create.isPending || update.isPending;

  const openWrite = (o: PendingReview) => { setTarget({ order: o }); setRating(0); setComment(""); };
  const openEdit = (r: MyReview) => { setTarget({ review: r }); setRating(r.rating); setComment(r.text); };

  // ?review=ORD-xxxxx (from the order pages) opens the write dialog once the pending list has loaded
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !pendingQ.data) return;
    const num = params.get("review");
    const o = num ? pending.find((p) => p.number === num) : undefined;
    if (o) { opened.current = true; openWrite(o); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingQ.data, params]);

  const submit = () => {
    if (rating < 1) return toast.error("Please select a rating.");
    if (comment.trim().length < 5) return toast.error("Please write a short review (at least 5 characters).");
    const done = { onSuccess: () => setTarget(null) };
    if (target?.review) update.mutate({ id: target.review.id, rating, text: comment.trim() }, done);
    else if (target?.order) create.mutate({ orderId: target.order.orderId, rating, text: comment.trim() }, done);
  };

  const heading = target?.review?.service.title ?? target?.order?.service.title;
  const failed = mine.isError || pendingQ.isError;
  const avgRating = reviews.length
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : "–";

  return (
    <AccountPage>
      <PageHeader title="My Reviews" description="Share feedback on completed services and manage what you've written." />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard
          label="Published reviews"
          value={mine.data?.meta.total ?? reviews.length}
          hint="Verified orders"
          icon={MessageSquare}
        />
        <StatCard
          label="Waiting for review"
          value={pendingQ.data?.meta.total ?? pending.length}
          hint="Completed services"
          icon={Pencil}
          tone="amber"
        />
        <StatCard
          label="Average rating given"
          value={avgRating}
          hint="Out of 5.0"
          icon={Star}
          tone="emerald"
        />
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-border/80 bg-muted/35 p-3.5 text-xs text-muted-foreground">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        <span>
          Only customers with a completed order can leave a review — this keeps ratings genuine and helpful for everyone.
          {windowDays > 0
            ? ` You can edit or delete a review for ${windowDays} day${windowDays === 1 ? "" : "s"} after posting it.`
            : " Reviews can't be edited after posting."}
        </span>
      </div>

      {failed && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
          Couldn&apos;t load your reviews. <button type="button" className="font-semibold text-primary hover:underline" onClick={() => { mine.refetch(); pendingQ.refetch(); }}>Try again</button>
        </div>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-foreground">
            Waiting for your review <span className="ml-1 font-normal text-muted-foreground">({pendingQ.data?.meta.total ?? 0})</span>
          </h2>
        </div>
        {pendingQ.isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3.5 rounded-xl border border-border/80 bg-card p-4">
                <Skeleton className="h-14 w-14 shrink-0 rounded-lg" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
                <Skeleton className="h-9 w-24 shrink-0 rounded-lg" />
              </div>
            ))}
          </div>
        ) : pending.length === 0 ? (
          <EmptyState icon={Star} title="Nothing to review" description="Completed orders you haven't reviewed will appear here." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {pending.map((o) => (
              <div key={o.orderId} className="flex items-center gap-3.5 rounded-xl border border-border/80 bg-card p-4 transition-colors hover:border-border">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-muted"><Thumb src={o.service.image} alt={o.service.title} size={56} /></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">{o.service.title}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{o.provider.name}{o.completedAt ? ` · ${formatDate(o.completedAt)}` : ""} · {o.number}</p>
                </div>
                <Button size="sm" className="h-9 shrink-0 rounded-lg bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900" onClick={() => openWrite(o)}>
                  Write review
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-foreground">
            Your reviews <span className="ml-1 font-normal text-muted-foreground">({mine.data?.meta.total ?? 0})</span>
          </h2>
        </div>
        {mine.isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="flex gap-4 rounded-xl border border-border/80 bg-card p-4 sm:p-5">
                <Skeleton className="hidden h-16 w-16 shrink-0 rounded-lg sm:block" />
                <div className="min-w-0 flex-1 space-y-2.5">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-3 w-1/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/5" />
                </div>
              </div>
            ))}
          </div>
        ) : reviews.length === 0 ? (
          <EmptyState icon={Star} title="No reviews yet" description="Your published reviews will show up here." />
        ) : (
          <div className="space-y-3">
            {reviews.map((r) => (
              <article key={r.id} className="flex gap-4 rounded-xl border border-border/80 bg-card p-4 sm:p-5">
                <div className="relative hidden h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-muted sm:block"><Thumb src={r.service.image} alt={r.service.title} size={64} /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{r.service.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{r.provider.name} · {formatDate(r.createdAt)}{r.editedAt ? " (edited)" : ""} · {r.order.number}</p>
                    </div>
                    {r.canEdit && (
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground" onClick={() => openEdit(r)} aria-label="Edit review"><Pencil className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive" onClick={() => setDeleting(r)} aria-label="Delete review"><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    )}
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <Stars value={r.rating} />
                    <span className="text-xs font-semibold tabular-nums text-foreground">{r.rating.toFixed(1)}</span>
                    {r.status !== "VISIBLE" && <span className="rounded-md bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-600">Under review — not public</span>}
                  </div>
                  {r.text && <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{r.text}</p>}
                  {r.reply && (
                    <div className="mt-3.5 rounded-lg border-l-2 border-primary bg-muted/40 p-3.5">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-primary">Reply from {r.provider.name}</p>
                      <p className="mt-1 whitespace-pre-line text-sm text-foreground/90">{r.reply.text}</p>
                    </div>
                  )}
                  {!r.canEdit && <p className="mt-2.5 text-[11px] text-muted-foreground">The edit window for this review has ended.</p>}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <Dialog open={!!target} onOpenChange={(o) => !o && !busy && setTarget(null)}>
        <DialogContent className="rounded-md sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{target?.review ? "Edit review" : "Write a review"}</DialogTitle>
            <DialogDescription>{heading}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5"><Label>Your rating</Label><div><StarPicker value={rating} onChange={setRating} /></div></div>
            <div className="space-y-1.5">
              <Label htmlFor="rv-text">Your review</Label>
              <Textarea id="rv-text" value={comment} maxLength={2000} onChange={(e) => setComment(e.target.value)} placeholder="How was the service? Was the provider on time and professional?" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" disabled={busy} onClick={() => setTarget(null)}>Cancel</Button>
            <Button disabled={busy} onClick={submit}>{busy ? "Saving…" : target?.review ? "Save changes" : "Submit review"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent className="rounded-md sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Delete this review?</DialogTitle>
            <DialogDescription>This will remove your review of {deleting?.service.title}. A deleted review can&apos;t be replaced with a new one for the same order.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate(deleting!.id, { onSuccess: () => setDeleting(null) })}>{remove.isPending ? "Deleting…" : "Delete"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AccountPage>
  );
}

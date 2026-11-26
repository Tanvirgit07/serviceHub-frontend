"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Pencil, ShieldCheck, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { Stars, StarPicker } from "@/components/customer/Stars";
import { getStoredOrders, type OrderItem } from "@/data/ordersData";
import { INITIAL_MY_REVIEWS, formatDate, readStorage, writeStorage, type MyReview } from "@/data/customerData";

const KEY = "servicehub_my_reviews_v1";

export default function MyReviews() {
  const params = useSearchParams();
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [reviews, setReviews] = useState<MyReview[]>(INITIAL_MY_REVIEWS);
  const [ready, setReady] = useState(false);
  // dialog state
  const [target, setTarget] = useState<{ order?: OrderItem; review?: MyReview } | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [deleting, setDeleting] = useState<MyReview | null>(null);

  useEffect(() => {
    setOrders(getStoredOrders());
    setReviews(readStorage<MyReview[]>(KEY, INITIAL_MY_REVIEWS));
    setReady(true);
  }, []);

  const persist = (next: MyReview[]) => {
    setReviews(next);
    writeStorage(KEY, next);
  };

  const pending = orders.filter((o) => o.status === "COMPLETED" && !reviews.some((r) => r.orderNumber === o.orderNumber));

  const openWrite = (o: OrderItem) => {
    setTarget({ order: o });
    setRating(0);
    setComment("");
  };
  const openEdit = (r: MyReview) => {
    setTarget({ review: r });
    setRating(r.rating);
    setComment(r.comment);
  };

  // ?review=ORD-xxxxx auto-opens dialog
  useEffect(() => {
    if (!ready) return;
    const num = params.get("review");
    const o = num ? pending.find((p) => p.orderNumber === num) : undefined;
    if (o) openWrite(o);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, params]);

  const submit = () => {
    if (rating < 1) return toast.error("Please select a rating.");
    if (comment.trim().length < 5) return toast.error("Please write a short review (at least 5 characters).");
    if (target?.review) {
      persist(reviews.map((r) => (r.id === target.review!.id ? { ...r, rating, comment: comment.trim() } : r)));
      toast.success("Review updated");
    } else if (target?.order) {
      const o = target.order;
      persist([
        {
          id: `mr-${Date.now()}`, orderNumber: o.orderNumber, serviceId: o.serviceId, serviceTitle: o.serviceTitle,
          providerName: o.provider.name, image: o.serviceImage, rating, comment: comment.trim(),
          date: new Date().toISOString().split("T")[0],
        },
        ...reviews,
      ]);
      toast.success("Thanks for your review!");
    }
    setTarget(null);
  };

  const heading = target?.review?.serviceTitle ?? target?.order?.serviceTitle;

  return (
    <DashboardPage>
      <PageHeader title="My Reviews" description="Share feedback on completed services and manage what you've written." />

      <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3.5 text-xs text-muted-foreground">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        Only customers with a completed order can leave a review — this keeps ratings genuine and helpful for everyone.
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-bold">Waiting for your review <span className="ml-1 text-muted-foreground">({pending.length})</span></h2>
        {pending.length === 0 ? (
          <EmptyState icon={Star} title="Nothing to review" description="Completed orders you haven't reviewed will appear here." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {pending.map((o) => (
              <div key={o.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                  <Image src={o.serviceImage} alt={o.serviceTitle} fill sizes="64px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{o.serviceTitle}</p>
                  <p className="truncate text-xs text-muted-foreground">{o.provider.name} · {formatDate(o.scheduledDate)}</p>
                </div>
                <Button size="sm" onClick={() => openWrite(o)}>Write review</Button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-bold">Your reviews <span className="ml-1 text-muted-foreground">({reviews.length})</span></h2>
        {reviews.length === 0 ? (
          <EmptyState icon={Star} title="No reviews yet" description="Your published reviews will show up here." />
        ) : (
          <div className="space-y-3">
            {reviews.map((r) => (
              <article key={r.id} className="flex gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
                <div className="relative hidden h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-muted sm:block">
                  <Image src={r.image} alt={r.serviceTitle} fill sizes="80px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{r.serviceTitle}</p>
                      <p className="text-xs text-muted-foreground">{r.providerName} · {formatDate(r.date)} · {r.orderNumber}</p>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(r)} aria-label="Edit review"><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => setDeleting(r)} aria-label="Delete review"><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </div>
                  <Stars value={r.rating} className="mt-2" />
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{r.comment}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <Dialog open={!!target} onOpenChange={(o) => !o && setTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{target?.review ? "Edit review" : "Write a review"}</DialogTitle>
            <DialogDescription>{heading}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Your rating</Label>
              <div><StarPicker value={rating} onChange={setRating} /></div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rv-text">Your review</Label>
              <Textarea id="rv-text" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="How was the service? Was the provider on time and professional?" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTarget(null)}>Cancel</Button>
            <Button onClick={submit}>{target?.review ? "Save changes" : "Submit review"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete this review?</DialogTitle>
            <DialogDescription>This will remove your review of {deleting?.serviceTitle}. You can write a new one later.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => { persist(reviews.filter((r) => r.id !== deleting!.id)); setDeleting(null); toast.success("Review deleted"); }}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardPage>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarClock, CheckCircle2, Clock, Loader2, MapPin, Plus, ShieldCheck, Sparkles, Star, XCircle } from "lucide-react";
import { AccountPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { Skeleton } from "@/components/ui/skeleton";
import { RequestServiceDialog } from "@/components/customer/RequestServiceDialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatCurrency } from "@/data/customerData";
import { useAddresses } from "@/features/account/hooks";
import type { CustomerOfferDto, CustomerServiceRequestDto } from "@/features/service-requests/api";
import { useAcceptServiceOffer, useCancelServiceRequest, useMyServiceRequests } from "@/features/service-requests/hooks";

const STATUS_BADGE: Record<string, { label: string; variant: "default" | "secondary" | "danger" | "outline" }> = {
  OPEN: { label: "Open for offers", variant: "default" },
  ACCEPTED: { label: "Booked", variant: "secondary" },
  CANCELLED: { label: "Cancelled", variant: "outline" },
  EXPIRED: { label: "Expired", variant: "outline" },
};

export default function CustomerServiceRequestsPage() {
  const router = useRouter();
  const q = useMyServiceRequests();
  const addressesQ = useAddresses();
  const cancelReq = useCancelServiceRequest();
  const acceptOffer = useAcceptServiceOffer();

  const [postOpen, setPostOpen] = useState(false);
  const [acceptTarget, setAcceptTarget] = useState<{ req: CustomerServiceRequestDto; offer: CustomerOfferDto } | null>(null);
  const [addressId, setAddressId] = useState("");
  const [scheduledAt, setScheduledAt] = useState(() => {
    const d = new Date(Date.now() + 86_400_000);
    d.setHours(10, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [paymentMethod, setPaymentMethod] = useState<"CARD" | "BKASH" | "NAGAD" | "CASH">("CARD");
  const [notes, setNotes] = useState("");

  const items = q.data?.data ?? [];
  const addresses = addressesQ.data ?? [];

  const openAccept = (req: CustomerServiceRequestDto, offer: CustomerOfferDto) => {
    setAcceptTarget({ req, offer });
    if (!addressId && addresses[0]) setAddressId(addresses[0].id);
  };

  const submitAccept = (e: React.FormEvent) => {
    e.preventDefault();
    if (!acceptTarget) return;
    const chosenAddr = addressId || addresses[0]?.id;
    if (!chosenAddr) return;
    acceptOffer.mutate(
      {
        requestId: acceptTarget.req.id,
        offerId: acceptTarget.offer.id,
        addressId: chosenAddr,
        scheduledAt: new Date(scheduledAt).toISOString(),
        paymentMethod,
        notes: notes.trim(),
      },
      {
        onSuccess: (res) => {
          setAcceptTarget(null);
          if (res.paymentMethod === "CASH") {
            router.push(`/account/my-orders/${res.orderId}`);
          } else {
            router.push(`/checkout?order=${encodeURIComponent(res.orderId)}`);
          }
        },
      },
    );
  };

  return (
    <AccountPage>
      <PageHeader
        title="My Service Requests"
        description="Post custom service needs and compare offers from verified providers."
        actions={
          <Button
            onClick={() => setPostOpen(true)}
            className="h-10 gap-1.5 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
          >
            <Plus className="h-4 w-4" />
            New Request
          </Button>
        }
      />

      {q.isLoading ? (
        <div className="space-y-5">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-5 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2.5 flex-1">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-4 w-20" />
                    <Skeleton className="h-5 w-16 rounded-full" />
                    <Skeleton className="h-5 w-24 rounded-full" />
                  </div>
                  <Skeleton className="h-6 w-2/3" />
                  <Skeleton className="h-4 w-full max-w-xl" />
                  <div className="flex gap-4 pt-1">
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-3.5 w-28" />
                  </div>
                </div>
                <Skeleton className="h-9 w-24 rounded-lg shrink-0" />
              </div>
              <div className="border-t border-border/60 pt-4 space-y-3">
                <Skeleton className="h-3.5 w-32" />
                <div className="grid gap-3 md:grid-cols-2">
                  <Skeleton className="h-28 rounded-xl" />
                  <Skeleton className="h-28 rounded-xl" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No service requests yet"
          description="Can't find a service in the catalog? Post a request and let verified providers send you offers."
          action={<Button onClick={() => setPostOpen(true)}>Request a Service</Button>}
        />
      ) : (
        <div className="space-y-5">
          {items.map((r) => {
            const st = STATUS_BADGE[r.status] ?? { label: r.status, variant: "outline" as const };
            return (
              <div key={r.id} className="rounded-xl border border-border bg-card p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-muted-foreground">{r.number}</span>
                      <Badge variant={st.variant}>{st.label}</Badge>
                      {r.categoryName && <Badge variant="outline">{r.categoryName}</Badge>}
                      {r.urgency === "URGENT" && <Badge variant="danger">Urgent</Badge>}
                    </div>
                    <h2 className="mt-1.5 text-lg font-bold text-foreground">{r.title}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">{r.description}</p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{r.area}</span>
                      {r.budget !== null && <span>Budget: <b className="text-foreground">{formatCurrency(r.budget)}</b></span>}
                      <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />Expires {new Date(r.expiresAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {r.orderId && (
                      <Button asChild size="sm" variant="outline" className="h-9 rounded-lg px-3.5 text-xs font-semibold">
                        <Link href={`/account/my-orders/${r.orderId}`}>View Order</Link>
                      </Button>
                    )}
                    {r.status === "OPEN" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:text-destructive"
                        disabled={cancelReq.isPending}
                        onClick={() => cancelReq.mutate(r.id)}
                      >
                        <XCircle className="mr-1 h-4 w-4" />
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>

                <div className="mt-4 border-t border-border/60 pt-4">
                  <p className="mb-3 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    Provider Offers ({r.offers.length})
                  </p>
                  {r.offers.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No offers yet. Verified providers in your area can respond anytime.</p>
                  ) : (
                    <div className="grid gap-3 md:grid-cols-2">
                      {r.offers.map((o) => (
                        <div key={o.id} className="flex flex-col justify-between rounded-xl border border-border/80 bg-muted/20 p-4">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="flex items-center gap-1.5 font-semibold text-foreground">
                                  {o.providerName}
                                  {o.verified && <ShieldCheck className="h-4 w-4 text-emerald-600" />}
                                </p>
                                <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                  {o.providerRating.toFixed(1)} ({o.providerReviews}) · {o.durationMinutes} min
                                </p>
                              </div>
                              <p className="text-base font-extrabold text-primary">{formatCurrency(o.price)}</p>
                            </div>
                            <p className="mt-2 text-sm text-muted-foreground">{o.message}</p>
                          </div>
                          <div className="mt-3 flex items-center justify-between pt-2">
                            <Badge variant={o.status === "ACCEPTED" ? "default" : "outline"}>{o.status}</Badge>
                            {r.status === "OPEN" && o.status === "PENDING" && (
                              <Button size="sm" className="gap-1 rounded-xl" onClick={() => openAccept(r, o)}>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Accept & Book
                              </Button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <RequestServiceDialog open={postOpen} onOpenChange={setPostOpen} />

      <Dialog open={!!acceptTarget} onOpenChange={(v) => !v && !acceptOffer.isPending && setAcceptTarget(null)}>
        <DialogContent className="rounded-md sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Confirm & Book Offer</DialogTitle>
            <DialogDescription>
              {acceptTarget && `Book ${acceptTarget.offer.providerName} for ${formatCurrency(acceptTarget.offer.price)}`}
            </DialogDescription>
          </DialogHeader>
          {addresses.length === 0 ? (
            <div className="space-y-3 py-3 text-sm">
              <p className="text-muted-foreground">Please add a saved service address before accepting an offer.</p>
              <Button asChild><Link href="/account/addresses">Add Address</Link></Button>
            </div>
          ) : (
            <form onSubmit={submitAccept} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Service address</Label>
                <Select value={addressId || addresses[0]?.id} onValueChange={setAddressId}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {addresses.map((a) => (
                      <SelectItem key={a.id} value={a.id}>{a.label} — {a.line1}, {a.area}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="accept-date" className="flex items-center gap-1.5"><CalendarClock className="h-3.5 w-3.5" />Preferred date & time</Label>
                <Input id="accept-date" type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} required />
              </div>
              <div className="space-y-1.5">
                <Label>Payment method</Label>
                <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as typeof paymentMethod)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CARD">Card (Stripe)</SelectItem>
                    <SelectItem value="BKASH">bKash</SelectItem>
                    <SelectItem value="NAGAD">Nagad</SelectItem>
                    <SelectItem value="CASH">Cash on Service</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="accept-notes">Notes for provider (optional)</Label>
                <Textarea id="accept-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Any access or timing instructions..." />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setAcceptTarget(null)} disabled={acceptOffer.isPending}>Cancel</Button>
                <Button type="submit" disabled={acceptOffer.isPending}>
                  {acceptOffer.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Confirm Booking
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </AccountPage>
  );
}

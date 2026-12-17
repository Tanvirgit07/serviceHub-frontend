"use client";

import React, { useState } from "react";
import { Clock, Loader2, MapPin, Search, Send, Sparkles } from "lucide-react";
import { DashboardPage } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatCurrency } from "@/data/customerData";
import type { ProviderServiceRequestDto } from "@/features/service-requests/api";
import { useProviderServiceRequests, useSendServiceOffer } from "@/features/service-requests/hooks";

export default function ProviderServiceRequestsPage() {
  const [search, setSearch] = useState("");
  const [area, setArea] = useState("");
  const q = useProviderServiceRequests({ search: search.trim() || undefined, area: area.trim() || undefined });
  const sendOffer = useSendServiceOffer();

  const [target, setTarget] = useState<ProviderServiceRequestDto | null>(null);
  const [price, setPrice] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [message, setMessage] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const items = q.data?.data ?? [];

  const openOffer = (r: ProviderServiceRequestDto) => {
    setTarget(r);
    setPrice(r.myOffer ? String(r.myOffer.price) : r.budget ? String(r.budget) : "");
    setDurationMinutes(r.myOffer ? String(r.myOffer.durationMinutes) : "60");
    setMessage(r.myOffer ? r.myOffer.message : "");
    setErr(null);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    const p = Number(price);
    const d = Number(durationMinutes);
    if (!Number.isFinite(p) || p < 5) return setErr("Minimum offer price is $5.");
    if (!Number.isFinite(d) || d < 15) return setErr("Duration must be at least 15 minutes.");
    if (message.trim().length < 5) return setErr("Write a short message to the customer.");
    setErr(null);
    sendOffer.mutate(
      { requestId: target.id, price: p, durationMinutes: d, message: message.trim() },
      { onSuccess: () => setTarget(null) },
    );
  };

  return (
    <DashboardPage>
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Customer Service Requests</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Browse custom requests posted by customers who couldn&apos;t find a listed service and send your offer.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search requests by title or details..." className="pl-9" />
        </div>
        <Input value={area} onChange={(e) => setArea(e.target.value)} placeholder="Filter by area (e.g. Dhaka)" className="sm:w-56" />
      </div>

      {q.isLoading ? (
        <div className="flex items-center justify-center py-20 text-muted-foreground">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          Loading requests…
        </div>
      ) : q.isError ? (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-sm text-amber-800 dark:text-amber-300">
          {(q.error as Error)?.message || "Only verified providers can access customer service requests."}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No open customer requests"
          description="When customers post custom service requests, they will appear here for you to send an offer."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((r) => (
            <div key={r.id} className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-sm">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">{r.number}</span>
                    {r.categoryName && <Badge variant="outline">{r.categoryName}</Badge>}
                    {r.urgency === "URGENT" && <Badge variant="danger">Urgent</Badge>}
                  </div>
                  <span className="text-xs text-muted-foreground">{r.offersCount} offer{r.offersCount === 1 ? "" : "s"}</span>
                </div>
                <h2 className="mt-2 text-base font-bold text-foreground">{r.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{r.description}</p>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{r.area}</span>
                  <span>By {r.customerFirstName}</span>
                  {r.budget !== null && <span>Est. budget: <b className="text-foreground">{formatCurrency(r.budget)}</b></span>}
                  <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />Expires {new Date(r.expiresAt).toLocaleDateString()}</span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3">
                {r.myOffer ? (
                  <span className="text-xs font-semibold text-emerald-600">
                    Your offer: {formatCurrency(r.myOffer.price)} ({r.myOffer.status})
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">No offer sent yet</span>
                )}
                <Button size="sm" variant={r.myOffer ? "outline" : "default"} className="gap-1.5 rounded-xl" onClick={() => openOffer(r)}>
                  <Send className="h-3.5 w-3.5" />
                  {r.myOffer ? "Update Offer" : "Send Offer"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!target} onOpenChange={(v) => !v && !sendOffer.isPending && setTarget(null)}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle>{target?.myOffer ? "Update Your Offer" : "Send Offer"}</DialogTitle>
            <DialogDescription>{target?.title} · {target?.area}</DialogDescription>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="offer-price">Your Price (USD, min $5)</Label>
                <Input id="offer-price" type="number" min={5} step="any" value={price} onChange={(e) => { setPrice(e.target.value); setErr(null); }} placeholder="e.g. 45" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="offer-duration">Duration (minutes)</Label>
                <Input id="offer-duration" type="number" min={15} max={1440} value={durationMinutes} onChange={(e) => { setDurationMinutes(e.target.value); setErr(null); }} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="offer-msg">Message to customer</Label>
              <Textarea id="offer-msg" rows={3} value={message} onChange={(e) => { setMessage(e.target.value); setErr(null); }} placeholder="Explain what is included in your price and when you can arrive (no phone numbers or links)..." />
            </div>
            {err && <p className="text-xs font-medium text-destructive">{err}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTarget(null)} disabled={sendOffer.isPending}>Cancel</Button>
              <Button type="submit" disabled={sendOffer.isPending}>
                {sendOffer.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Send Offer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardPage>
  );
}

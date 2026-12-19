"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  MessageSquare,
  Search,
  Send,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/customer/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatCurrency } from "@/data/customerData";
import type { ProviderServiceRequestDto } from "@/features/service-requests/api";
import { useProviderServiceRequests, useSendServiceOffer } from "@/features/service-requests/hooks";
import { cn } from "@/lib/utils";

type QuickTab = "ALL" | "NOT_OFFERED" | "OFFERED" | "URGENT";

function RequestCardSkeleton() {
  return (
    <div className="flex flex-col justify-between rounded-md border border-border/80 bg-card p-5">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="h-4 w-16 animate-pulse rounded bg-muted" />
            <div className="h-5 w-20 animate-pulse rounded bg-muted" />
          </div>
          <div className="h-5 w-20 animate-pulse rounded bg-muted" />
        </div>
        <div className="mt-3 h-5 w-3/4 animate-pulse rounded bg-muted" />
        <div className="mt-2 space-y-1.5">
          <div className="h-4 w-full animate-pulse rounded bg-muted" />
          <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
        </div>
        <div className="mt-4 flex flex-wrap gap-4">
          <div className="h-3.5 w-24 animate-pulse rounded bg-muted" />
          <div className="h-3.5 w-20 animate-pulse rounded bg-muted" />
          <div className="h-3.5 w-24 animate-pulse rounded bg-muted" />
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3.5">
        <div className="h-4 w-28 animate-pulse rounded bg-muted" />
        <div className="h-8 w-24 animate-pulse rounded-md bg-muted" />
      </div>
    </div>
  );
}

export default function ProviderServiceRequestsPage() {
  const [tab, setTab] = useState<QuickTab>("ALL");
  const [search, setSearch] = useState("");
  const [area, setArea] = useState("");

  const q = useProviderServiceRequests({
    search: search.trim() || undefined,
    area: area.trim() || undefined,
  });
  const sendOffer = useSendServiceOffer();

  const [target, setTarget] = useState<ProviderServiceRequestDto | null>(null);
  const [price, setPrice] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [message, setMessage] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const items = q.data?.data ?? [];

  const counts = useMemo(() => {
    return {
      ALL: items.length,
      NOT_OFFERED: items.filter((i) => i.myOffer === null).length,
      OFFERED: items.filter((i) => i.myOffer !== null).length,
      URGENT: items.filter((i) => i.urgency === "URGENT").length,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (tab === "NOT_OFFERED") return item.myOffer === null;
      if (tab === "OFFERED") return item.myOffer !== null;
      if (tab === "URGENT") return item.urgency === "URGENT";
      return true;
    });
  }, [items, tab]);

  const hasFilters = tab !== "ALL" || search.trim() !== "" || area.trim() !== "";

  const resetFilters = () => {
    setTab("ALL");
    setSearch("");
    setArea("");
  };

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

  const TABS: { id: QuickTab; label: string; count: number }[] = [
    { id: "ALL", label: "All requests", count: counts.ALL },
    { id: "NOT_OFFERED", label: "Needs offer", count: counts.NOT_OFFERED },
    { id: "OFFERED", label: "Offer sent", count: counts.OFFERED },
    { id: "URGENT", label: "Urgent", count: counts.URGENT },
  ];

  return (
    <div className="p-6">
      <div className="space-y-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Service Requests
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Browse custom requests from customers and send your offer.
            </p>
          </div>
          {!q.isLoading && !q.isError && items.length > 0 && (
            <p className="text-xs text-muted-foreground">
              {filteredItems.length} of {items.length} request{items.length === 1 ? "" : "s"}
            </p>
          )}
        </div>

        <div className="space-y-3 rounded-md border border-border/80 bg-card p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "bg-foreground text-background"
                      : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <span>{t.label}</span>
                  <span
                    className={cn(
                      "rounded px-1.5 py-0.5 text-[11px] leading-none tabular-nums",
                      active ? "bg-background/20 text-background" : "bg-background text-muted-foreground",
                    )}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by title or details..."
                aria-label="Search requests"
                className="h-9 rounded-md border-border/80 bg-muted/30 pl-9 pr-8 text-sm focus-visible:bg-background"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="relative sm:w-56">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="Filter by area"
                aria-label="Filter by area"
                className="h-9 rounded-md border-border/80 bg-muted/30 pl-9 pr-8 text-sm focus-visible:bg-background"
              />
              {area && (
                <button
                  type="button"
                  onClick={() => setArea("")}
                  aria-label="Clear area filter"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                className="h-9 rounded-md px-3 text-xs text-muted-foreground hover:text-foreground"
              >
                Reset
              </Button>
            )}
          </div>
        </div>

        {q.isLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <RequestCardSkeleton key={i} />
            ))}
          </div>
        ) : q.isError ? (
          <div className="flex flex-col items-start justify-between gap-3 rounded-md border border-amber-500/30 bg-amber-500/10 p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />
              <p className="text-sm text-amber-800 dark:text-amber-300">
                {(q.error as Error)?.message || "Only verified providers can access customer service requests."}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => q.refetch()} className="rounded-md">
              Try again
            </Button>
          </div>
        ) : filteredItems.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title={hasFilters ? "No matching requests" : "No open customer requests"}
            description={
              hasFilters
                ? "Try clearing your search or switching tabs to see more requests."
                : "When customers post custom service requests, they will appear here for you to send an offer."
            }
            action={
              hasFilters ? (
                <Button variant="outline" size="sm" onClick={resetFilters} className="rounded-md">
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredItems.map((r) => (
              <div
                key={r.id}
                className="flex flex-col justify-between rounded-md border border-border/80 bg-card p-5 transition-colors hover:border-border"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs text-muted-foreground">{r.number}</span>
                      {r.categoryName && (
                        <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                          {r.categoryName}
                        </span>
                      )}
                      {r.urgency === "URGENT" && (
                        <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                          Urgent
                        </span>
                      )}
                    </div>
                    <div className="shrink-0 text-right">
                      {r.budget !== null ? (
                        <span className="text-sm font-bold text-foreground tabular-nums">
                          {formatCurrency(r.budget)}
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-muted-foreground">Open budget</span>
                      )}
                    </div>
                  </div>

                  <h2 className="mt-2.5 text-base font-semibold leading-snug text-foreground">{r.title}</h2>
                  <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                    {r.description}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {r.area}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <User className="h-3.5 w-3.5" />
                      {r.customerFirstName}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="h-3.5 w-3.5" />
                      {r.offersCount} offer{r.offersCount === 1 ? "" : "s"}
                    </span>
                    {r.preferredDate && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(r.preferredDate).toLocaleDateString()}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      Expires {new Date(r.expiresAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/60 pt-3.5">
                  {r.myOffer ? (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 text-xs font-medium",
                        r.myOffer.status === "REJECTED"
                          ? "text-muted-foreground"
                          : "text-emerald-600 dark:text-emerald-400",
                      )}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Offered {formatCurrency(r.myOffer.price)} · {r.myOffer.status.toLowerCase()}
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">No offer sent yet</span>
                  )}

                  <Button
                    size="sm"
                    variant={r.myOffer ? "outline" : "default"}
                    className="h-8 gap-1.5 rounded-md px-3 text-xs font-medium"
                    onClick={() => openOffer(r)}
                  >
                    <Send className="h-3.5 w-3.5" />
                    {r.myOffer ? "Update Offer" : "Send Offer"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={!!target} onOpenChange={(v) => !v && !sendOffer.isPending && setTarget(null)}>
        <DialogContent className="rounded-md sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{target?.myOffer ? "Update Your Offer" : "Send Offer"}</DialogTitle>
            <DialogDescription>
              {target?.title} · {target?.area}
            </DialogDescription>
          </DialogHeader>

          {target && (
            <div className="rounded-md border border-border/70 bg-muted/30 p-3 text-xs text-muted-foreground">
              <p className="leading-relaxed text-foreground/90">{target.description}</p>
              <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-muted-foreground">
                <span>Customer: {target.customerFirstName}</span>
                <span>
                  Est. budget: {target.budget !== null ? formatCurrency(target.budget) : "Open"}
                </span>
              </div>
            </div>
          )}

          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="offer-price">Your Price (USD, min $5)</Label>
                <Input
                  id="offer-price"
                  type="number"
                  min={5}
                  step="any"
                  value={price}
                  onChange={(e) => {
                    setPrice(e.target.value);
                    setErr(null);
                  }}
                  placeholder="e.g. 45"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="offer-duration">Duration (minutes)</Label>
                <Input
                  id="offer-duration"
                  type="number"
                  min={15}
                  max={1440}
                  value={durationMinutes}
                  onChange={(e) => {
                    setDurationMinutes(e.target.value);
                    setErr(null);
                  }}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="offer-msg">Message to customer</Label>
              <Textarea
                id="offer-msg"
                rows={3}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  setErr(null);
                }}
                placeholder="Explain what is included in your price and when you can arrive (no phone numbers or links)..."
              />
            </div>
            {err && <p className="text-xs font-medium text-destructive">{err}</p>}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                className="rounded-md"
                onClick={() => setTarget(null)}
                disabled={sendOffer.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" className="rounded-md" disabled={sendOffer.isPending}>
                {sendOffer.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {target?.myOffer ? "Update Offer" : "Send Offer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

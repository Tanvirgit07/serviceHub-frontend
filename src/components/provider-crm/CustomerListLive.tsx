"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Search, Users, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getInitials } from "@/data/customerData";
import { cn } from "@/lib/utils";
import { useCustomers } from "@/features/provider-crm/hooks";
import { SEGMENT_LABEL, type CustomerQuery, type Segment } from "@/features/provider-crm/api";
import { SegChip, day, money } from "./CustomerSheetLive";

const SEGS: ("ALL" | Segment)[] = ["ALL", "VIP", "REGULAR", "NEW", "AT_RISK", "LAPSED"];

function CustomerCardSkeleton() {
  return (
    <div className="flex items-center gap-4 rounded-md border border-border/80 bg-card p-4">
      <div className="h-11 w-11 shrink-0 animate-pulse rounded-full bg-muted" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-center gap-2">
          <div className="h-4 w-32 animate-pulse rounded bg-muted" />
          <div className="h-4 w-16 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-3.5 w-40 animate-pulse rounded bg-muted" />
      </div>
      <div className="space-y-1.5 text-right">
        <div className="ml-auto h-4 w-16 animate-pulse rounded bg-muted" />
        <div className="ml-auto h-3 w-12 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}

/** Server-side filtered list of this provider's customers. `segment` can be controlled by the parent (the CRM page). */
export default function CustomerListLive({
  onOpen,
  segment,
  onSegment,
}: {
  onOpen: (id: string) => void;
  segment?: "ALL" | Segment;
  onSegment?: (s: "ALL" | Segment) => void;
}) {
  const [inner, setInner] = useState<"ALL" | Segment>("ALL");
  const seg = segment ?? inner;
  const setSeg = (s: "ALL" | Segment) => {
    (onSegment ?? setInner)(s);
    setPage(1);
  };
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<NonNullable<CustomerQuery["sort"]>>("value");
  const [page, setPage] = useState(1);

  const q = useCustomers({
    page,
    limit: 12,
    sort,
    search: search.trim() || undefined,
    segment: seg === "ALL" ? undefined : seg,
  });

  const counts = q.data?.meta.counts;
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0;
  const items = q.data?.items ?? [];

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-md border border-border/80 bg-card p-4">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name, email or phone..."
              aria-label="Search customers"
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
          <Select
            value={sort}
            onValueChange={(v) => {
              setSort(v as typeof sort);
              setPage(1);
            }}
          >
            <SelectTrigger
              aria-label="Sort"
              className="h-9 w-full rounded-md border-border/80 bg-muted/30 text-sm lg:w-[200px]"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="value">Highest spend</SelectItem>
              <SelectItem value="orders">Most bookings</SelectItem>
              <SelectItem value="recent">Recently active</SelectItem>
              <SelectItem value="oldest">Least recently active</SelectItem>
              <SelectItem value="name">Name (A–Z)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pt-0.5">
          {SEGS.map((s) => {
            const active = seg === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setSeg(s)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-foreground text-background"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <span>{s === "ALL" ? "All" : SEGMENT_LABEL[s]}</span>
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 text-[11px] leading-none tabular-nums",
                    active ? "bg-background/20 text-background" : "bg-background text-muted-foreground",
                  )}
                >
                  {s === "ALL" ? total : counts?.[s] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {q.isLoading ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <CustomerCardSkeleton key={i} />
          ))}
        </div>
      ) : q.isError ? (
        <div className="rounded-md border border-border/80 bg-card p-8 text-center text-sm text-muted-foreground">
          Couldn&apos;t load customers.{" "}
          <button type="button" className="font-semibold text-primary hover:underline" onClick={() => q.refetch()}>
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-md border border-dashed border-border bg-card p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <Users className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-base font-semibold text-foreground">
            {total ? "No customers match" : "No customers yet"}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {total ? "Try another search or segment." : "People who book your services appear here."}
          </p>
        </div>
      ) : (
        <ul className={cn("grid gap-3 transition-opacity md:grid-cols-2", q.isFetching && "opacity-60")}>
          {items.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => onOpen(c.id)}
                className="flex w-full items-center gap-3.5 rounded-md border border-border/80 bg-card p-4 text-left transition-colors hover:border-border hover:bg-muted/20"
              >
                <Avatar className="h-11 w-11 shrink-0 border border-border/80">
                  <AvatarImage src={c.avatarUrl ?? undefined} alt={c.name} />
                  <AvatarFallback className="text-xs font-semibold">{getInitials(c.name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-foreground">{c.name}</p>
                    <SegChip s={c.segment} />
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {c.orders} booking{c.orders === 1 ? "" : "s"} · last {day(c.lastOrderAt)}
                  </p>
                  {c.tags.length > 0 && (
                    <p className="mt-1 truncate text-[11px] text-muted-foreground">
                      {c.tags.map((t) => `#${t}`).join("  ")}
                    </p>
                  )}
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold text-foreground tabular-nums">{money(c.lifetimeValue)}</p>
                  <p className="text-[11px] text-muted-foreground">lifetime</p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {q.data && q.data.meta.totalPages > 1 && (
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
            Page {q.data.meta.page} of {q.data.meta.totalPages} · {q.data.meta.total} customers
          </span>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 rounded-md"
            disabled={page >= q.data.meta.totalPages}
            onClick={() => setPage((p) => p + 1)}
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

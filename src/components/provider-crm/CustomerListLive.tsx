"use client";

import React, { useState } from "react";
import { Loader2, Search, Users, X } from "lucide-react";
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

/** Server-side filtered list of this provider's customers. `segment` can be controlled by the parent (the CRM page). */
export default function CustomerListLive({ onOpen, segment, onSegment }: { onOpen: (id: string) => void; segment?: "ALL" | Segment; onSegment?: (s: "ALL" | Segment) => void }) {
  const [inner, setInner] = useState<"ALL" | Segment>("ALL");
  const seg = segment ?? inner;
  const setSeg = (s: "ALL" | Segment) => { (onSegment ?? setInner)(s); setPage(1); };
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<NonNullable<CustomerQuery["sort"]>>("value");
  const [page, setPage] = useState(1);
  const q = useCustomers({ page, limit: 12, sort, search: search.trim() || undefined, segment: seg === "ALL" ? undefined : seg });
  const counts = q.data?.meta.counts;
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0;
  const items = q.data?.items ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search by name, e-mail or phone…" aria-label="Search customers" className="h-12 rounded-xl bg-muted/30 pl-11 pr-10 text-sm" />
          {search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted"><X className="h-4 w-4" /></button>}
        </div>
        <Select value={sort} onValueChange={(v) => { setSort(v as typeof sort); setPage(1); }}><SelectTrigger aria-label="Sort" className="h-12 w-full rounded-xl lg:w-[200px]"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="value">Highest spend</SelectItem><SelectItem value="orders">Most bookings</SelectItem><SelectItem value="recent">Recently active</SelectItem><SelectItem value="oldest">Least recently active</SelectItem><SelectItem value="name">Name (A–Z)</SelectItem></SelectContent></Select>
      </div>
      <div className="flex items-center gap-1.5 overflow-x-auto">
        {SEGS.map((s) => (
          <button key={s} type="button" onClick={() => setSeg(s)} className={cn("inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all", seg === s ? "border-primary bg-primary text-primary-foreground shadow-sm" : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground")}>
            {s === "ALL" ? "All" : SEGMENT_LABEL[s]}<span className={cn("rounded-full px-2 py-0.5 text-xs leading-none", seg === s ? "bg-primary-foreground/20" : "bg-muted")}>{s === "ALL" ? total : counts?.[s] ?? 0}</span>
          </button>))}
      </div>

      {q.isLoading ? <div className="flex items-center justify-center gap-2 rounded-3xl border border-border bg-card py-16 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading customers…</div>
        : q.isError ? <div className="rounded-3xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">Couldn&apos;t load customers. <button type="button" className="font-semibold text-primary hover:underline" onClick={() => q.refetch()}>Try again</button></div>
        : items.length === 0 ? <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground"><Users className="h-7 w-7" /></div><h3 className="mt-4 text-lg font-bold">{total ? "No customers match" : "No customers yet"}</h3><p className="mt-1 text-sm text-muted-foreground">{total ? "Try another search or segment." : "People who book your services appear here."}</p></div>
        : (
          <ul className={cn("grid gap-3 transition-opacity md:grid-cols-2", q.isFetching && "opacity-60")}>
            {items.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => onOpen(c.id)} className="flex w-full items-center gap-4 rounded-2xl border border-border/70 bg-card p-4 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                  <Avatar className="h-12 w-12 border border-border"><AvatarImage src={c.avatarUrl ?? undefined} alt={c.name} /><AvatarFallback>{getInitials(c.name)}</AvatarFallback></Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold">{c.name}</p><SegChip s={c.segment} /></div>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{c.orders} booking{c.orders === 1 ? "" : "s"} · last {day(c.lastOrderAt)}</p>
                    {c.tags.length > 0 && <p className="mt-1 truncate text-[11px] text-primary">{c.tags.map((t) => `#${t}`).join("  ")}</p>}
                  </div>
                  <div className="text-right"><p className="text-base font-extrabold">{money(c.lifetimeValue)}</p><p className="text-[11px] text-muted-foreground">lifetime</p></div>
                </button>
              </li>))}
          </ul>)}

      {q.data && q.data.meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3"><Button variant="outline" size="sm" className="rounded-xl" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button><span className="text-xs text-muted-foreground">Page {q.data.meta.page} of {q.data.meta.totalPages} · {q.data.meta.total} customers</span><Button variant="outline" size="sm" className="rounded-xl" disabled={page >= q.data.meta.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button></div>
      )}
    </div>
  );
}

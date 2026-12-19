"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronRight, Plus, Search, Ticket, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useMyTickets } from "@/features/support/hooks";
import type { TicketStatus } from "@/features/support/api";
import { TICKET_CHIP, TICKET_LABEL, day } from "./helpers";

const FILTERS: ("ALL" | TicketStatus)[] = ["ALL", "OPEN", "IN_REVIEW", "RESOLVED", "CLOSED"];

/** "My tickets": filter chips with live counts, search, paging. `basePath` = where a ticket opens (…/support or …/p_support). */
export default function TicketListLive({ basePath, onNew }: { basePath: string; onNew: () => void }) {
  const [filter, setFilter] = useState<"ALL" | TicketStatus>("ALL");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const q = useMyTickets({ page, limit: 10, status: filter === "ALL" ? undefined : filter, search: query.trim() || undefined });
  const counts = q.data?.meta.counts;
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : 0;
  const items = q.data?.items ?? [];

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder="Search tickets…" aria-label="Search tickets" className="h-11 rounded-xl bg-muted/30 pl-11 pr-10 text-sm" />
        {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted"><X className="h-4 w-4" /></button>}
      </div>
      <div className="flex items-center gap-1.5 overflow-x-auto">
        {FILTERS.map((f) => (
          <button key={f} type="button" onClick={() => { setFilter(f); setPage(1); }}
            className={cn("inline-flex shrink-0 items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors", filter === f ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900" : "border-border bg-background text-muted-foreground hover:border-slate-400 hover:text-foreground")}>
            {f === "ALL" ? "All" : TICKET_LABEL[f]}<span className={cn("rounded-full px-2 py-0.5 text-xs leading-none", filter === f ? "bg-primary-foreground/20" : "bg-muted")}>{f === "ALL" ? total : counts?.[f] ?? 0}</span>
          </button>
        ))}
      </div>

      {q.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 rounded-xl border border-border/80 bg-background p-4">
              <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
              <Skeleton className="h-6 w-20 shrink-0 rounded-full" />
            </div>
          ))}
        </div>
      ) : q.isError ? <p className="rounded-xl border border-border p-6 text-center text-sm text-muted-foreground">Couldn&apos;t load your tickets. <button type="button" className="font-semibold text-primary hover:underline" onClick={() => q.refetch()}>Try again</button></p>
        : items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-muted/20 p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-muted text-muted-foreground"><Ticket className="h-6 w-6" /></div>
            <h3 className="mt-3 text-base font-bold">{total ? "No tickets match" : "No tickets yet"}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{total ? "Try another search or filter." : "Having an issue? We're here to help."}</p>
            <Button className="mt-4 h-10 gap-2 rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900" onClick={onNew}><Plus className="h-4 w-4" />New ticket</Button>
          </div>
        ) : (
          <ul className={cn("space-y-3 transition-opacity", q.isFetching && "opacity-60")}>
            {items.map((t) => (
              <li key={t.id}>
                <Link href={`${basePath}/${t.number}`} className="group flex items-center gap-4 rounded-xl border border-border/80 bg-background p-4 transition-colors hover:border-slate-400 dark:hover:border-slate-600">
                  <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", TICKET_CHIP[t.status])}><Ticket className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-base font-semibold">{t.subject}</span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">{t.number} · {t.category}{t.order ? ` · ${t.order.number}` : ""} · updated {day(t.lastMessageAt)}{!t.awaitingStaff && t.status !== "CLOSED" && t.status !== "RESOLVED" ? " · support replied" : ""}</span>
                  </span>
                  <span className={cn("hidden shrink-0 rounded-full px-3 py-1 text-xs font-bold sm:inline-flex", TICKET_CHIP[t.status])}>{TICKET_LABEL[t.status]}</span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      {q.data && q.data.meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" className="rounded-xl" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
          <span className="text-xs text-muted-foreground">Page {q.data.meta.page} of {q.data.meta.totalPages}</span>
          <Button variant="outline" size="sm" className="rounded-xl" disabled={page >= q.data.meta.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </div>
      )}
    </div>
  );
}

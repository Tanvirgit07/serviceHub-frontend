"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Receipt, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DashboardPage } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { FilterPills } from "@/components/provider-fin/ui";
import { useProviderTransactions } from "@/features/provider-payments/hooks";
import type { TxnQuery, TxnType } from "@/features/provider-payments/api";
import { Notice, PageError, Skel, TXN_HELP, TXN_LABEL, TXN_TONE, fmtDate, money } from "@/features/provider-payments/shared";
import { cn } from "@/lib/utils";

const LIMIT = 12;
const KIND_OF: Record<TxnType, string> = { earning: "PAYMENT", release: "EARNING_RELEASE", cash_commission: "CASH_SETTLEMENT", refund: "REFUND", payout: "PAYOUT" };
type Bucket = "" | "pending" | "available";
const trigger = "h-12 rounded-xl text-sm";

export default function TransactionsLive() {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [type, setType] = useState<"ALL" | TxnType>("ALL");
  const [direction, setDirection] = useState("ALL");
  const [bucket, setBucket] = useState<Bucket>("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [page, setPage] = useState(1);

  useEffect(() => { const t = setTimeout(() => { setDebounced(search.trim()); setPage(1); }, 350); return () => clearTimeout(t); }, [search]);

  const badRange = !!from && !!to && from > to;
  const query: TxnQuery = {
    page, limit: LIMIT, sort, search: debounced, bucket, from: badRange ? "" : from, to: badRange ? "" : to,
    kind: type === "ALL" ? "" : KIND_OF[type], direction: direction === "ALL" ? "" : direction,
  };
  const q = useProviderTransactions(query);
  const items = q.data?.items ?? [];
  const meta = q.data?.meta;
  const hasFilters = !!debounced || type !== "ALL" || direction !== "ALL" || !!bucket || !!from || !!to;
  const reset = () => { setSearch(""); setType("ALL"); setDirection("ALL"); setBucket(""); setFrom(""); setTo(""); setPage(1); };
  const pick = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };

  return (
    <DashboardPage>
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Transactions</h1>
        <p className="mt-1 text-sm text-muted-foreground">Every earning, commission, refund and payout that changed your balance.</p>
      </div>

      <Notice title="Reading this list">
        Green amounts add to your balance, red amounts take money off it. Money from an online payment first sits in <b>Pending</b> and moves to <b>Available</b> once the job is completed.
      </Notice>

      <div className="space-y-4 rounded-3xl border border-border/70 bg-card p-4 shadow-2xs sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} maxLength={100} placeholder="Search by order number or description..." aria-label="Search transactions" className="h-12 rounded-xl bg-muted/30 pl-11 pr-11 text-sm" />
            {search && (
              <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"><X className="h-4 w-4" /></button>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            <Select value={type} onValueChange={pick((v: string) => setType(v as typeof type))}>
              <SelectTrigger aria-label="Transaction type" className={cn(trigger, "w-[180px]")}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All types</SelectItem>
                {(Object.keys(TXN_LABEL) as TxnType[]).map((t) => <SelectItem key={t} value={t}>{TXN_LABEL[t]}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={direction} onValueChange={pick(setDirection)}>
              <SelectTrigger aria-label="Money in or out" className={cn(trigger, "w-[160px]")}><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="ALL">In and out</SelectItem><SelectItem value="CREDIT">Money in</SelectItem><SelectItem value="DEBIT">Money out</SelectItem></SelectContent>
            </Select>
            <Select value={sort} onValueChange={pick((v: string) => setSort(v as typeof sort))}>
              <SelectTrigger aria-label="Sort" className={cn(trigger, "w-[150px]")}><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="newest">Newest first</SelectItem><SelectItem value="oldest">Oldest first</SelectItem></SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs font-semibold text-muted-foreground">From
            <Input type="date" value={from} max={to || undefined} onChange={(e) => { setFrom(e.target.value); setPage(1); }} className="mt-1 h-11 w-[170px] rounded-xl text-sm" /></label>
          <label className="text-xs font-semibold text-muted-foreground">To
            <Input type="date" value={to} min={from || undefined} onChange={(e) => { setTo(e.target.value); setPage(1); }} className="mt-1 h-11 w-[170px] rounded-xl text-sm" /></label>
          {badRange && <p className="pb-3 text-xs text-destructive">The start date must be before the end date.</p>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <FilterPills value={bucket} onChange={pick(setBucket)} items={[{ value: "", label: "All" }, { value: "pending", label: "Pending" }, { value: "available", label: "Available" }]} />
          <p className="text-sm text-muted-foreground">
            {meta ? <>Showing <span className="font-bold text-foreground">{items.length}</span> of {meta.total}</> : null}
            {hasFilters && <button type="button" onClick={reset} className="ml-3 inline-flex items-center gap-1 font-semibold text-primary hover:underline"><X className="h-3.5 w-3.5" />Clear filters</button>}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
        {q.isError && !q.data ? (
          <PageError message={q.error?.message} onRetry={() => q.refetch()} />
        ) : q.isLoading ? (
          <div className="space-y-3 p-6">{Array.from({ length: 6 }).map((_, i) => <Skel key={i} className="h-12" />)}</div>
        ) : items.length === 0 ? (
          <div className="p-8"><EmptyState icon={Receipt} title={hasFilters ? "No transactions found" : "No transactions yet"} description={hasFilters ? "Try changing the filters or search term." : "Your earnings, commissions and payouts will show up here."} /></div>
        ) : (
          <div className={cn("overflow-x-auto transition-opacity", q.isFetching && "opacity-60")}>
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-6 py-4 font-semibold">Date</th><th className="px-4 py-4 font-semibold">Type</th><th className="px-4 py-4 font-semibold">Details</th>
                  <th className="px-4 py-4 font-semibold">Balance</th><th className="px-6 py-4 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody>
                {items.map((t) => (
                  <tr key={t.id} className="border-b border-border/50 transition-colors last:border-0 hover:bg-muted/30">
                    <td className="whitespace-nowrap px-6 py-4 text-muted-foreground">{fmtDate(t.createdAt)}</td>
                    <td className="px-4 py-4"><span title={TXN_HELP[t.type]} className={cn("inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold", TXN_TONE[t.type])}>{TXN_LABEL[t.type] ?? t.type}</span></td>
                    <td className="max-w-[320px] px-4 py-4">
                      <p className="truncate text-foreground">{t.description}</p>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {t.order ? <Link href={`/provider/p_orders/${t.order.id}`} className="font-semibold text-primary hover:underline">Order #{t.order.number.replace(/^ORD-/, "")}</Link> : null}
                        {t.order?.service ? ` · ${t.order.service}` : ""}{t.payoutNumber ? `Payout ${t.payoutNumber}` : ""}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-xs text-muted-foreground">{t.bucket === "pending" ? "Pending" : "Available"}</td>
                    <td className={cn("whitespace-nowrap px-6 py-4 text-right text-base font-bold", t.amount >= 0 ? "text-emerald-600" : "text-rose-600")}>
                      {t.amount >= 0 ? "+" : "−"}{money(Math.abs(t.amount))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {meta && items.length > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-border/60 bg-muted/20 px-6 py-4 text-sm text-muted-foreground sm:flex-row">
            <span>{(meta.page - 1) * meta.limit + 1}–{(meta.page - 1) * meta.limit + items.length} of {meta.total}</span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl" disabled={meta.page <= 1 || q.isFetching} onClick={() => setPage(meta.page - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></Button>
              <span className="px-3 font-semibold text-foreground">{meta.page} / {meta.totalPages}</span>
              <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl" disabled={meta.page >= meta.totalPages || q.isFetching} onClick={() => setPage(meta.page + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></Button>
            </div>
          </div>
        )}
      </div>
    </DashboardPage>
  );
}

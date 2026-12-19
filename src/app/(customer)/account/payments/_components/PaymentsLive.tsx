"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CreditCard, RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { AccountPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { formatCurrency } from "@/data/customerData";
import { PAYMENT_LABEL, PAYMENT_METHODS } from "@/features/orders/adapter";
import type { PaymentSort, PaymentStatus } from "@/features/payments/api";
import { PAYMENT_STATUS_LABEL, paidWithText } from "@/features/payments/adapter";
import { useMyPayments, useMyRefunds } from "@/features/payments/hooks";
import { cn } from "@/lib/utils";
import { ErrorBox, ListSkeleton, Pager, useDebounced } from "../../_components/live/OrderBits";
import { PaymentStatusBadge, RefundList, fmtDateTime } from "../../_components/live/PaymentBits";

const STATUSES: ("ALL" | PaymentStatus)[] = ["ALL", "PAID", "PENDING", "FAILED", "PARTIALLY_REFUNDED", "REFUNDED"];
const SORTS: { v: PaymentSort; label: string }[] = [
  { v: "newest", label: "Newest first" }, { v: "oldest", label: "Oldest first" }, { v: "amount_desc", label: "Amount: high to low" }, { v: "amount_asc", label: "Amount: low to high" },
];
const LIMIT = 10;

function Tile({ label, value, hint, loading }: { label: string; value: string; hint?: string; loading: boolean }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      {loading ? <Skeleton className="mt-2 h-7 w-24" /> : <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>}
      {hint && <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

export default function PaymentsLive() {
  const [view, setView] = useState<"payments" | "refunds">("payments");
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("ALL");
  const [method, setMethod] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<PaymentSort>("newest");
  const [page, setPage] = useState(1);
  const [rPage, setRPage] = useState(1);
  const search = useDebounced(q.trim());
  useEffect(() => setPage(1), [status, method, from, to, search, sort]);

  const badRange = !!from && !!to && from > to;
  const query = useMyPayments({ page, limit: LIMIT, sort, search: search || undefined, status: status === "ALL" ? undefined : status, method: method || undefined, from: from || undefined, to: to || undefined }, !badRange && view === "payments");
  // Tiles + tab counts come from meta of the unfiltered-by-status query; reuse the current one (counts ignore status).
  const meta = query.data?.meta;
  const refunds = useMyRefunds(rPage, view === "refunds");
  const list = query.data?.items ?? [];
  const total = meta ? Object.values(meta.counts).reduce((s, n) => s + n, 0) : null;
  const filtered = !!(search || status !== "ALL" || method || from || to);

  return (
    <AccountPage>
      <PageHeader title="Payments" description="Every payment you've made, your receipts and refund requests." />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label="Total paid" value={formatCurrency(meta?.totals.collected ?? 0)} loading={!meta} hint="Successful payments" />
        <Tile label="Refunded" value={formatCurrency(meta?.totals.refunded ?? 0)} loading={!meta} />
        <Tile label="Pending" value={String(meta?.counts.PENDING ?? 0)} loading={!meta} hint="Waiting for confirmation" />
        <Tile label="Failed" value={String(meta?.counts.FAILED ?? 0)} loading={!meta} hint="Not charged" />
      </div>

      <div className="flex gap-1 self-start rounded-xl border border-border bg-card p-1 w-fit">
        {(["payments", "refunds"] as const).map((v) => (
          <button key={v} onClick={() => setView(v)} className={cn("rounded-lg px-4 py-1.5 text-xs font-semibold capitalize transition-colors", view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{v}</button>
        ))}
      </div>

      {view === "payments" ? (
        <>
          <div className="flex flex-col gap-3">
            <div className="flex gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1">
              {STATUSES.map((s) => (
                <button key={s} onClick={() => setStatus(s)} className={cn("flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors", status === s ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
                  {s === "ALL" ? "All" : PAYMENT_STATUS_LABEL[s]}
                  <span className={cn("rounded-full px-1.5 text-[10px]", status === s ? "bg-primary-foreground/20" : "bg-muted")}>{meta ? (s === "ALL" ? total : meta.counts[s]) : "–"}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-2.5 lg:flex-row lg:flex-wrap lg:items-center">
              <div className="relative w-full lg:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search payment, receipt, order, service" className="h-10 pl-9" />
              </div>
              <Select value={method || "ALL"} onValueChange={(v) => setMethod(v === "ALL" ? "" : v)}>
                <SelectTrigger className="h-10 w-full bg-background lg:w-44" aria-label="Filter by method">
                  <SelectValue placeholder="All methods" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All methods</SelectItem>
                  {PAYMENT_METHODS.map((m) => (
                    <SelectItem key={m} value={m}>{PAYMENT_LABEL[m]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <span className="w-8 shrink-0 lg:w-auto">From</span>
                <Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="h-10 w-full lg:w-auto" />
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <span className="w-8 shrink-0 lg:w-auto">To</span>
                <Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="h-10 w-full lg:w-auto" />
              </label>
              <Select value={sort} onValueChange={(v) => setSort(v as PaymentSort)}>
                <SelectTrigger className="h-10 w-full bg-background lg:w-48" aria-label="Sort payments">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SORTS.map((s) => (
                    <SelectItem key={s.v} value={s.v}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {filtered && <Button variant="ghost" size="sm" className="h-10 self-start px-3 lg:self-center" onClick={() => { setQ(""); setStatus("ALL"); setMethod(""); setFrom(""); setTo(""); }}>Clear filters</Button>}
            </div>
            {badRange && <p role="alert" className="text-xs font-medium text-destructive">The start date must be before the end date.</p>}
          </div>

          {query.isLoading ? <ListSkeleton /> : query.isError ? (
            <ErrorBox message={query.error.message} onRetry={() => query.refetch()} retrying={query.isFetching} />
          ) : list.length === 0 ? (
            <EmptyState icon={CreditCard} title={filtered ? "No payments match" : "No payments yet"} description={filtered ? "Try another filter or search." : "When you pay for an order, it will show up here."} action={<Button asChild><Link href="/account/my-orders">Go to my orders</Link></Button>} />
          ) : (
            <div className={cn("space-y-4 transition-opacity", query.isFetching && "opacity-60")}>
              <div className="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                    <tr>{["Payment", "Service", "Method", "Date", "Amount", "Status", ""].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {list.map((p) => (
                      <tr key={p.id} className="transition-colors hover:bg-muted/30">
                        <td className="px-4 py-3 text-xs"><span className="font-semibold">{p.number}</span><br /><span className="text-muted-foreground">{p.receiptNo ?? p.order.number}</span></td>
                        <td className="px-4 py-3"><span className="line-clamp-1 max-w-[220px] font-medium">{p.service.title}</span><span className="text-xs text-muted-foreground">{p.provider.name}</span></td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">{paidWithText(p)}</td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">{fmtDateTime(p.paidAt ?? p.createdAt)}</td>
                        <td className="px-4 py-3 font-semibold tabular-nums">{formatCurrency(p.amount)}{p.refundedAmount > 0 && <span className="block text-[10px] font-medium text-muted-foreground">−{formatCurrency(p.refundedAmount)} refunded</span>}</td>
                        <td className="px-4 py-3"><PaymentStatusBadge status={p.status} /></td>
                        <td className="px-4 py-3"><div className="flex justify-end"><Button asChild size="sm" variant="outline"><Link href={`/account/payments/${p.id}`}>Details</Link></Button></div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="space-y-3 md:hidden">
                {list.map((p) => (
                  <Link key={p.id} href={`/account/payments/${p.id}`} className="block rounded-xl border border-border bg-card p-4">
                    <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="line-clamp-2 text-sm font-semibold">{p.service.title}</p><p className="text-[11px] text-muted-foreground">{p.number} · {PAYMENT_LABEL[p.method]}</p><p className="text-[11px] text-muted-foreground">{fmtDateTime(p.paidAt ?? p.createdAt)}</p></div><span className="text-sm font-bold tabular-nums">{formatCurrency(p.amount)}</span></div>
                    <div className="mt-2"><PaymentStatusBadge status={p.status} /></div>
                  </Link>
                ))}
              </div>
              <Pager page={meta!.page} totalPages={meta!.totalPages} onPage={setPage} disabled={query.isFetching} />
            </div>
          )}
        </>
      ) : refunds.isLoading ? <ListSkeleton rows={3} /> : refunds.isError ? (
        <ErrorBox message={refunds.error.message} onRetry={() => refunds.refetch()} retrying={refunds.isFetching} />
      ) : (refunds.data?.items.length ?? 0) === 0 ? (
        <EmptyState icon={RotateCcw} title="No refund requests" description="If you cancel a paid order, a refund request is opened automatically. You can also request one from a paid payment." />
      ) : (
        <div className={cn("space-y-3 transition-opacity", refunds.isFetching && "opacity-60")}>
          {refunds.data!.items.map((r) => (
            <div key={r.id}>
              <RefundList refunds={[r]} />
              <Link href={`/account/payments/${r.paymentId}`} className="mt-1 inline-block pl-1 text-xs font-semibold text-primary hover:underline">View payment</Link>
            </div>
          ))}
          <Pager page={refunds.data!.meta.page} totalPages={refunds.data!.meta.totalPages} onPage={setRPage} disabled={refunds.isFetching} />
        </div>
      )}
    </AccountPage>
  );
}

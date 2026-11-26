"use client";

import React, { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, Download, Percent, Receipt, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DashboardPage } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { FilterPills, StatTile, StatusChip } from "@/components/provider-fin/ui";
import { TXN_TYPE_LABEL, useFinance, type Txn, type TxnStatus, type TxnType } from "@/data/provider/financeData";
import { REF_DATE, addDays } from "@/data/provider/shared";
import { formatCurrency, formatDate } from "@/data/customerData";
import { cn } from "@/lib/utils";

const PAGE = 12;
const RANGES = [
  { value: "all", label: "All time", days: 0 },
  { value: "7", label: "Last 7 days", days: 7 },
  { value: "30", label: "Last 30 days", days: 30 },
  { value: "90", label: "Last 90 days", days: 90 },
];
const STATUS_TONE: Record<TxnStatus, "success" | "warning" | "danger"> = { COMPLETED: "success", PENDING: "warning", FAILED: "danger" };
const TYPE_TONE: Record<TxnType, string> = {
  ORDER_PAYMENT: "bg-emerald-500/10 text-emerald-600",
  PLATFORM_FEE: "bg-amber-500/10 text-amber-600",
  REFUND: "bg-rose-500/10 text-rose-600",
  PAYOUT: "bg-blue-500/10 text-blue-600",
  ADJUSTMENT: "bg-primary/10 text-primary",
};

export default function Transactions() {
  const { txns, ready } = useFinance();
  const [q, setQ] = useState("");
  const [type, setType] = useState<"ALL" | TxnType>("ALL");
  const [status, setStatus] = useState<"ALL" | TxnStatus>("ALL");
  const [range, setRange] = useState("all");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const days = RANGES.find((r) => r.value === range)?.days ?? 0;
    const from = days ? addDays(REF_DATE, -days) : "";
    const needle = q.trim().toLowerCase();
    return txns.filter((t) =>
      (type === "ALL" || t.type === type) && (status === "ALL" || t.status === status) && (!from || t.date >= from) &&
      (!needle || t.reference.toLowerCase().includes(needle) || t.description.toLowerCase().includes(needle))
    );
  }, [txns, q, type, status, range]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const cur = Math.min(page, pages);
  const rows = filtered.slice((cur - 1) * PAGE, cur * PAGE);

  const money = (pred: (t: Txn) => boolean) => filtered.filter((t) => t.status !== "FAILED" && pred(t)).reduce((s, t) => s + t.amount, 0);
  const incoming = money((t) => t.type === "ORDER_PAYMENT" || (t.type === "ADJUSTMENT" && t.amount > 0));
  const fees = Math.abs(money((t) => t.type === "PLATFORM_FEE"));
  const outgoing = Math.abs(money((t) => t.type === "PAYOUT" || t.type === "REFUND"));

  const statusCount = (s: "ALL" | TxnStatus) => txns.filter((t) => s === "ALL" || t.status === s).length;
  const hasFilters = q !== "" || type !== "ALL" || status !== "ALL" || range !== "all";
  const reset = () => { setQ(""); setType("ALL"); setStatus("ALL"); setRange("all"); setPage(1); };

  const exportCsv = () => {
    const header = ["Date", "Type", "Reference", "Description", "Amount", "Balance", "Status"];
    const lines = filtered.map((t) => [t.date, TXN_TYPE_LABEL[t.type], t.reference, `"${t.description.replace(/"/g, '""')}"`, t.amount.toFixed(2), t.balance.toFixed(2), t.status].join(","));
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `servicehub-transactions-${REF_DATE}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} transactions`);
  };

  const trigger = "h-12 rounded-xl text-sm";

  return (
    <DashboardPage>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Transactions</h1>
          <p className="mt-1 text-sm text-muted-foreground">Every payment, fee, refund and payout on your account.</p>
        </div>
        <Button className="h-11 gap-2 rounded-xl px-5 text-sm font-semibold shadow-sm" onClick={exportCsv} disabled={!filtered.length}><Download className="h-4 w-4" />Export CSV</Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label="Money in" value={formatCurrency(incoming)} hint="Order payments & credits" icon={ArrowDownLeft} tone="emerald" />
        <StatTile label="Platform fees" value={formatCurrency(fees)} hint="10% commission" icon={Percent} tone="amber" />
        <StatTile label="Money out" value={formatCurrency(outgoing)} hint="Payouts & refunds" icon={ArrowUpRight} tone="blue" />
      </div>

      {/* Toolbar */}
      <div className="space-y-4 rounded-3xl border border-border/70 bg-card p-4 shadow-2xs sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search reference or description..." aria-label="Search transactions" className="h-12 rounded-xl bg-muted/30 pl-11 pr-11 text-sm" />
            {q && (
              <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"><X className="h-4 w-4" /></button>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            <Select value={type} onValueChange={(v) => { setType(v as typeof type); setPage(1); }}>
              <SelectTrigger aria-label="Transaction type" className={cn(trigger, "w-[170px]")}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All types</SelectItem>
                {(Object.keys(TXN_TYPE_LABEL) as TxnType[]).map((t) => <SelectItem key={t} value={t}>{TXN_TYPE_LABEL[t]}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={range} onValueChange={(v) => { setRange(v); setPage(1); }}>
              <SelectTrigger aria-label="Date range" className={cn(trigger, "w-[170px]")}><SelectValue /></SelectTrigger>
              <SelectContent>{RANGES.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <FilterPills value={status} onChange={(v) => { setStatus(v); setPage(1); }}
            items={[{ value: "ALL", label: "All", count: statusCount("ALL") }, { value: "COMPLETED", label: "Completed", count: statusCount("COMPLETED") }, { value: "PENDING", label: "Pending", count: statusCount("PENDING") }, { value: "FAILED", label: "Failed", count: statusCount("FAILED") }]} />
          <p className="text-sm text-muted-foreground">
            Showing <span className="font-bold text-foreground">{filtered.length}</span> of {txns.length}
            {hasFilters && <button type="button" onClick={reset} className="ml-3 inline-flex items-center gap-1 font-semibold text-primary hover:underline"><X className="h-3.5 w-3.5" />Clear filters</button>}
          </p>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
        {ready && rows.length === 0 ? (
          <div className="p-8"><EmptyState icon={Receipt} title="No transactions found" description="Try changing the filters or search term." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-6 py-4 font-semibold">Date</th><th className="px-4 py-4 font-semibold">Type</th><th className="px-4 py-4 font-semibold">Reference</th>
                  <th className="px-4 py-4 font-semibold">Description</th><th className="px-4 py-4 text-right font-semibold">Amount</th>
                  <th className="px-4 py-4 text-right font-semibold">Balance</th><th className="px-6 py-4 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id} className="border-b border-border/50 transition-colors last:border-0 hover:bg-muted/30">
                    <td className="whitespace-nowrap px-6 py-4 text-sm text-muted-foreground">{formatDate(t.date)}</td>
                    <td className="px-4 py-4"><span className={cn("inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold", TYPE_TONE[t.type])}>{TXN_TYPE_LABEL[t.type]}</span></td>
                    <td className="whitespace-nowrap px-4 py-4 font-mono text-xs text-foreground/80">{t.reference}</td>
                    <td className="max-w-[280px] truncate px-4 py-4 text-sm text-foreground">{t.description}</td>
                    <td className={cn("whitespace-nowrap px-4 py-4 text-right text-base font-bold", t.amount >= 0 ? "text-emerald-600" : "text-rose-600")}>
                      {t.amount >= 0 ? "+" : "−"}{formatCurrency(Math.abs(t.amount))}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right text-sm text-muted-foreground">{formatCurrency(t.balance)}</td>
                    <td className="px-6 py-4 text-right"><div className="flex justify-end"><StatusChip tone={STATUS_TONE[t.status]}>{t.status.charAt(0) + t.status.slice(1).toLowerCase()}</StatusChip></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col items-center justify-between gap-3 border-t border-border/60 bg-muted/20 px-6 py-4 text-sm text-muted-foreground sm:flex-row">
          <span>{filtered.length ? `Showing ${(cur - 1) * PAGE + 1}–${Math.min(cur * PAGE, filtered.length)} of ${filtered.length}` : "0 results"}</span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl" disabled={cur <= 1} onClick={() => setPage(cur - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></Button>
            <span className="px-3 font-semibold text-foreground">{cur} / {pages}</span>
            <Button variant="outline" size="icon" className="h-10 w-10 rounded-xl" disabled={cur >= pages} onClick={() => setPage(cur + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
      </div>
    </DashboardPage>
  );
}

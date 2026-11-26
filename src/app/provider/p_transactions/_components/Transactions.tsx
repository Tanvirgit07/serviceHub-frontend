"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Receipt, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { StatCard } from "@/components/customer/StatCard";
import { ArrowDownLeft, ArrowUpRight, Percent } from "lucide-react";
import { TXN_TYPE_LABEL, useFinance, type Txn, type TxnStatus, type TxnType } from "@/data/provider/financeData";
import { REF_DATE, addDays } from "@/data/provider/shared";
import { formatCurrency, formatDate } from "@/data/customerData";

const PAGE = 12;
const RANGES = [
  { value: "all", label: "All time", days: 0 },
  { value: "7", label: "Last 7 days", days: 7 },
  { value: "30", label: "Last 30 days", days: 30 },
  { value: "90", label: "Last 90 days", days: 90 },
];
const STATUS_VARIANT: Record<TxnStatus, "success" | "warning" | "danger"> = { COMPLETED: "success", PENDING: "warning", FAILED: "danger" };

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

  const sel = "h-9 rounded-xl border border-input bg-card px-3 text-xs font-medium outline-none focus:ring-2 focus:ring-ring/40";

  return (
    <DashboardPage>
      <PageHeader title="Transactions" description="Every payment, fee, refund and payout on your account."
        actions={<Button variant="outline" className="gap-2 rounded-xl" onClick={exportCsv} disabled={!filtered.length}><Download className="h-4 w-4" />Export CSV</Button>} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Money in" value={formatCurrency(incoming)} hint="Order payments & credits" icon={ArrowDownLeft} tone="emerald" />
        <StatCard label="Platform fees" value={formatCurrency(fees)} hint="10% commission" icon={Percent} tone="amber" />
        <StatCard label="Money out" value={formatCurrency(outgoing)} hint="Payouts & refunds" icon={ArrowUpRight} tone="blue" />
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex flex-col gap-3 border-b border-border/70 p-4 lg:flex-row lg:items-center">
          <div className="relative w-full lg:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search reference or description" className="h-9 rounded-xl pl-9 text-xs" />
          </div>
          <div className="flex flex-wrap gap-2">
            <select aria-label="Type" className={sel} value={type} onChange={(e) => { setType(e.target.value as typeof type); setPage(1); }}>
              <option value="ALL">All types</option>
              {(Object.keys(TXN_TYPE_LABEL) as TxnType[]).map((t) => <option key={t} value={t}>{TXN_TYPE_LABEL[t]}</option>)}
            </select>
            <select aria-label="Status" className={sel} value={status} onChange={(e) => { setStatus(e.target.value as typeof status); setPage(1); }}>
              <option value="ALL">All statuses</option><option value="COMPLETED">Completed</option><option value="PENDING">Pending</option><option value="FAILED">Failed</option>
            </select>
            <select aria-label="Date range" className={sel} value={range} onChange={(e) => { setRange(e.target.value); setPage(1); }}>
              {RANGES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>
        </div>

        {ready && rows.length === 0 ? (
          <div className="p-6"><EmptyState icon={Receipt} title="No transactions found" description="Try changing the filters or search term." /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-border/70 bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-3 font-semibold">Date</th><th className="px-4 py-3 font-semibold">Type</th><th className="px-4 py-3 font-semibold">Reference</th>
                  <th className="px-4 py-3 font-semibold">Description</th><th className="px-4 py-3 text-right font-semibold">Amount</th>
                  <th className="px-4 py-3 text-right font-semibold">Balance</th><th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id} className="border-b border-border/50 last:border-0 hover:bg-muted/20">
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">{formatDate(t.date)}</td>
                    <td className="px-4 py-3"><Badge variant="secondary">{TXN_TYPE_LABEL[t.type]}</Badge></td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{t.reference}</td>
                    <td className="max-w-[260px] truncate px-4 py-3 text-xs">{t.description}</td>
                    <td className={`whitespace-nowrap px-4 py-3 text-right text-sm font-bold ${t.amount >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                      {t.amount >= 0 ? "+" : "−"}{formatCurrency(Math.abs(t.amount))}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-xs text-muted-foreground">{formatCurrency(t.balance)}</td>
                    <td className="px-4 py-3"><Badge variant={STATUS_VARIANT[t.status]}>{t.status.charAt(0) + t.status.slice(1).toLowerCase()}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col items-center justify-between gap-2 border-t border-border/70 px-4 py-3 text-xs text-muted-foreground sm:flex-row">
          <span>{filtered.length ? `Showing ${(cur - 1) * PAGE + 1}–${Math.min(cur * PAGE, filtered.length)} of ${filtered.length}` : "0 results"}</span>
          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="icon" className="h-8 w-8" disabled={cur <= 1} onClick={() => setPage(cur - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></Button>
            <span className="px-2 font-medium text-foreground">{cur} / {pages}</span>
            <Button variant="outline" size="icon" className="h-8 w-8" disabled={cur >= pages} onClick={() => setPage(cur + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></Button>
          </div>
        </div>
      </div>
    </DashboardPage>
  );
}

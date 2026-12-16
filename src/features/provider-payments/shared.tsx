"use client";

import React from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/currency";
import type { PayoutStatus, TxnType } from "./api";

export const money = (n: number) => formatMoney(n, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
export const fmtDateTime = (iso: string) => new Date(iso).toLocaleString("en-US", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
/** "2026-11" -> "Nov" (short) / "Nov 2026" (long), no timezone shifting. */
export function monthLabel(ym: string, long = false) {
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", long ? { month: "long", year: "numeric" } : { month: "short" });
}

export const TXN_LABEL: Record<TxnType, string> = {
  earning: "Earning", release: "Earning released", cash_commission: "Cash commission", refund: "Refund", payout: "Payout",
};
export const TXN_HELP: Record<TxnType, string> = {
  earning: "Your share of an online payment (after commission), held until the job is completed.",
  release: "The job was completed, so this money is now yours to withdraw.",
  cash_commission: "Platform commission for a job you were paid for in cash. It is deducted from your next earnings.",
  refund: "A customer was refunded, so this amount was taken back.",
  payout: "Money sent (or reserved to be sent) to your payout method.",
};
export const TXN_TONE: Record<TxnType, string> = {
  earning: "bg-emerald-500/10 text-emerald-600", release: "bg-emerald-500/10 text-emerald-600", cash_commission: "bg-amber-500/10 text-amber-600",
  refund: "bg-rose-500/10 text-rose-600", payout: "bg-blue-500/10 text-blue-600",
};
export const PAYOUT_STATUS: Record<PayoutStatus, { label: string; tone: "warning" | "info" | "success" | "danger"; help: string }> = {
  REQUESTED: { label: "Waiting for approval", tone: "warning", help: "We are reviewing your request." },
  APPROVED: { label: "Approved", tone: "info", help: "Approved. The money will be sent soon." },
  PROCESSING: { label: "Processing", tone: "info", help: "The transfer is on its way." },
  PAID: { label: "Paid", tone: "success", help: "The money has been sent." },
  REJECTED: { label: "Rejected", tone: "danger", help: "This request was not approved. The money is back in your balance." },
};

export function PageError({ message, onRetry }: { message?: string; onRetry: () => void }) {
  return (
    <div className="mx-auto max-w-md space-y-4 py-20 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive"><AlertCircle className="h-7 w-7" /></div>
      <h2 className="text-lg font-bold text-foreground">We could not load this page</h2>
      <p className="text-sm text-muted-foreground">{message || "Please check your internet connection and try again."}</p>
      <Button onClick={onRetry} className="h-11 rounded-xl px-6">Try again</Button>
    </div>
  );
}

export function Skel({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-2xl bg-muted/70", className)} />;
}

/** Soft information box (used for the plain-language money explanations). */
export function Notice({ tone = "info", title, children }: { tone?: "info" | "warning"; title?: string; children: React.ReactNode }) {
  return (
    <div role={tone === "warning" ? "alert" : "note"} className={cn("rounded-2xl border p-4 text-sm", tone === "warning" ? "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300" : "border-primary/20 bg-primary/5 text-muted-foreground")}>
      {title && <p className="mb-1 font-semibold text-foreground">{title}</p>}
      {children}
    </div>
  );
}

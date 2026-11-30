"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, DollarSign, History, Loader2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatCard } from "@/components/customer/StatCard";
import { EmptyState } from "@/components/customer/EmptyState";
import { Field } from "@/components/provider/FormBits";
import { businessApi, type ApiStaffPayroll } from "@/features/business/api";
import { businessKeys, useStaffMutations } from "@/features/business/hooks";
import { formatPayTerms, roleLabel } from "@/features/staff/api";

export default function PayrollTab() {
  const payrollQ = useQuery({
    queryKey: businessKeys.payroll,
    queryFn: businessApi.payrollSummary,
    retry: 1,
  });
  const mut = useStaffMutations();

  const [paying, setPaying] = useState<ApiStaffPayroll | null>(null);
  const [payMode, setPayMode] = useState<"SETTLE_EARNINGS" | "SALARY" | "BONUS">("SALARY");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [ledgerTarget, setLedgerTarget] = useState<ApiStaffPayroll | null>(null);

  const ledgerQ = useQuery({
    queryKey: ["business", "staff-ledger", ledgerTarget?.id],
    queryFn: () => businessApi.staffLedger(ledgerTarget!.id),
    enabled: !!ledgerTarget,
  });

  const rows = payrollQ.data ?? [];
  const totalUnpaid = rows.reduce((s, r) => s + r.unpaidAmount, 0);
  const totalPaid = rows.reduce((s, r) => s + r.paidAmount, 0);

  const openPayDialog = (row: ApiStaffPayroll) => {
    setPaying(row);
    if (row.unpaidAmount > 0) {
      setPayMode("SETTLE_EARNINGS");
      setAmount(String(row.unpaidAmount));
    } else {
      setPayMode("SALARY");
      setAmount(row.payType === "FIXED_MONTHLY" || row.payType === "FIXED_DAILY" ? String(row.payAmount || "") : "");
    }
    setNote("");
  };

  const submitPayout = () => {
    if (!paying) return;
    mut.recordPayout.mutate(
      {
        id: paying.id,
        data: {
          mode: payMode,
          ...(payMode !== "SETTLE_EARNINGS" ? { amount: Number(amount) || 0 } : {}),
          ...(note.trim() ? { note: note.trim() } : {}),
        },
      },
      { onSuccess: () => setPaying(null) },
    );
  };

  if (payrollQ.isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading payroll summary…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard label="Staff on Payroll" value={rows.length} icon={Wallet} />
        <StatCard label="Unpaid Commissions" value={`$${totalUnpaid.toFixed(2)}`} icon={Clock} tone="amber" />
        <StatCard label="Total Paid Out" value={`$${totalPaid.toFixed(2)}`} icon={CheckCircle2} tone="emerald" />
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={Wallet} title="No staff members yet" description="Add team members first to manage salaries, commissions, and payouts." />
      ) : (
        <div className="divide-y rounded-2xl border bg-card shadow-sm">
          {rows.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-4 p-4 sm:px-5">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-sm">{r.name}</p>
                  <Badge variant="secondary" className="text-[11px]">{roleLabel(r.role)}</Badge>
                  <Badge variant="outline" className="text-[11px]">{formatPayTerms(r.payType, r.payAmount)}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {r.completedJobs} completed jobs · Paid: <span className="font-medium text-foreground">${r.paidAmount.toFixed(2)}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {r.unpaidAmount > 0 && (
                  <Badge variant="default" className="bg-amber-500/15 text-amber-700 hover:bg-amber-500/20">
                    Unpaid: ${r.unpaidAmount.toFixed(2)}
                  </Badge>
                )}
                <Button variant="outline" size="sm" onClick={() => setLedgerTarget(r)} className="gap-1.5 rounded-lg">
                  <History className="h-3.5 w-3.5" />
                  Ledger
                </Button>
                <Button size="sm" onClick={() => openPayDialog(r)} className="gap-1.5 rounded-lg">
                  <DollarSign className="h-3.5 w-3.5" />
                  {r.unpaidAmount > 0 ? "Settle / Pay" : "Record Pay"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!paying} onOpenChange={(o) => !o && setPaying(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Record Payment for {paying?.name}</DialogTitle>
            <DialogDescription>
              Pay terms: {paying ? formatPayTerms(paying.payType, paying.payAmount) : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Field label="Payment type">
              <Select value={payMode} onValueChange={(v) => setPayMode(v as typeof payMode)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {paying && paying.unpaidAmount > 0 && (
                    <SelectItem value="SETTLE_EARNINGS">
                      Settle unpaid job earnings (${paying.unpaidAmount.toFixed(2)})
                    </SelectItem>
                  )}
                  <SelectItem value="SALARY">Salary / Daily Wage Payout</SelectItem>
                  <SelectItem value="BONUS">Bonus / Incentive</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            {payMode !== "SETTLE_EARNINGS" && (
              <Field label="Amount ($)">
                <Input type="number" min={1} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
              </Field>
            )}
            <Field label="Note (optional)">
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. November salary via bKash" />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPaying(null)}>Cancel</Button>
            <Button
              disabled={mut.recordPayout.isPending || (payMode !== "SETTLE_EARNINGS" && !(Number(amount) > 0))}
              onClick={submitPayout}
            >
              {mut.recordPayout.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
              Confirm Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet open={!!ledgerTarget} onOpenChange={(o) => !o && setLedgerTarget(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader className="text-left">
            <SheetTitle>{ledgerTarget?.name} — Pay Ledger</SheetTitle>
            <SheetDescription>Commission earnings and salary payouts recorded for this staff member.</SheetDescription>
          </SheetHeader>
          <div className="mt-5 space-y-2.5">
            {ledgerQ.isLoading ? (
              <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading…</div>
            ) : (ledgerQ.data ?? []).length === 0 ? (
              <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">No ledger entries yet.</p>
            ) : (
              (ledgerQ.data ?? []).map((e) => (
                <div key={e.id} className="flex items-center justify-between gap-3 rounded-xl border p-3 text-sm">
                  <div>
                    <p className="font-medium">{e.note || e.type}</p>
                    <p className="text-xs text-muted-foreground">{new Date(e.createdAt).toLocaleDateString()} · {e.type}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">${e.amount.toFixed(2)}</p>
                    <Badge variant={e.status === "PAID" ? "secondary" : "default"} className="text-[10px]">{e.status}</Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

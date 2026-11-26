"use client";

import React, { useState } from "react";
import { Banknote, Building2, CalendarClock, CheckCircle2, History, Plus, Smartphone, Star, Trash2, Wallet, CreditCard, Repeat } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DashboardPage } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { FinPanel, StatTile, StatusChip } from "@/components/provider-fin/ui";
import { WithdrawDialog } from "@/components/provider-p2/WithdrawDialog";
import { MIN_PAYOUT, useFinance, type Payout, type PayoutMethod, type PayoutSchedule, type PayoutStatus } from "@/data/provider/financeData";
import { REF_DATE, addDays } from "@/data/provider/shared";
import { formatCurrency, formatDate } from "@/data/customerData";
import { cn } from "@/lib/utils";

const STATUS: Record<PayoutStatus, { label: string; tone: "warning" | "info" | "success" | "danger" }> = {
  PENDING: { label: "Pending", tone: "warning" },
  PROCESSING: { label: "Processing", tone: "info" },
  PAID: { label: "Paid", tone: "success" },
  FAILED: { label: "Failed", tone: "danger" },
};
const SCHEDULES: { value: PayoutSchedule; label: string; hint: string; days: number }[] = [
  { value: "weekly", label: "Weekly", hint: "Every Thursday", days: 7 },
  { value: "biweekly", label: "Bi-weekly", hint: "Every 2nd Thursday", days: 14 },
  { value: "monthly", label: "Monthly", hint: "Last day of the month", days: 30 },
];
const METHOD_ICON = { bank: Building2, bkash: Smartphone, nagad: Smartphone };
const inputCls = "h-12 rounded-xl text-sm";

export default function Payouts() {
  const f = useFinance();
  const [withdraw, setWithdraw] = useState(false);
  const [detail, setDetail] = useState<Payout | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState<{ type: PayoutMethod["type"]; label: string; detail: string }>({ type: "bank", label: "", detail: "" });

  const schedule = SCHEDULES.find((s) => s.value === f.schedule);
  const scheduleDays = schedule?.days ?? 7;
  const inflight = f.payouts.filter((p) => p.status === "PENDING" || p.status === "PROCESSING");
  const paidTotal = f.payouts.filter((p) => p.status === "PAID").reduce((s, p) => s + p.amount, 0);

  const addMethod = () => {
    if (!form.label.trim() || !form.detail.trim()) { toast.error("Please fill in all fields"); return; }
    f.setMethods((prev) => [...prev, { id: `pm-${Date.now()}`, type: form.type, label: form.label.trim(), detail: form.detail.trim(), isDefault: prev.length === 0 }]);
    setForm({ type: "bank", label: "", detail: "" });
    setAddOpen(false);
    toast.success("Payout method added");
  };
  const setDefault = (id: string) => f.setMethods((prev) => prev.map((m) => ({ ...m, isDefault: m.id === id })));
  const removeMethod = (id: string) => {
    f.setMethods((prev) => {
      const next = prev.filter((m) => m.id !== id);
      if (next.length && !next.some((m) => m.isDefault)) next[0] = { ...next[0], isDefault: true };
      return next;
    });
    toast.success("Payout method removed");
  };
  const advance = (p: Payout) => {
    const next: PayoutStatus = p.status === "PENDING" ? "PROCESSING" : p.status === "PROCESSING" ? "PAID" : p.status;
    f.setPayouts((prev) => prev.map((x) => (x.id === p.id ? { ...x, status: next } : x)));
    setDetail({ ...p, status: next });
  };
  const cancel = (p: Payout) => {
    f.setPayouts((prev) => prev.filter((x) => x.id !== p.id));
    setDetail(null);
    toast.success("Payout request cancelled — funds returned to your balance");
  };

  return (
    <DashboardPage>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Payouts</h1>
          <p className="mt-1 text-sm text-muted-foreground">Withdraw your earnings and control where and when you get paid.</p>
        </div>
        <Button className="h-11 gap-2 rounded-xl px-5 text-sm font-semibold shadow-sm" onClick={() => setWithdraw(true)}><Banknote className="h-4 w-4" />Request payout</Button>
      </div>

      {/* Summary */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)]">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-primary/70 p-6 text-primary-foreground shadow-md sm:p-8">
          <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10" />
          <div className="relative">
            <p className="flex items-center gap-2 text-sm font-medium text-primary-foreground/85"><Wallet className="h-4 w-4" />Available to withdraw</p>
            <p className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">{formatCurrency(f.balances.available)}</p>
            <p className="mt-2 text-sm text-primary-foreground/80">Minimum payout {formatCurrency(MIN_PAYOUT)}</p>
            <Button onClick={() => setWithdraw(true)} className="mt-6 h-11 gap-2 rounded-xl bg-white px-6 text-sm font-semibold text-black hover:bg-white/90"><Banknote className="h-4 w-4" />Withdraw now</Button>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <StatTile label="Next automatic payout" value={formatDate(addDays(REF_DATE, Math.min(scheduleDays, 7)))} hint={`${schedule?.label} · ${schedule?.hint}`} icon={CalendarClock} tone="blue" />
          <StatTile label="Total paid out" value={formatCurrency(paidTotal)} hint="All completed payouts" icon={CheckCircle2} tone="emerald" />
          <StatTile label="In progress" value={inflight.length} hint={inflight.length === 1 ? "1 request pending" : `${inflight.length} requests pending`} icon={Repeat} tone="amber" />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* History */}
        <FinPanel className="xl:col-span-2" icon={History} title="Payout history" description="Click a row to see details" bodyClassName="p-0">
          {f.payouts.length === 0 ? (
            <div className="p-6"><EmptyState icon={Banknote} title="No payouts yet" description="Request your first payout once you have available balance." /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead><tr className="border-b border-border/60 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-6 py-4 font-semibold">Date</th><th className="px-4 py-4 font-semibold">Reference</th><th className="px-4 py-4 font-semibold">Method</th>
                  <th className="px-4 py-4 pr-8 text-right font-semibold lg:pr-12">Amount</th><th className="px-6 py-4 text-right font-semibold">Status</th></tr></thead>
                <tbody>
                  {f.payouts.map((p) => (
                    <tr key={p.id} onClick={() => setDetail(p)} className="cursor-pointer border-b border-border/50 transition-colors last:border-0 hover:bg-muted/30">
                      <td className="whitespace-nowrap px-6 py-4 text-muted-foreground">{formatDate(p.date)}</td>
                      <td className="px-4 py-4 font-mono text-xs text-foreground/80">{p.reference}</td>
                      <td className="px-4 py-4 text-foreground">{p.methodLabel}</td>
                      <td className="px-4 py-4 pr-8 text-right text-base font-bold text-foreground lg:pr-12">{formatCurrency(p.amount)}</td>
                      <td className="px-6 py-4 text-right"><div className="flex justify-end"><StatusChip tone={STATUS[p.status].tone}>{STATUS[p.status].label}</StatusChip></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </FinPanel>

        <div className="space-y-6">
          {/* Schedule */}
          <FinPanel icon={CalendarClock} title="Payout schedule" description="How often we send your balance">
            <div className="space-y-2.5">
              {SCHEDULES.map((s) => {
                const on = f.schedule === s.value;
                return (
                  <button key={s.value} type="button" onClick={() => { f.setSchedule(s.value); toast.success(`Schedule set to ${s.label.toLowerCase()}`); }}
                    className={cn("flex w-full items-center gap-3.5 rounded-2xl border p-4 text-left transition-all", on ? "border-primary bg-primary/5 shadow-sm" : "border-border hover:border-primary/40 hover:bg-muted/40")}>
                    <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2", on ? "border-primary" : "border-border")}>{on && <span className="h-2.5 w-2.5 rounded-full bg-primary" />}</span>
                    <span><span className="block text-sm font-semibold text-foreground">{s.label}</span><span className="text-xs text-muted-foreground">{s.hint}</span></span>
                  </button>
                );
              })}
            </div>
          </FinPanel>

          {/* Methods */}
          <FinPanel icon={CreditCard} title="Payout methods" description="Where your money is sent"
            action={<Button size="sm" variant="outline" className="h-10 gap-1.5 rounded-xl" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" />Add</Button>}>
            {f.methods.length === 0 ? <p className="py-4 text-center text-sm text-muted-foreground">No payout methods yet.</p> : (
              <ul className="space-y-3">
                {f.methods.map((m) => {
                  const Icon = METHOD_ICON[m.type];
                  return (
                    <li key={m.id} className={cn("flex items-start gap-3.5 rounded-2xl border p-4", m.isDefault ? "border-primary/40 bg-primary/5" : "border-border")}>
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span>
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">{m.label}{m.isDefault && <StatusChip tone="info" dot={false}>Default</StatusChip>}</p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">{m.detail}</p>
                        <div className="mt-3 flex gap-4 text-xs font-semibold">
                          {!m.isDefault && <button className="inline-flex items-center gap-1 text-primary hover:underline" onClick={() => setDefault(m.id)}><Star className="h-3.5 w-3.5" />Make default</button>}
                          <button className="inline-flex items-center gap-1 text-destructive hover:underline" onClick={() => removeMethod(m.id)}><Trash2 className="h-3.5 w-3.5" />Remove</button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </FinPanel>
        </div>
      </div>

      {/* detail */}
      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          {detail && (
            <>
              <DialogHeader><DialogTitle className="text-lg font-bold">Payout {detail.reference}</DialogTitle><DialogDescription>Requested on {formatDate(detail.date)}</DialogDescription></DialogHeader>
              <dl className="grid grid-cols-2 gap-4 rounded-2xl bg-muted/40 p-4 text-sm">
                <div><dt className="text-xs uppercase tracking-wide text-muted-foreground">Amount</dt><dd className="mt-1 text-xl font-extrabold">{formatCurrency(detail.amount)}</dd></div>
                <div><dt className="text-xs uppercase tracking-wide text-muted-foreground">Status</dt><dd className="mt-1.5"><StatusChip tone={STATUS[detail.status].tone}>{STATUS[detail.status].label}</StatusChip></dd></div>
                <div className="col-span-2"><dt className="text-xs uppercase tracking-wide text-muted-foreground">Sent to</dt><dd className="mt-1 font-medium">{detail.methodLabel}</dd></div>
                {detail.note && <div className="col-span-2 rounded-xl bg-rose-500/10 p-3 text-sm text-rose-700">{detail.note}</div>}
              </dl>
              <DialogFooter className="gap-2 sm:gap-2">
                {(detail.status === "PENDING" || detail.status === "PROCESSING") && <Button variant="outline" className="h-11 rounded-xl" onClick={() => advance(detail)}>Simulate next step</Button>}
                {detail.status === "PENDING" && <Button variant="destructive" className="h-11 rounded-xl" onClick={() => cancel(detail)}>Cancel request</Button>}
                <Button className="h-11 rounded-xl" onClick={() => setDetail(null)}>Close</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* add method */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader><DialogTitle className="text-lg font-bold">Add payout method</DialogTitle><DialogDescription>Where should we send your money?</DialogDescription></DialogHeader>
          <div className="space-y-5">
            <div className="space-y-2"><Label className="text-sm font-semibold">Type</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as PayoutMethod["type"] })}>
                <SelectTrigger aria-label="Method type" className={inputCls}><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="bank">Bank account</SelectItem><SelectItem value="bkash">bKash</SelectItem><SelectItem value="nagad">Nagad</SelectItem></SelectContent>
              </Select></div>
            <div className="space-y-2"><Label className="text-sm font-semibold">Display name</Label><Input className={inputCls} value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder={form.type === "bank" ? "e.g. City Bank" : "e.g. bKash Business"} /></div>
            <div className="space-y-2"><Label className="text-sm font-semibold">{form.type === "bank" ? "Account details" : "Mobile number"}</Label><Input className={inputCls} value={form.detail} onChange={(e) => setForm({ ...form, detail: e.target.value })} placeholder={form.type === "bank" ? "A/C •••• 1234 · Account holder" : "+880 1XXX-XXXXXX"} /></div>
          </div>
          <DialogFooter className="gap-2 sm:gap-2"><Button variant="outline" className="h-11 rounded-xl" onClick={() => setAddOpen(false)}>Cancel</Button><Button className="h-11 rounded-xl px-6" onClick={addMethod}>Save method</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <WithdrawDialog open={withdraw} onOpenChange={setWithdraw} available={f.balances.available} methods={f.methods} onRequest={f.requestPayout} />
    </DashboardPage>
  );
}

"use client";

import React, { useState } from "react";
import { Banknote, Building2, CalendarClock, Plus, Smartphone, Star, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { Panel } from "@/components/provider-p2/Panel";
import { WithdrawDialog } from "@/components/provider-p2/WithdrawDialog";
import { MIN_PAYOUT, useFinance, type Payout, type PayoutMethod, type PayoutSchedule, type PayoutStatus } from "@/data/provider/financeData";
import { REF_DATE, addDays } from "@/data/provider/shared";
import { formatCurrency, formatDate } from "@/data/customerData";

const STATUS: Record<PayoutStatus, { label: string; variant: "warning" | "info" | "success" | "danger" }> = {
  PENDING: { label: "Pending", variant: "warning" },
  PROCESSING: { label: "Processing", variant: "info" },
  PAID: { label: "Paid", variant: "success" },
  FAILED: { label: "Failed", variant: "danger" },
};
const SCHEDULES: { value: PayoutSchedule; label: string; hint: string; days: number }[] = [
  { value: "weekly", label: "Weekly", hint: "Every Thursday", days: 7 },
  { value: "biweekly", label: "Bi-weekly", hint: "Every 2nd Thursday", days: 14 },
  { value: "monthly", label: "Monthly", hint: "Last day of the month", days: 30 },
];
const METHOD_ICON = { bank: Building2, bkash: Smartphone, nagad: Smartphone };

export default function Payouts() {
  const f = useFinance();
  const [withdraw, setWithdraw] = useState(false);
  const [detail, setDetail] = useState<Payout | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState<{ type: PayoutMethod["type"]; label: string; detail: string }>({ type: "bank", label: "", detail: "" });

  const scheduleDays = SCHEDULES.find((s) => s.value === f.schedule)?.days ?? 7;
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
      <PageHeader title="Payouts" description="Withdraw your earnings and control where and when you get paid."
        actions={<Button className="gap-2 rounded-xl" onClick={() => setWithdraw(true)}><Banknote className="h-4 w-4" />Request payout</Button>} />

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-border bg-gradient-to-br from-primary to-blue-700 p-5 text-primary-foreground shadow-sm md:col-span-1">
          <div className="flex items-center gap-2 text-xs font-medium text-primary-foreground/80"><Wallet className="h-4 w-4" />Available to withdraw</div>
          <p className="mt-2 text-3xl font-bold">{formatCurrency(f.balances.available)}</p>
          <p className="mt-1 text-[11px] text-primary-foreground/70">Minimum payout {formatCurrency(MIN_PAYOUT)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><CalendarClock className="h-4 w-4 text-primary" />Next automatic payout</div>
          <p className="mt-2 text-xl font-bold">{formatDate(addDays(REF_DATE, Math.min(scheduleDays, 7)))}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">{SCHEDULES.find((s) => s.value === f.schedule)?.label} · {SCHEDULES.find((s) => s.value === f.schedule)?.hint}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="text-xs font-medium text-muted-foreground">Total paid out</div>
          <p className="mt-2 text-xl font-bold">{formatCurrency(paidTotal)}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">{inflight.length} request{inflight.length === 1 ? "" : "s"} in progress</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2" title="Payout history" bodyClassName="p-0">
          {f.payouts.length === 0 ? (
            <div className="p-5"><EmptyState icon={Banknote} title="No payouts yet" description="Request your first payout once you have available balance." /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead><tr className="border-b border-border/70 bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-5 py-3 font-semibold">Date</th><th className="px-5 py-3 font-semibold">Reference</th><th className="px-5 py-3 font-semibold">Method</th>
                  <th className="px-5 py-3 text-right font-semibold">Amount</th><th className="px-5 py-3 font-semibold">Status</th></tr></thead>
                <tbody>
                  {f.payouts.map((p) => (
                    <tr key={p.id} onClick={() => setDetail(p)} className="cursor-pointer border-b border-border/50 last:border-0 hover:bg-muted/30">
                      <td className="whitespace-nowrap px-5 py-3 text-xs text-muted-foreground">{formatDate(p.date)}</td>
                      <td className="px-5 py-3 font-mono text-xs">{p.reference}</td>
                      <td className="px-5 py-3 text-xs">{p.methodLabel}</td>
                      <td className="px-5 py-3 text-right font-bold">{formatCurrency(p.amount)}</td>
                      <td className="px-5 py-3"><Badge variant={STATUS[p.status].variant}>{STATUS[p.status].label}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <div className="space-y-6">
          <Panel title="Payout schedule" description="How often we send your balance automatically">
            <div className="space-y-2">
              {SCHEDULES.map((s) => (
                <label key={s.value} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition-colors ${f.schedule === s.value ? "border-primary bg-primary/5" : "border-border hover:bg-muted/40"}`}>
                  <input type="radio" name="schedule" className="accent-primary" checked={f.schedule === s.value} onChange={() => { f.setSchedule(s.value); toast.success(`Schedule set to ${s.label.toLowerCase()}`); }} />
                  <span><span className="block font-semibold">{s.label}</span><span className="text-xs text-muted-foreground">{s.hint}</span></span>
                </label>
              ))}
            </div>
          </Panel>

          <Panel title="Payout methods" action={<Button size="sm" variant="outline" className="gap-1 rounded-lg" onClick={() => setAddOpen(true)}><Plus className="h-3.5 w-3.5" />Add</Button>}>
            {f.methods.length === 0 ? <p className="text-sm text-muted-foreground">No payout methods yet.</p> : (
              <ul className="space-y-3">
                {f.methods.map((m) => {
                  const Icon = METHOD_ICON[m.type];
                  return (
                    <li key={m.id} className="flex items-start gap-3 rounded-xl border border-border p-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="h-4 w-4" /></div>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2 text-sm font-semibold">{m.label}{m.isDefault && <Badge variant="info">Default</Badge>}</p>
                        <p className="truncate text-xs text-muted-foreground">{m.detail}</p>
                        <div className="mt-2 flex gap-3 text-[11px] font-semibold">
                          {!m.isDefault && <button className="inline-flex items-center gap-1 text-primary hover:underline" onClick={() => setDefault(m.id)}><Star className="h-3 w-3" />Make default</button>}
                          <button className="inline-flex items-center gap-1 text-destructive hover:underline" onClick={() => removeMethod(m.id)}><Trash2 className="h-3 w-3" />Remove</button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      {/* detail */}
      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="sm:max-w-md">
          {detail && (
            <>
              <DialogHeader><DialogTitle>Payout {detail.reference}</DialogTitle><DialogDescription>Requested on {formatDate(detail.date)}</DialogDescription></DialogHeader>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-[11px] uppercase text-muted-foreground">Amount</dt><dd className="font-bold">{formatCurrency(detail.amount)}</dd></div>
                <div><dt className="text-[11px] uppercase text-muted-foreground">Status</dt><dd><Badge variant={STATUS[detail.status].variant}>{STATUS[detail.status].label}</Badge></dd></div>
                <div className="col-span-2"><dt className="text-[11px] uppercase text-muted-foreground">Sent to</dt><dd className="font-medium">{detail.methodLabel}</dd></div>
                {detail.note && <div className="col-span-2 rounded-xl bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-400">{detail.note}</div>}
              </dl>
              <DialogFooter>
                {(detail.status === "PENDING" || detail.status === "PROCESSING") && <Button variant="outline" onClick={() => advance(detail)}>Simulate next step</Button>}
                {detail.status === "PENDING" && <Button variant="destructive" onClick={() => cancel(detail)}>Cancel request</Button>}
                <Button onClick={() => setDetail(null)}>Close</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* add method */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Add payout method</DialogTitle><DialogDescription>Where should we send your money?</DialogDescription></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5"><Label>Type</Label>
              <select className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as PayoutMethod["type"] })}>
                <option value="bank">Bank account</option><option value="bkash">bKash</option><option value="nagad">Nagad</option>
              </select></div>
            <div className="space-y-1.5"><Label>Display name</Label><Input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder={form.type === "bank" ? "e.g. City Bank" : "e.g. bKash Business"} /></div>
            <div className="space-y-1.5"><Label>{form.type === "bank" ? "Account details" : "Mobile number"}</Label><Input value={form.detail} onChange={(e) => setForm({ ...form, detail: e.target.value })} placeholder={form.type === "bank" ? "A/C •••• 1234 · Account holder" : "+880 1XXX-XXXXXX"} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button><Button onClick={addMethod}>Save method</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <WithdrawDialog open={withdraw} onOpenChange={setWithdraw} available={f.balances.available} methods={f.methods} onRequest={f.requestPayout} />
    </DashboardPage>
  );
}

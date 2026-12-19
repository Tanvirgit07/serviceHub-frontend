"use client";

import React, { useState } from "react";
import { AlertTriangle, Check, CreditCard, Crown, Loader2, Receipt, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DashboardPage } from "@/components/customer/PageHeader";
import RichText from "@/components/shared/RichText";
import { cn } from "@/lib/utils";
import { useInvoices, useMySubscription, usePlans, useSubscriptionActions } from "@/features/subscriptions/hooks";
import type { Interval, Invoice, Plan } from "@/features/subscriptions/api";

const money = (n: number, cur = "USD") => `${cur === "USD" ? "$" : `${cur} `}${n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const day = (iso: string) => new Date(iso).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });
const INV_CHIP: Record<Invoice["status"], string> = { PAID: "bg-emerald-500/10 text-emerald-600", PENDING: "bg-amber-500/10 text-amber-600", FAILED: "bg-rose-500/10 text-rose-600", VOID: "bg-muted text-muted-foreground" };

function Usage({ label, used, max }: { label: string; used: number; max: number }) {
  const pct = Math.min(100, Math.round((used / Math.max(1, max)) * 100));
  return (
    <div>
      <div className="flex items-center justify-between text-sm"><span className="font-medium">{label}</span><span className={cn("text-muted-foreground", used >= max && "font-semibold text-amber-600")}>{used} of {max}</span></div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted"><div className={cn("h-full rounded-full transition-all", used >= max ? "bg-amber-500" : "bg-primary")} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

/** Provider "Plan & Billing": current plan and usage, plan comparison with upgrade / downgrade / cancel, invoices. */
export default function BillingLive() {
  const mine = useMySubscription();
  const plans = usePlans();
  const act = useSubscriptionActions();
  const [interval, setInterval] = useState<Interval>("MONTHLY");
  const [page, setPage] = useState(1);
  const invoices = useInvoices(page);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [confirm, setConfirm] = useState<Plan | null>(null);

  if (mine.isLoading || plans.isLoading) {
    return (
      <div className="space-y-6 p-6">
        <div className="space-y-2">
          <div className="h-8 w-44 animate-pulse rounded bg-muted" />
          <div className="h-4 w-72 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-36 animate-pulse rounded-md border border-border/80 bg-card" />
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-md border border-border/80 bg-card" />
          ))}
        </div>
      </div>
    );
  }
  if (mine.isError || !mine.data) return <DashboardPage><div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">Couldn&apos;t load your plan. <button type="button" className="font-semibold text-primary hover:underline" onClick={() => mine.refetch()}>Try again</button></div></DashboardPage>;

  const m = mine.data;
  const sub = m.subscription;
  const live = !m.isFree && sub;
  const price = (p: Plan) => (interval === "YEARLY" ? p.yearlyPrice : p.monthlyPrice);
  const currentMonthly = live ? (sub.interval === "YEARLY" ? m.plan.yearlyPrice / 12 : m.plan.monthlyPrice) : 0;
  const targetMonthly = (p: Plan) => (interval === "YEARLY" ? p.yearlyPrice / 12 : p.monthlyPrice);
  const verb = (p: Plan) => (p.isDefault ? "Switch to Free" : !live ? (m.trialAvailable && p.trialDays > 0 ? `Start ${p.trialDays}-day trial` : "Subscribe") : p.id === m.plan.id && interval === sub.interval ? "Current plan" : targetMonthly(p) > currentMonthly + 0.005 ? "Upgrade" : "Downgrade");
  const isCurrent = (p: Plan) => (p.isDefault ? m.isFree : live && p.id === m.plan.id && interval === sub!.interval);

  return (
    <DashboardPage>
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Plan &amp; Billing</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your plan, what you&apos;re using, and your invoices.</p>
      </div>

      {m.pendingInvoice && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
          <div className="flex items-start gap-3"><AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div><p className="text-sm font-bold text-amber-800 dark:text-amber-300">Invoice {m.pendingInvoice.number} is waiting for payment</p>
              <p className="text-xs text-amber-800/80 dark:text-amber-300/80">{money(m.pendingInvoice.amount, m.pendingInvoice.currency)} for the {m.pendingInvoice.planName} plan. {m.billingMode === "manual" ? "Pay by bank / mobile transfer and tell support the reference — your plan starts once we confirm it." : ""}</p></div></div>
          <Button size="sm" variant="outline" className="rounded-xl" disabled={act.voidInvoice.isPending} onClick={() => act.voidInvoice.mutate(m.pendingInvoice!.id)}>Cancel invoice</Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="overflow-hidden rounded-xl border border-border/70 bg-card lg:col-span-2">
          <div className="flex items-start justify-between gap-4 border-b border-border/60 bg-muted/30 px-6 py-5">
            <div className="flex items-center gap-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary"><Crown className="h-6 w-6" /></span>
              <div>
                <h2 className="text-xl font-bold">{m.plan.name} plan {sub?.status === "TRIALING" && <span className="ml-2 rounded-full bg-sky-500/10 px-2.5 py-0.5 align-middle text-xs font-bold text-sky-600">Trial</span>}</h2>
                <p className="text-sm text-muted-foreground">
                  {!live ? "You're on the free plan." : sub.status === "TRIALING" ? `Free trial until ${day(sub.trialEndsAt ?? sub.currentPeriodEnd)}.` : sub.cancelAtPeriodEnd ? `Ends on ${day(sub.currentPeriodEnd)} — then back to Free.` : `Renews on ${day(sub.currentPeriodEnd)} (${sub.interval.toLowerCase()}).`}
                  {live && sub.pendingPlan && ` Moving to ${sub.pendingPlan.name} on that date.`}
                </p>
              </div>
            </div>
            {live && (sub.cancelAtPeriodEnd
              ? <Button variant="outline" className="rounded-xl" disabled={act.resume.isPending} onClick={() => act.resume.mutate()}>Resume</Button>
              : <Button variant="ghost" className="rounded-xl text-muted-foreground hover:text-destructive" onClick={() => { setReason(""); setCancelOpen(true); }}>{sub.status === "TRIALING" ? "Cancel trial" : "Cancel plan"}</Button>)}
          </div>
          <div className="grid gap-6 p-6 sm:grid-cols-2">
            <div className="space-y-4"><h3 className="text-sm font-bold">Usage</h3><Usage label="Services" used={m.usage.services.used} max={m.usage.services.max} /><Usage label="Team members" used={m.usage.staff.used} max={m.usage.staff.max} /></div>
            <div className="space-y-2"><h3 className="text-sm font-bold">Included</h3><ul className="space-y-1.5 text-sm">{m.plan.features.map((f) => <li key={f} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{f}</li>)}
              {m.plan.commissionDiscount > 0 && <li className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{m.plan.commissionDiscount}% lower platform commission</li>}</ul></div>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-border/70 bg-card">
          <div className="flex items-center gap-3 border-b border-border/60 bg-muted/30 px-6 py-5"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><CreditCard className="h-5 w-5" /></span><div><h2 className="text-base font-bold">Billing</h2><p className="text-xs text-muted-foreground">{m.billingMode === "manual" ? "Payments are confirmed by our team" : "Demo billing — payments succeed instantly"}</p></div></div>
          <div className="space-y-2 p-6 text-sm">
            {m.invoices[0] ? <><p className="text-muted-foreground">Last invoice</p><p className="font-semibold">{m.invoices[0].number} · {money(m.invoices[0].amount, m.invoices[0].currency)}</p><p className="text-xs text-muted-foreground">{m.invoices[0].planName} · {m.invoices[0].status.toLowerCase()} · {day(m.invoices[0].createdAt)}</p></> : <p className="text-muted-foreground">No invoices yet.</p>}
          </div>
        </section>
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Choose a plan</h2>
          <div className="flex gap-1 rounded-xl bg-muted p-1 text-sm font-semibold">
            {(["MONTHLY", "YEARLY"] as const).map((i) => <button key={i} type="button" onClick={() => setInterval(i)} className={cn("rounded-lg px-4 py-1.5 transition-all", interval === i ? "bg-background" : "text-muted-foreground")}>{i === "MONTHLY" ? "Monthly" : "Yearly · save ~17%"}</button>)}
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {(plans.data ?? []).map((p) => {
            const current = isCurrent(p);
            return (
              <div key={p.id} className={cn("relative flex flex-col rounded-xl border bg-card p-6", p.isPopular ? "border-primary ring-2 ring-primary/20" : "border-border/70", current && "bg-primary/[0.03]")}>
                {p.isPopular && <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">Most popular</span>}
                <h3 className="text-xl font-extrabold">{p.name}</h3>
                <p className="mt-1 text-3xl font-extrabold">{money(price(p))}<span className="text-sm font-normal text-muted-foreground">/{interval === "YEARLY" ? "year" : "month"}</span></p>
                {p.description && <RichText html={p.description} className="mt-3 text-sm text-muted-foreground" />}
                <ul className="mt-4 flex-1 space-y-2 text-sm">
                  {p.features.map((f) => <li key={f} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{f}</li>)}
                  {p.commissionDiscount > 0 && <li className="flex items-start gap-2"><Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{p.commissionDiscount}% lower commission</li>}
                </ul>
                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border/70 pt-4 text-center"><div><p className="text-base font-bold">{p.maxServices}</p><p className="text-xs text-muted-foreground">services</p></div><div><p className="text-base font-bold">{p.maxStaff}</p><p className="text-xs text-muted-foreground">team members</p></div></div>
                <Button className="mt-5 h-10 rounded-lg" variant={current ? "outline" : "default"} disabled={current || act.subscribe.isPending || act.cancel.isPending || !!m.pendingInvoice}
                  onClick={() => (p.isDefault ? (setReason("Switched to the free plan"), setCancelOpen(true)) : setConfirm(p))}>{act.subscribe.isPending && confirm?.id === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : null}{verb(p)}</Button>
              </div>
            );
          })}
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-border/70 bg-card">
        <div className="flex items-center gap-3 border-b border-border/60 bg-muted/30 px-6 py-5"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Receipt className="h-5 w-5" /></span><h2 className="text-base font-bold">Invoices</h2></div>
        {invoices.isLoading ? <div className="space-y-3 p-5">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-10 animate-pulse rounded-md bg-muted" />)}</div> : (invoices.data?.items.length ?? 0) === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">No invoices yet. They appear here after your first paid plan.</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="border-b border-border/60 text-xs uppercase tracking-wide text-muted-foreground"><th className="px-6 py-3 font-semibold">Invoice</th><th className="px-6 py-3 font-semibold">Plan</th><th className="px-6 py-3 font-semibold">Period</th><th className="px-6 py-3 text-right font-semibold">Amount</th><th className="px-6 py-3 font-semibold">Status</th></tr></thead>
            <tbody>{invoices.data!.items.map((i) => (
              <tr key={i.id} className="border-b border-border/50 last:border-0">
                <td className="px-6 py-3 font-semibold">{i.number}<span className="block text-xs font-normal text-muted-foreground">{day(i.createdAt)}</span></td>
                <td className="px-6 py-3">{i.planName} <span className="text-xs text-muted-foreground">({i.interval.toLowerCase()})</span></td>
                <td className="px-6 py-3 text-muted-foreground">{day(i.periodStart)} – {day(i.periodEnd)}</td>
                <td className="px-6 py-3 text-right font-semibold">{money(i.amount, i.currency)}{i.credit > 0 && <span className="block text-xs font-normal text-muted-foreground">after {money(i.credit, i.currency)} credit</span>}</td>
                <td className="px-6 py-3"><span className={cn("rounded-lg px-2.5 py-1 text-xs font-bold", INV_CHIP[i.status])}>{i.status.toLowerCase()}</span></td>
              </tr>))}</tbody></table></div>
        )}
        {invoices.data && invoices.data.meta.totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 border-t border-border/60 p-4"><Button variant="outline" size="sm" className="rounded-xl" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button><span className="text-xs text-muted-foreground">Page {invoices.data.meta.page} of {invoices.data.meta.totalPages}</span><Button variant="outline" size="sm" className="rounded-xl" disabled={page >= invoices.data.meta.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button></div>
        )}
      </section>

      <Dialog open={!!confirm} onOpenChange={(o) => !o && !act.subscribe.isPending && setConfirm(null)}>
        <DialogContent className="rounded-md sm:max-w-lg">
          {confirm && <>
            <DialogHeader><DialogTitle>{verb(confirm)}: {confirm.name} ({interval.toLowerCase()})</DialogTitle>
              <DialogDescription>{!live && m.trialAvailable && confirm.trialDays > 0 ? `You get ${confirm.trialDays} days free. After that it's ${money(price(confirm))} per ${interval === "YEARLY" ? "year" : "month"} unless you cancel before the trial ends.`
                : verb(confirm) === "Downgrade" ? `You keep your current plan until ${day(sub!.currentPeriodEnd)}, then move to ${confirm.name}. Your current services and team must fit the new limits.`
                : verb(confirm) === "Upgrade" ? `It starts now. You pay ${money(price(confirm))} minus a credit for the unused time on your current plan.`
                : `You'll be charged ${money(price(confirm))} for the first ${interval === "YEARLY" ? "year" : "month"}.${m.billingMode === "manual" ? " An invoice is created; your plan starts once the payment is confirmed." : ""}`}</DialogDescription></DialogHeader>
            <DialogFooter className="gap-2 sm:gap-2"><Button variant="outline" className="h-9 rounded-md" disabled={act.subscribe.isPending} onClick={() => setConfirm(null)}>Not now</Button>
              <Button className="h-9 rounded-md" disabled={act.subscribe.isPending} onClick={() => act.subscribe.mutate({ planId: confirm.id, interval }, { onSuccess: () => setConfirm(null) })}>{act.subscribe.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Confirm</Button></DialogFooter>
          </>}
        </DialogContent>
      </Dialog>

      <Dialog open={cancelOpen} onOpenChange={(o) => !act.cancel.isPending && setCancelOpen(o)}>
        <DialogContent className="rounded-md sm:max-w-lg">
          <DialogHeader><DialogTitle>{sub?.status === "TRIALING" ? "Cancel your trial?" : "Cancel your plan?"}</DialogTitle><DialogDescription>{sub?.status === "TRIALING" ? "You won't be charged and you go back to the free plan right away." : `You keep ${m.plan.name} until ${sub ? day(sub.currentPeriodEnd) : "the end of the period"}, then move to Free. Services above the free limit stay, but you can't add more.`}</DialogDescription></DialogHeader>
          <Textarea value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} placeholder="Tell us why (optional)" className="min-h-[80px] rounded-md" />
          <DialogFooter className="gap-2 sm:gap-2"><Button variant="outline" className="h-9 rounded-md" disabled={act.cancel.isPending} onClick={() => setCancelOpen(false)}>Keep my plan</Button>
            <Button variant="destructive" className="h-9 rounded-md" disabled={act.cancel.isPending} onClick={() => act.cancel.mutate(reason.trim() || undefined, { onSuccess: () => setCancelOpen(false) })}>{act.cancel.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Confirm</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardPage>
  );
}

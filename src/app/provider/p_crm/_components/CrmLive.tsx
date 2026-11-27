"use client";

import React, { useState } from "react";
import { AlertTriangle, BellRing, Check, Crown, Loader2, Repeat, UserMinus, UserPlus } from "lucide-react";
import { DashboardPage } from "@/components/customer/PageHeader";
import CustomerListLive from "@/components/provider-crm/CustomerListLive";
import CustomerSheetLive, { day, money } from "@/components/provider-crm/CustomerSheetLive";
import { cn } from "@/lib/utils";
import { useCrmActions, useDueFollowUps, useSegments } from "@/features/provider-crm/hooks";
import type { Segment } from "@/features/provider-crm/api";

const STYLE: Record<Segment, { icon: React.ElementType; tone: string }> = {
  VIP: { icon: Crown, tone: "bg-violet-500/10 text-violet-600" }, REGULAR: { icon: Repeat, tone: "bg-emerald-500/10 text-emerald-600" }, NEW: { icon: UserPlus, tone: "bg-blue-500/10 text-blue-600" },
  AT_RISK: { icon: AlertTriangle, tone: "bg-rose-500/10 text-rose-600" }, LAPSED: { icon: UserMinus, tone: "bg-muted text-muted-foreground" },
};

/** CRM: segment overview (with the rules), follow-ups that are due, and the customer list. */
export default function CrmLive() {
  const [open, setOpen] = useState<string | null>(null);
  const [seg, setSeg] = useState<"ALL" | Segment>("ALL");
  const segments = useSegments();
  const due = useDueFollowUps();
  const act = useCrmActions();
  return (
    <DashboardPage>
      <div><h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">CRM</h1><p className="mt-1 text-sm text-muted-foreground">Segment your customers, keep private notes and never forget a follow-up.</p></div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {(segments.data ?? []).map((s) => { const st = STYLE[s.segment]; return (
          <button key={s.segment} type="button" onClick={() => setSeg(seg === s.segment ? "ALL" : s.segment)} className={cn("rounded-2xl border bg-card p-4 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:shadow-md", seg === s.segment ? "border-primary ring-2 ring-primary/20" : "border-border/70")}>
            <span className={cn("flex h-10 w-10 items-center justify-center rounded-xl", st.tone)}><st.icon className="h-5 w-5" /></span>
            <p className="mt-3 text-2xl font-extrabold leading-none">{s.customers}</p><p className="mt-1 text-sm font-semibold">{s.label}</p><p className="mt-1 text-[11px] leading-snug text-muted-foreground">{s.rule}</p>
            <p className="mt-2 text-xs font-medium text-foreground/70">{money(s.lifetimeValue)} lifetime</p>
          </button>); })}
        {segments.isLoading && <div className="col-span-full flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>}
      </div>

      <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
        <div className="flex items-center gap-3 border-b border-border/60 bg-muted/30 px-6 py-4"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><BellRing className="h-5 w-5" /></span>
          <div><h2 className="text-base font-bold">Follow-ups</h2><p className="text-xs text-muted-foreground">{due.data ? `${due.data.items.length} open${due.data.overdue ? ` · ${due.data.overdue} overdue` : ""}` : "Loading…"}</p></div></div>
        <div className="p-5">
          {due.isLoading ? <div className="flex justify-center py-4"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div> : (due.data?.items.length ?? 0) === 0 ? <p className="py-4 text-center text-sm text-muted-foreground">Nothing to follow up on. Open a customer to schedule one.</p> : (
            <ul className="grid gap-2 md:grid-cols-2">{due.data!.items.map((f) => (
              <li key={f.id} className={cn("flex items-start gap-3 rounded-xl border p-3", f.overdue ? "border-rose-500/40 bg-rose-500/5" : "border-border/70")}>
                <button type="button" aria-label="Mark done" onClick={() => act.updateFollowUp.mutate({ id: f.id, done: true })} className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-border hover:border-emerald-500 hover:bg-emerald-500/10"><Check className="h-3.5 w-3.5 text-transparent hover:text-emerald-600" /></button>
                <button type="button" onClick={() => setOpen(f.customerId)} className="min-w-0 flex-1 text-left"><p className="truncate text-sm font-semibold">{f.customerName}</p><p className="truncate text-xs text-muted-foreground">{f.note}</p><p className={cn("text-[11px]", f.overdue ? "font-semibold text-rose-600" : "text-muted-foreground")}>{f.overdue ? "Overdue · " : ""}{day(f.dueAt)}</p></button>
              </li>))}</ul>)}
        </div>
      </section>

      <CustomerListLive onOpen={setOpen} segment={seg} onSegment={setSeg} />
      <CustomerSheetLive customerId={open} onClose={() => setOpen(null)} />
    </DashboardPage>
  );
}

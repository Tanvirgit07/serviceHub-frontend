"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, BellRing, CalendarClock, Crown, MessageSquare, Plus, Repeat, Search, Sparkles, StickyNote, Trash2, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { Panel } from "@/components/provider-p2/Panel";
import type { CustomerRecord } from "@/app/provider/p_customer/_components/PCustomerDetails";
import { INITIAL_CUSTOMERS, META_KEY, NOTES_KEY, SEED_META, SEED_NOTES, SEGMENT_LABEL, SUGGESTED_TAGS, segmentOf, type CrmMeta, type CrmNote, type Segment } from "@/data/provider/crmData";
import { REF_DATE, daysBetween, useLocalStore } from "@/data/provider/shared";
import { formatCurrency, formatDate, getInitials } from "@/data/customerData";
import { cn } from "@/lib/utils";

const SEG_STYLE: Record<Segment, { icon: React.ElementType; tone: string; badge: "info" | "success" | "default" | "danger" }> = {
  NEW: { icon: UserPlus, tone: "bg-blue-500/10 text-blue-600", badge: "info" },
  RETURNING: { icon: Repeat, tone: "bg-emerald-500/10 text-emerald-600", badge: "success" },
  VIP: { icon: Crown, tone: "bg-violet-500/10 text-violet-600", badge: "default" },
  AT_RISK: { icon: AlertTriangle, tone: "bg-rose-500/10 text-rose-600", badge: "danger" },
};
const STATUS_BADGE: Record<string, "success" | "warning" | "info" | "danger"> = { COMPLETED: "success", PENDING: "warning", CONFIRMED: "info", CANCELLED: "danger" };

export default function CrmView() {
  const customers = INITIAL_CUSTOMERS;
  const [notes, setNotes] = useLocalStore<CrmNote[]>(NOTES_KEY, SEED_NOTES);
  const [meta, setMeta] = useLocalStore<Record<string, CrmMeta>>(META_KEY, SEED_META);
  const [seg, setSeg] = useState<"ALL" | Segment>("ALL");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<CustomerRecord | null>(null);
  const [noteText, setNoteText] = useState("");
  const [tagText, setTagText] = useState("");

  const counts = useMemo(() => {
    const c: Record<Segment, number> = { NEW: 0, RETURNING: 0, VIP: 0, AT_RISK: 0 };
    customers.forEach((x) => { c[segmentOf(x)] += 1; });
    return c;
  }, [customers]);

  const rows = useMemo(() => {
    const n = q.trim().toLowerCase();
    return customers.filter((c) => (seg === "ALL" || segmentOf(c) === seg) && (!n || c.name.toLowerCase().includes(n) || c.email.toLowerCase().includes(n) || (meta[c.id]?.tags ?? []).some((t) => t.toLowerCase().includes(n))));
  }, [customers, seg, q, meta]);

  const reminders = customers.filter((c) => meta[c.id]?.followUp).map((c) => ({ c, date: meta[c.id].followUp! })).sort((a, b) => a.date.localeCompare(b.date));
  const repeatRate = Math.round((customers.filter((c) => c.totalBookings > 1).length / customers.length) * 100);
  const avgGap = Math.round(customers.reduce((s, c) => s + (c.bookings.length > 1 ? Math.abs(daysBetween(c.bookings[c.bookings.length - 1].date, c.bookings[0].date)) / (c.bookings.length - 1) : 30), 0) / customers.length);
  const vip = [...customers].sort((a, b) => b.totalSpent - a.totalSpent)[0];

  const patchMeta = (id: string, p: Partial<CrmMeta>) => setMeta((prev) => ({ ...prev, [id]: { ...prev[id], tags: prev[id]?.tags ?? [], ...p } }));
  const addTag = (id: string, t: string) => {
    const tag = t.trim();
    if (!tag) return;
    const cur = meta[id]?.tags ?? [];
    if (cur.some((x) => x.toLowerCase() === tag.toLowerCase())) return;
    patchMeta(id, { tags: [...cur, tag] });
    setTagText("");
  };
  const addNote = (id: string) => {
    if (!noteText.trim()) { toast.error("Write a note first"); return; }
    setNotes((p) => [{ id: `n-${Date.now()}`, customerId: id, text: noteText.trim(), date: REF_DATE }, ...p]);
    setNoteText("");
    toast.success("Note saved");
  };

  const selNotes = selected ? notes.filter((n) => n.customerId === selected.id) : [];
  const selMeta = selected ? meta[selected.id] : undefined;

  return (
    <DashboardPage>
      <PageHeader title="CRM" description="Understand your customers, remember what matters and follow up at the right time." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {(Object.keys(SEGMENT_LABEL) as Segment[]).map((s) => {
          const st = SEG_STYLE[s]; const Icon = st.icon; const active = seg === s;
          return (
            <button key={s} onClick={() => setSeg(active ? "ALL" : s)} className={cn("rounded-2xl border bg-card p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md sm:p-5", active ? "border-primary ring-2 ring-primary/20" : "border-border")}>
              <div className="flex items-start justify-between">
                <div><p className="text-xs font-medium text-muted-foreground">{SEGMENT_LABEL[s]} customers</p><p className="mt-1.5 text-2xl font-bold">{counts[s]}</p></div>
                <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", st.tone)}><Icon className="h-5 w-5" /></div>
              </div>
              <p className="mt-2 text-[11px] text-muted-foreground">{s === "NEW" ? "First booking in the last 60 days" : s === "RETURNING" ? "Booked more than once" : s === "VIP" ? "Lifetime spend $180+" : "No order in 30+ days"}</p>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-sm"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or tag" className="h-9 rounded-xl pl-9 text-xs" /></div>
            {seg !== "ALL" && <Button variant="ghost" size="sm" className="gap-1" onClick={() => setSeg("ALL")}><X className="h-3.5 w-3.5" />Clear: {SEGMENT_LABEL[seg]}</Button>}
          </div>

          {rows.length === 0 ? <EmptyState icon={Search} title="No customers found" description="Adjust the segment or search." /> : (
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead><tr className="border-b border-border/70 bg-muted/40 text-[11px] uppercase tracking-wide text-muted-foreground">
                    <th className="px-4 py-3 font-semibold">Customer</th><th className="px-4 py-3 font-semibold">Segment</th><th className="px-4 py-3 text-right font-semibold">Lifetime value</th>
                    <th className="px-4 py-3 font-semibold">Last order</th><th className="px-4 py-3 font-semibold">Follow-up</th></tr></thead>
                  <tbody>
                    {rows.map((c) => {
                      const s = segmentOf(c);
                      return (
                        <tr key={c.id} onClick={() => setSelected(c)} className="cursor-pointer border-b border-border/50 last:border-0 hover:bg-muted/30">
                          <td className="px-4 py-3"><div className="flex items-center gap-3">
                            <Avatar className="h-9 w-9">{c.avatar && <AvatarImage src={c.avatar} alt={c.name} />}<AvatarFallback className="bg-primary/10 text-[11px] font-bold text-primary">{getInitials(c.name)}</AvatarFallback></Avatar>
                            <div className="min-w-0"><p className="truncate text-sm font-semibold">{c.name}</p><div className="flex flex-wrap gap-1">{(meta[c.id]?.tags ?? []).slice(0, 2).map((t) => <span key={t} className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{t}</span>)}</div></div></div></td>
                          <td className="px-4 py-3"><Badge variant={SEG_STYLE[s].badge}>{SEGMENT_LABEL[s]}</Badge></td>
                          <td className="px-4 py-3 text-right font-bold">{formatCurrency(c.totalSpent)}<p className="text-[10px] font-normal text-muted-foreground">{c.totalBookings} orders</p></td>
                          <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(c.lastServiceDate)}</td>
                          <td className="px-4 py-3 text-xs">{meta[c.id]?.followUp ? <span className="inline-flex items-center gap-1 font-medium text-primary"><CalendarClock className="h-3.5 w-3.5" />{formatDate(meta[c.id].followUp!)}</span> : <span className="text-muted-foreground">—</span>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Panel title="Follow-up reminders" action={<BellRing className="h-4 w-4 text-primary" />}>
            {reminders.length === 0 ? <p className="text-xs text-muted-foreground">No follow-ups scheduled. Open a customer to set one.</p> : (
              <ul className="space-y-3">
                {reminders.map(({ c, date }) => {
                  const diff = daysBetween(REF_DATE, date);
                  return (
                    <li key={c.id}><button onClick={() => setSelected(c)} className="flex w-full items-center justify-between gap-3 rounded-xl border border-border p-3 text-left hover:bg-muted/40">
                      <span className="min-w-0"><span className="block truncate text-sm font-semibold">{c.name}</span><span className="text-[11px] text-muted-foreground">{formatDate(date)}</span></span>
                      <Badge variant={diff < 0 ? "danger" : diff <= 3 ? "warning" : "info"}>{diff < 0 ? `${-diff}d overdue` : diff === 0 ? "Today" : `in ${diff}d`}</Badge></button></li>
                  );
                })}
              </ul>
            )}
          </Panel>
          <Panel title="Retention insights">
            <ul className="space-y-3.5 text-sm">
              <li className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600"><Repeat className="h-4 w-4" /></div><span><b>{repeatRate}%</b> of customers booked again</span></li>
              <li className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600"><CalendarClock className="h-4 w-4" /></div><span>Avg. <b>{avgGap} days</b> between orders</span></li>
              <li className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600"><AlertTriangle className="h-4 w-4" /></div><span><b>{counts.AT_RISK}</b> customer{counts.AT_RISK === 1 ? "" : "s"} at risk — send a discount</span></li>
              <li className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600"><Sparkles className="h-4 w-4" /></div><span>Top customer: <b>{vip.name}</b> ({formatCurrency(vip.totalSpent)})</span></li>
            </ul>
          </Panel>
        </div>
      </div>

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
          {selected && (
            <>
              <SheetHeader className="text-left">
                <div className="flex items-center gap-3">
                  <Avatar className="h-12 w-12">{selected.avatar && <AvatarImage src={selected.avatar} alt={selected.name} />}<AvatarFallback className="bg-primary/10 font-bold text-primary">{getInitials(selected.name)}</AvatarFallback></Avatar>
                  <div><SheetTitle>{selected.name}</SheetTitle><SheetDescription>{selected.email}</SheetDescription></div>
                </div>
              </SheetHeader>

              <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-muted/50 p-3"><p className="text-lg font-bold">{selected.totalBookings}</p><p className="text-[10px] uppercase text-muted-foreground">Orders</p></div>
                <div className="rounded-xl bg-muted/50 p-3"><p className="text-lg font-bold">{formatCurrency(selected.totalSpent)}</p><p className="text-[10px] uppercase text-muted-foreground">Lifetime</p></div>
                <div className="rounded-xl bg-muted/50 p-3"><Badge variant={SEG_STYLE[segmentOf(selected)].badge}>{SEGMENT_LABEL[segmentOf(selected)]}</Badge><p className="mt-1 text-[10px] uppercase text-muted-foreground">Segment</p></div>
              </div>

              <div className="mt-5 flex gap-2">
                <Button className="flex-1 gap-2 rounded-xl" onClick={() => toast.success(`Message sent to ${selected.name}`)}><MessageSquare className="h-4 w-4" />Send message</Button>
                <Button asChild variant="outline" className="rounded-xl"><Link href="/provider/p_messages">Open chat</Link></Button>
              </div>

              <section className="mt-6">
                <h4 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Tags</h4>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(selMeta?.tags ?? []).map((t) => <span key={t} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">{t}<button aria-label={`Remove ${t}`} onClick={() => patchMeta(selected.id, { tags: (selMeta?.tags ?? []).filter((x) => x !== t) })}><X className="h-3 w-3" /></button></span>)}
                  {(selMeta?.tags ?? []).length === 0 && <span className="text-xs text-muted-foreground">No tags yet</span>}
                </div>
                <div className="mt-2 flex gap-2"><Input value={tagText} onChange={(e) => setTagText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addTag(selected.id, tagText)} placeholder="Add a tag" className="h-8 text-xs" /><Button size="sm" variant="outline" onClick={() => addTag(selected.id, tagText)}><Plus className="h-3.5 w-3.5" /></Button></div>
                <div className="mt-2 flex flex-wrap gap-1.5">{SUGGESTED_TAGS.filter((t) => !(selMeta?.tags ?? []).includes(t)).slice(0, 5).map((t) => <button key={t} onClick={() => addTag(selected.id, t)} className="rounded-full border border-dashed border-border px-2 py-0.5 text-[11px] text-muted-foreground hover:border-primary/40 hover:text-primary">+ {t}</button>)}</div>
              </section>

              <section className="mt-6">
                <h4 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Next follow-up</h4>
                <div className="mt-2 flex gap-2">
                  <Input type="date" value={selMeta?.followUp ?? ""} min={REF_DATE} onChange={(e) => patchMeta(selected.id, { followUp: e.target.value || undefined })} className="h-9 text-xs" />
                  {selMeta?.followUp && <Button variant="ghost" size="sm" onClick={() => patchMeta(selected.id, { followUp: undefined })}>Clear</Button>}
                </div>
              </section>

              <section className="mt-6">
                <h4 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Private notes</h4>
                <p className="mt-0.5 text-[11px] text-muted-foreground">Only visible to you and your staff.</p>
                <Textarea value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="e.g. Prefers eco-friendly products" className="mt-2 min-h-[72px] text-sm" />
                <Button size="sm" className="mt-2 gap-1.5 rounded-lg" onClick={() => addNote(selected.id)}><StickyNote className="h-3.5 w-3.5" />Save note</Button>
                <ul className="mt-3 space-y-2">
                  {selNotes.map((n) => (
                    <li key={n.id} className="flex items-start justify-between gap-2 rounded-xl bg-amber-500/10 p-3 text-xs">
                      <div><p>{n.text}</p><p className="mt-1 text-[10px] text-muted-foreground">{formatDate(n.date)}</p></div>
                      <button aria-label="Delete note" className="text-muted-foreground hover:text-destructive" onClick={() => setNotes((p) => p.filter((x) => x.id !== n.id))}><Trash2 className="h-3.5 w-3.5" /></button>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="mt-6 pb-6">
                <h4 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Activity timeline</h4>
                <ol className="mt-3 space-y-4 border-l border-border pl-4">
                  {selected.bookings.map((b) => (
                    <li key={b.orderNumber} className="relative">
                      <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-primary" />
                      <p className="text-sm font-semibold">{b.serviceTitle}</p>
                      <p className="text-[11px] text-muted-foreground">{formatDate(b.date)} · {b.orderNumber} · {formatCurrency(b.amount)}</p>
                      <Badge variant={STATUS_BADGE[b.status] ?? "muted"} className="mt-1">{b.status.charAt(0) + b.status.slice(1).toLowerCase()}</Badge>
                    </li>
                  ))}
                </ol>
              </section>
            </>
          )}
        </SheetContent>
      </Sheet>
    </DashboardPage>
  );
}

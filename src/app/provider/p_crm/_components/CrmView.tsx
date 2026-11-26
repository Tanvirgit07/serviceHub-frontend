"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, BellRing, CalendarClock, ChevronRight, Crown, MessageSquare, Plus, Repeat, Search, Sparkles, StickyNote, Trash2, UserPlus, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DashboardPage } from "@/components/customer/PageHeader";
import type { CustomerRecord } from "@/app/provider/p_customer/_components/PCustomerDetails";
import { INITIAL_CUSTOMERS, META_KEY, NOTES_KEY, SEED_META, SEED_NOTES, SEGMENT_LABEL, SUGGESTED_TAGS, segmentOf, type CrmMeta, type CrmNote, type Segment } from "@/data/provider/crmData";
import { REF_DATE, daysBetween, useLocalStore } from "@/data/provider/shared";
import { formatCurrency, formatDate, getInitials } from "@/data/customerData";
import { cn } from "@/lib/utils";

const SEG_STYLE: Record<Segment, { icon: React.ElementType; tone: string; chip: string; dot: string; hint: string }> = {
  NEW: { icon: UserPlus, tone: "bg-blue-500/10 text-blue-600", chip: "bg-blue-500/10 text-blue-600", dot: "bg-blue-500", hint: "First booking in the last 60 days" },
  RETURNING: { icon: Repeat, tone: "bg-emerald-500/10 text-emerald-600", chip: "bg-emerald-500/10 text-emerald-600", dot: "bg-emerald-500", hint: "Booked more than once" },
  VIP: { icon: Crown, tone: "bg-violet-500/10 text-violet-600", chip: "bg-violet-500/10 text-violet-600", dot: "bg-violet-500", hint: "Lifetime spend $180+" },
  AT_RISK: { icon: AlertTriangle, tone: "bg-rose-500/10 text-rose-600", chip: "bg-rose-500/10 text-rose-600", dot: "bg-rose-500", hint: "No order in 30+ days" },
};
const STATUS_CHIP: Record<string, string> = {
  COMPLETED: "bg-emerald-500/10 text-emerald-600",
  PENDING: "bg-amber-500/10 text-amber-600",
  CONFIRMED: "bg-blue-500/10 text-blue-600",
  CANCELLED: "bg-rose-500/10 text-rose-600",
};

function SegChip({ s }: { s: Segment }) {
  const st = SEG_STYLE[s];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold", st.chip)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", st.dot)} />{SEGMENT_LABEL[s]}
    </span>
  );
}

function SideCard({ icon: Icon, title, description, children }: { icon: React.ElementType; title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
      <div className="flex items-start gap-3 border-b border-border/60 bg-muted/30 px-5 py-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-5 w-5" /></span>
        <div>
          <h2 className="text-base font-bold text-foreground">{title}</h2>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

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

  const INSIGHTS = [
    { icon: Repeat, tone: "bg-emerald-500/10 text-emerald-600", text: <><b>{repeatRate}%</b> of customers booked again</> },
    { icon: CalendarClock, tone: "bg-blue-500/10 text-blue-600", text: <>Avg. <b>{avgGap} days</b> between orders</> },
    { icon: AlertTriangle, tone: "bg-rose-500/10 text-rose-600", text: <><b>{counts.AT_RISK}</b> customer{counts.AT_RISK === 1 ? "" : "s"} at risk — send a discount</> },
    { icon: Sparkles, tone: "bg-violet-500/10 text-violet-600", text: <>Top customer: <b>{vip.name}</b> ({formatCurrency(vip.totalSpent)})</> },
  ];

  return (
    <DashboardPage>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">CRM</h1>
          <p className="mt-1 text-sm text-muted-foreground">Understand your customers, remember what matters and follow up at the right time.</p>
        </div>
        <Button asChild variant="outline" className="h-11 gap-2 rounded-xl px-5 text-sm font-semibold">
          <Link href="/provider/p_customer"><Users className="h-4 w-4" />Customer list</Link>
        </Button>
      </div>

      {/* Segments */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {(Object.keys(SEGMENT_LABEL) as Segment[]).map((s) => {
          const st = SEG_STYLE[s]; const Icon = st.icon; const active = seg === s;
          return (
            <button key={s} onClick={() => setSeg(active ? "ALL" : s)} className={cn("rounded-2xl border bg-card p-4 text-left shadow-2xs transition-all hover:-translate-y-0.5 hover:shadow-md sm:p-5", active ? "border-primary ring-2 ring-primary/20" : "border-border/70")}>
              <div className="flex items-center gap-4">
                <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl", st.tone)}><Icon className="h-5 w-5" /></span>
                <div>
                  <p className="text-2xl font-extrabold leading-none text-foreground">{counts[s]}</p>
                  <p className="mt-1 text-xs font-medium text-muted-foreground">{SEGMENT_LABEL[s]} customers</p>
                </div>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">{st.hint}</p>
            </button>
          );
        })}
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-3">
        {/* Customers */}
        <div className="space-y-4 xl:col-span-2">
          <div className="flex flex-col gap-3 rounded-3xl border border-border/70 bg-card p-4 shadow-2xs sm:flex-row sm:items-center sm:p-5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or tag" aria-label="Search customers" className="h-12 rounded-xl bg-muted/30 pl-11 pr-11 text-sm" />
              {q && (
                <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"><X className="h-4 w-4" /></button>
              )}
            </div>
            {seg !== "ALL" && (
              <Button variant="outline" className="h-12 gap-2 rounded-xl" onClick={() => setSeg("ALL")}><X className="h-4 w-4" />Clear: {SEGMENT_LABEL[seg]}</Button>
            )}
          </div>

          {rows.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground"><Search className="h-7 w-7" /></div>
              <h3 className="mt-4 text-lg font-bold text-foreground">No customers found</h3>
              <p className="mt-1 text-sm text-muted-foreground">Adjust the segment or search.</p>
              <Button variant="outline" className="mt-5 h-10 rounded-xl" onClick={() => { setQ(""); setSeg("ALL"); }}>Reset filters</Button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border/70 bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                      <th className="px-5 py-4 font-semibold">Customer</th>
                      <th className="px-5 py-4 font-semibold">Segment</th>
                      <th className="px-5 py-4 pr-8 text-right font-semibold lg:pr-12">Lifetime value</th>
                      <th className="px-5 py-4 pl-8 font-semibold lg:pl-12">Last order</th>
                      <th className="px-5 py-4 font-semibold">Follow-up</th>
                      <th className="w-10 px-3 py-4" />
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((c) => {
                      const s = segmentOf(c);
                      return (
                        <tr key={c.id} onClick={() => setSelected(c)} className="group cursor-pointer border-b border-border/50 transition-colors last:border-0 hover:bg-muted/30">
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-11 w-11">{c.avatar && <AvatarImage src={c.avatar} alt={c.name} />}<AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">{getInitials(c.name)}</AvatarFallback></Avatar>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-bold text-foreground">{c.name}</p>
                                <div className="mt-0.5 flex flex-wrap gap-1">{(meta[c.id]?.tags ?? []).slice(0, 2).map((t) => <span key={t} className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{t}</span>)}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4"><SegChip s={s} /></td>
                          <td className="px-5 py-4 pr-8 text-right lg:pr-12"><span className="text-base font-extrabold text-foreground">{formatCurrency(c.totalSpent)}</span><p className="text-xs text-muted-foreground">{c.totalBookings} orders</p></td>
                          <td className="px-5 py-4 pl-8 text-sm text-muted-foreground lg:pl-12">{formatDate(c.lastServiceDate)}</td>
                          <td className="px-5 py-4 text-sm">{meta[c.id]?.followUp ? <span className="inline-flex items-center gap-1.5 font-semibold text-primary"><CalendarClock className="h-4 w-4" />{formatDate(meta[c.id].followUp!)}</span> : <span className="text-muted-foreground">—</span>}</td>
                          <td className="px-3 py-4 text-muted-foreground"><ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Side panels */}
        <div className="space-y-6">
          <SideCard icon={BellRing} title="Follow-up reminders" description="Customers you planned to contact">
            {reminders.length === 0 ? <p className="text-sm text-muted-foreground">No follow-ups scheduled. Open a customer to set one.</p> : (
              <ul className="space-y-3">
                {reminders.map(({ c, date }) => {
                  const diff = daysBetween(REF_DATE, date);
                  const chip = diff < 0 ? "bg-rose-500/10 text-rose-600" : diff <= 3 ? "bg-amber-500/10 text-amber-600" : "bg-blue-500/10 text-blue-600";
                  return (
                    <li key={c.id}>
                      <button onClick={() => setSelected(c)} className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border/70 bg-background p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-muted/40">
                        <span className="flex min-w-0 items-center gap-3">
                          <Avatar className="h-10 w-10 shrink-0">{c.avatar && <AvatarImage src={c.avatar} alt={c.name} />}<AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">{getInitials(c.name)}</AvatarFallback></Avatar>
                          <span className="min-w-0"><span className="block truncate text-sm font-semibold">{c.name}</span><span className="text-xs text-muted-foreground">{formatDate(date)}</span></span>
                        </span>
                        <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold", chip)}>{diff < 0 ? `${-diff}d overdue` : diff === 0 ? "Today" : `in ${diff}d`}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </SideCard>

          <SideCard icon={Sparkles} title="Retention insights" description="What your customer data says">
            <ul className="space-y-4">
              {INSIGHTS.map((i, idx) => (
                <li key={idx} className="flex items-center gap-3.5 text-sm">
                  <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", i.tone)}><i.icon className="h-4 w-4" /></span>
                  <span className="leading-snug text-foreground">{i.text}</span>
                </li>
              ))}
            </ul>
          </SideCard>
        </div>
      </div>

      {/* Customer sheet */}
      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent side="right" className="w-full overflow-y-auto p-0 sm:max-w-lg">
          {selected && (
            <>
              <SheetHeader className="bg-muted/30 p-6 text-left">
                <div className="flex items-center gap-4">
                  <Avatar className="h-14 w-14">{selected.avatar && <AvatarImage src={selected.avatar} alt={selected.name} />}<AvatarFallback className="bg-primary/10 text-base font-bold text-primary">{getInitials(selected.name)}</AvatarFallback></Avatar>
                  <div><SheetTitle className="text-xl">{selected.name}</SheetTitle><SheetDescription className="text-sm">{selected.email}</SheetDescription></div>
                </div>
              </SheetHeader>

              <div className="space-y-7 p-6">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-2xl bg-muted/50 p-4"><p className="text-xl font-extrabold">{selected.totalBookings}</p><p className="text-xs text-muted-foreground">Orders</p></div>
                  <div className="rounded-2xl bg-muted/50 p-4"><p className="text-xl font-extrabold">{formatCurrency(selected.totalSpent)}</p><p className="text-xs text-muted-foreground">Lifetime</p></div>
                  <div className="flex flex-col items-center justify-center rounded-2xl bg-muted/50 p-4"><SegChip s={segmentOf(selected)} /><p className="mt-1.5 text-xs text-muted-foreground">Segment</p></div>
                </div>

                <div className="flex gap-3">
                  <Button className="h-11 flex-1 gap-2 rounded-xl text-sm font-semibold" onClick={() => toast.success(`Message sent to ${selected.name}`)}><MessageSquare className="h-4 w-4" />Send message</Button>
                  <Button asChild variant="outline" className="h-11 rounded-xl px-5 text-sm"><Link href="/provider/p_messages">Open chat</Link></Button>
                </div>

                <section>
                  <h4 className="text-sm font-bold text-foreground">Tags</h4>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(selMeta?.tags ?? []).map((t) => <span key={t} className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 py-1 pl-3 pr-2 text-sm font-semibold text-primary">{t}<button aria-label={`Remove ${t}`} onClick={() => patchMeta(selected.id, { tags: (selMeta?.tags ?? []).filter((x) => x !== t) })} className="rounded-full p-0.5 hover:bg-primary/15"><X className="h-3.5 w-3.5" /></button></span>)}
                    {(selMeta?.tags ?? []).length === 0 && <span className="text-sm text-muted-foreground">No tags yet</span>}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Input value={tagText} onChange={(e) => setTagText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(selected.id, tagText); } }} placeholder="Add a tag" className="h-11 rounded-xl text-sm" />
                    <Button variant="outline" className="h-11 w-11 shrink-0 rounded-xl p-0" aria-label="Add tag" onClick={() => addTag(selected.id, tagText)}><Plus className="h-4 w-4" /></Button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">{SUGGESTED_TAGS.filter((t) => !(selMeta?.tags ?? []).includes(t)).slice(0, 5).map((t) => <button key={t} onClick={() => addTag(selected.id, t)} className="rounded-full border border-dashed border-border px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary hover:bg-primary/5 hover:text-primary">+ {t}</button>)}</div>
                </section>

                <section>
                  <h4 className="text-sm font-bold text-foreground">Next follow-up</h4>
                  <div className="mt-3 flex gap-2">
                    <Input type="date" value={selMeta?.followUp ?? ""} min={REF_DATE} onChange={(e) => patchMeta(selected.id, { followUp: e.target.value || undefined })} className="h-11 rounded-xl text-sm" />
                    {selMeta?.followUp && <Button variant="ghost" className="h-11 rounded-xl" onClick={() => patchMeta(selected.id, { followUp: undefined })}>Clear</Button>}
                  </div>
                </section>

                <section>
                  <h4 className="text-sm font-bold text-foreground">Private notes</h4>
                  <p className="mt-0.5 text-xs text-muted-foreground">Only visible to you and your staff.</p>
                  <Textarea value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="e.g. Prefers eco-friendly products" className="mt-3 min-h-[96px] rounded-xl text-sm" />
                  <Button className="mt-3 h-10 gap-2 rounded-xl text-sm" onClick={() => addNote(selected.id)}><StickyNote className="h-4 w-4" />Save note</Button>
                  <ul className="mt-4 space-y-2.5">
                    {selNotes.map((n) => (
                      <li key={n.id} className="flex items-start justify-between gap-3 rounded-2xl bg-amber-500/10 p-4 text-sm">
                        <div><p className="leading-relaxed text-foreground">{n.text}</p><p className="mt-1.5 text-xs text-muted-foreground">{formatDate(n.date)}</p></div>
                        <button aria-label="Delete note" className="rounded-lg p-1 text-muted-foreground hover:bg-background/60 hover:text-destructive" onClick={() => setNotes((p) => p.filter((x) => x.id !== n.id))}><Trash2 className="h-4 w-4" /></button>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="pb-4">
                  <h4 className="text-sm font-bold text-foreground">Activity timeline</h4>
                  <ol className="mt-4 space-y-5 border-l-2 border-border pl-5">
                    {selected.bookings.map((b) => (
                      <li key={b.orderNumber} className="relative">
                        <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-card bg-primary" />
                        <p className="text-sm font-semibold text-foreground">{b.serviceTitle}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">{formatDate(b.date)} · {b.orderNumber} · {formatCurrency(b.amount)}</p>
                        <span className={cn("mt-1.5 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold", STATUS_CHIP[b.status] ?? "bg-muted text-muted-foreground")}>{b.status.charAt(0) + b.status.slice(1).toLowerCase()}</span>
                      </li>
                    ))}
                  </ol>
                </section>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </DashboardPage>
  );
}

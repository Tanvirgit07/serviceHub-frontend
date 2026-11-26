"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Flag, MessageSquareReply, Search, Send, Star as StarIcon, ThumbsUp, X, Award, Clock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DashboardPage } from "@/components/customer/PageHeader";
import { Stars } from "@/components/customer/Stars";
import { PROVIDER_REVIEWS, REVIEW_REPLIES_KEY, REVIEW_REPORTS_KEY, SEED_REPLIES } from "@/data/provider/reviewsData";
import { useLocalStore } from "@/data/provider/shared";
import { formatDate, getInitials } from "@/data/customerData";
import { cn } from "@/lib/utils";

type StarFilter = "ALL" | "5" | "4" | "3" | "LOW";
type Replied = "ALL" | "REPLIED" | "UNREPLIED";

const STAR_TABS: { id: StarFilter; label: string }[] = [
  { id: "ALL", label: "All" }, { id: "5", label: "5 ★" }, { id: "4", label: "4 ★" }, { id: "3", label: "3 ★" }, { id: "LOW", label: "2 ★ & below" },
];

export default function Reviews() {
  const [replies, setReplies] = useLocalStore<Record<string, string>>(REVIEW_REPLIES_KEY, SEED_REPLIES);
  const [reports, setReports] = useLocalStore<string[]>(REVIEW_REPORTS_KEY, []);
  const [stars, setStars] = useState<StarFilter>("ALL");
  const [replied, setReplied] = useState<Replied>("ALL");
  const [service, setService] = useState("ALL");
  const [query, setQuery] = useState("");
  const [drafting, setDrafting] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const all = PROVIDER_REVIEWS;
  const avg = all.reduce((s, r) => s + r.rating, 0) / all.length;
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, count: all.filter((r) => r.rating === n).length }));
  const repliedCount = all.filter((r) => replies[r.id]).length;
  const responseRate = Math.round((repliedCount / all.length) * 100);
  const positive = Math.round((all.filter((r) => r.rating >= 4).length / all.length) * 100);
  const services = Array.from(new Set(all.map((r) => r.service)));

  const starCount = (id: StarFilter) => (id === "ALL" ? all.length : id === "LOW" ? all.filter((r) => r.rating <= 2).length : all.filter((r) => r.rating === Number(id)).length);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter((r) =>
      (stars === "ALL" || (stars === "LOW" ? r.rating <= 2 : r.rating === Number(stars))) &&
      (replied === "ALL" || (replied === "REPLIED") === !!replies[r.id]) &&
      (service === "ALL" || r.service === service) &&
      (!q || `${r.customer} ${r.comment} ${r.service} ${r.orderNumber}`.toLowerCase().includes(q)));
  }, [all, stars, replied, service, replies, query]);

  const hasFilters = stars !== "ALL" || replied !== "ALL" || service !== "ALL" || query !== "";
  const reset = () => { setStars("ALL"); setReplied("ALL"); setService("ALL"); setQuery(""); };

  const saveReply = (id: string) => {
    if (!draft.trim()) { toast.error("Write a reply first"); return; }
    setReplies((p) => ({ ...p, [id]: draft.trim() }));
    setDrafting(null); setDraft("");
    toast.success("Reply published");
  };
  const report = (id: string) => {
    if (reports.includes(id)) return;
    setReports((p) => [...p, id]);
    toast.success("Review reported to ServiceHub for moderation");
  };

  const STATS = [
    { icon: StarIcon, label: "Average rating", value: avg.toFixed(1) },
    { icon: Award, label: "Total reviews", value: String(all.length) },
    { icon: ThumbsUp, label: "Positive (4★+)", value: `${positive}%` },
    { icon: Clock, label: "Need a reply", value: String(all.length - repliedCount) },
  ];

  return (
    <DashboardPage>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Reviews</h1>
          <p className="mt-1 text-sm text-muted-foreground">Customer feedback across all of your services.</p>
        </div>
        <Button className="h-11 gap-2 rounded-xl px-5 text-sm font-semibold shadow-sm" onClick={() => toast.success("Review request sent to 6 recent customers")}><Send className="h-4 w-4" />Request reviews</Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.label} className="flex items-center gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-2xs sm:p-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><s.icon className="h-5 w-5" /></span>
            <div><p className="text-2xl font-extrabold leading-none text-foreground">{s.value}</p><p className="mt-1 text-xs text-muted-foreground">{s.label}</p></div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs lg:col-span-2">
          <div className="flex items-center gap-3 border-b border-border/60 bg-muted/30 px-6 py-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><StarIcon className="h-5 w-5" /></span>
            <div><h2 className="text-base font-bold text-foreground">Rating breakdown</h2><p className="text-sm text-muted-foreground">How customers rate your work</p></div>
          </div>
          <div className="flex flex-col items-center gap-6 p-6 sm:flex-row sm:gap-10">
            <div className="text-center">
              <p className="text-6xl font-extrabold tracking-tight text-foreground">{avg.toFixed(1)}</p>
              <Stars value={avg} size="lg" className="mt-2 justify-center" />
              <p className="mt-1 text-sm text-muted-foreground">{all.length} reviews</p>
            </div>
            <ul className="w-full flex-1 space-y-2.5">
              {dist.map((d) => (
                <li key={d.n} className="flex items-center gap-3 text-sm">
                  <span className="flex w-8 items-center gap-1 font-semibold">{d.n}<StarIcon className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /></span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: `${(d.count / all.length) * 100}%` }} /></div>
                  <span className="w-6 text-right text-muted-foreground">{d.count}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
          <div className="flex items-center gap-3 border-b border-border/60 bg-muted/30 px-6 py-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><MessageSquareReply className="h-5 w-5" /></span>
            <div><h2 className="text-base font-bold text-foreground">Response rate</h2><p className="text-sm text-muted-foreground">Replying builds trust</p></div>
          </div>
          <div className="p-6">
            <p className="text-5xl font-extrabold tracking-tight text-foreground">{responseRate}%</p>
            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${responseRate}%` }} /></div>
            <p className="mt-3 text-sm text-muted-foreground">{repliedCount} of {all.length} reviews answered</p>
          </div>
        </section>
      </div>

      <div className="space-y-4 rounded-3xl border border-border/70 bg-card p-4 shadow-2xs sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by customer, comment, service or order..." aria-label="Search reviews" className="h-12 rounded-xl bg-muted/30 pl-11 pr-11 text-sm" />
            {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"><X className="h-4 w-4" /></button>}
          </div>
          <div className="flex flex-wrap gap-3">
            <Select value={replied} onValueChange={(v) => setReplied(v as Replied)}>
              <SelectTrigger aria-label="Reply status" className="h-12 w-[190px] rounded-xl text-sm"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="ALL">Replied &amp; unreplied</SelectItem><SelectItem value="REPLIED">Replied</SelectItem><SelectItem value="UNREPLIED">Needs reply</SelectItem></SelectContent>
            </Select>
            <Select value={service} onValueChange={setService}>
              <SelectTrigger aria-label="Service" className="h-12 w-[230px] rounded-xl text-sm"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="ALL">All services</SelectItem>{services.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {STAR_TABS.map((t) => (
              <button key={t.id} type="button" onClick={() => setStars(t.id)}
                className={cn("inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all",
                  stars === t.id ? "border-primary bg-primary text-primary-foreground shadow-sm" : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground")}>
                {t.label}
                <span className={cn("rounded-full px-2 py-0.5 text-xs leading-none", stars === t.id ? "bg-primary-foreground/20" : "bg-muted")}>{starCount(t.id)}</span>
              </button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            Showing <span className="font-bold text-foreground">{filtered.length}</span> of {all.length}
            {hasFilters && <button type="button" onClick={reset} className="ml-3 inline-flex items-center gap-1 font-semibold text-primary hover:underline"><X className="h-3.5 w-3.5" />Clear filters</button>}
          </p>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground"><StarIcon className="h-7 w-7" /></div>
          <h3 className="mt-4 text-lg font-bold text-foreground">No reviews match your filters</h3>
          <p className="mt-1 text-sm text-muted-foreground">Try a different search or rating.</p>
          <Button variant="outline" className="mt-5 h-10 rounded-xl" onClick={reset}>Reset filters</Button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((r) => (
            <article key={r.id} className="rounded-3xl border border-border/70 bg-card p-5 shadow-2xs transition-all hover:shadow-md sm:p-6">
              <div className="flex items-start gap-4">
                <Avatar className="h-12 w-12 border border-border"><AvatarImage src={r.avatar} alt={r.customer} /><AvatarFallback className="bg-primary/10 text-sm font-bold text-primary">{getInitials(r.customer)}</AvatarFallback></Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <p className="text-base font-bold text-foreground">{r.customer}</p>
                    <Stars value={r.rating} />
                    <span className="text-sm text-muted-foreground">{formatDate(r.date)}</span>
                    {reports.includes(r.id) && <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-bold text-amber-600"><span className="h-1.5 w-1.5 rounded-full bg-amber-500" />Reported</span>}
                    {!replies[r.id] && <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary"><span className="h-1.5 w-1.5 rounded-full bg-primary" />Needs reply</span>}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{r.service} · <Link href="/provider/p_orders" className="font-mono hover:text-primary hover:underline">{r.orderNumber}</Link></p>
                  <p className="mt-3 text-base leading-relaxed text-foreground">{r.comment}</p>

                  {replies[r.id] && drafting !== r.id && (
                    <div className="mt-4 rounded-2xl border-l-4 border-primary bg-primary/5 p-4">
                      <p className="text-xs font-bold uppercase tracking-wide text-primary">Your reply</p>
                      <p className="mt-1 text-sm leading-relaxed text-foreground">{replies[r.id]}</p>
                    </div>
                  )}

                  {drafting === r.id && (
                    <div className="mt-4 space-y-3">
                      <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a public reply…" autoFocus className="min-h-[110px] rounded-xl text-sm" />
                      <div className="flex gap-2"><Button className="h-10 rounded-xl px-5" onClick={() => saveReply(r.id)}>Publish reply</Button><Button variant="ghost" className="h-10 rounded-xl" onClick={() => { setDrafting(null); setDraft(""); }}>Cancel</Button></div>
                    </div>
                  )}

                  {drafting !== r.id && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button variant="outline" className="h-10 gap-2 rounded-xl" onClick={() => { setDrafting(r.id); setDraft(replies[r.id] ?? ""); }}><MessageSquareReply className="h-4 w-4" />{replies[r.id] ? "Edit reply" : "Reply"}</Button>
                      <Button variant="ghost" className="h-10 gap-2 rounded-xl text-muted-foreground" disabled={reports.includes(r.id)} onClick={() => report(r.id)}><Flag className="h-4 w-4" />{reports.includes(r.id) ? "Reported" : "Report"}</Button>
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </DashboardPage>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Flag, MessageSquareReply, Send, Star as StarIcon, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { Stars } from "@/components/customer/Stars";
import { Panel } from "@/components/provider-p2/Panel";
import { PROVIDER_REVIEWS, REVIEW_REPLIES_KEY, REVIEW_REPORTS_KEY, SEED_REPLIES } from "@/data/provider/reviewsData";
import { useLocalStore } from "@/data/provider/shared";
import { formatDate, getInitials } from "@/data/customerData";

export default function Reviews() {
  const [replies, setReplies] = useLocalStore<Record<string, string>>(REVIEW_REPLIES_KEY, SEED_REPLIES);
  const [reports, setReports] = useLocalStore<string[]>(REVIEW_REPORTS_KEY, []);
  const [stars, setStars] = useState<"ALL" | "5" | "4" | "3" | "LOW">("ALL");
  const [replied, setReplied] = useState<"ALL" | "REPLIED" | "UNREPLIED">("ALL");
  const [service, setService] = useState("ALL");
  const [drafting, setDrafting] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const all = PROVIDER_REVIEWS;
  const avg = all.reduce((s, r) => s + r.rating, 0) / all.length;
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, count: all.filter((r) => r.rating === n).length }));
  const repliedCount = all.filter((r) => replies[r.id]).length;
  const responseRate = Math.round((repliedCount / all.length) * 100);
  const services = Array.from(new Set(all.map((r) => r.service)));

  const filtered = useMemo(
    () => all.filter((r) =>
      (stars === "ALL" || (stars === "LOW" ? r.rating <= 2 : r.rating === Number(stars))) &&
      (replied === "ALL" || (replied === "REPLIED") === !!replies[r.id]) &&
      (service === "ALL" || r.service === service)),
    [all, stars, replied, service, replies]
  );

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

  const sel = "h-9 rounded-xl border border-input bg-card px-3 text-xs font-medium outline-none focus:ring-2 focus:ring-ring/40";

  return (
    <DashboardPage>
      <PageHeader title="Reviews" description="Customer feedback across all of your services."
        actions={<Button variant="outline" className="gap-2 rounded-xl" onClick={() => toast.success("Review request sent to 6 recent customers")}><Send className="h-4 w-4" />Request reviews</Button>} />

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Overall rating" className="lg:col-span-1">
          <div className="flex items-center gap-5">
            <div className="text-center">
              <p className="text-5xl font-bold tracking-tight">{avg.toFixed(1)}</p>
              <Stars value={avg} size="md" className="mt-1" />
              <p className="mt-1 text-[11px] text-muted-foreground">{all.length} reviews</p>
            </div>
            <ul className="flex-1 space-y-1.5">
              {dist.map((d) => (
                <li key={d.n} className="flex items-center gap-2 text-[11px]">
                  <span className="w-3 font-semibold">{d.n}</span><StarIcon className="h-3 w-3 fill-amber-400 text-amber-400" />
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-amber-400" style={{ width: `${(d.count / all.length) * 100}%` }} /></div>
                  <span className="w-4 text-right text-muted-foreground">{d.count}</span>
                </li>
              ))}
            </ul>
          </div>
        </Panel>
        <Panel title="Response rate" description="Replying builds trust with future customers" className="lg:col-span-1">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary"><MessageSquareReply className="h-7 w-7" /></div>
            <div><p className="text-3xl font-bold">{responseRate}%</p><p className="text-xs text-muted-foreground">{repliedCount} of {all.length} reviews answered</p></div>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${responseRate}%` }} /></div>
        </Panel>
        <Panel title="Highlights" className="lg:col-span-1">
          <ul className="space-y-3 text-sm">
            <li className="flex items-center gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600"><ThumbsUp className="h-4 w-4" /></div><span><b>{Math.round((all.filter((r) => r.rating >= 4).length / all.length) * 100)}%</b> positive reviews (4★+)</span></li>
            <li className="flex items-center gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600"><MessageSquareReply className="h-4 w-4" /></div><span><b>{all.length - repliedCount}</b> reviews waiting for your reply</span></li>
          </ul>
        </Panel>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Rating" className={sel} value={stars} onChange={(e) => setStars(e.target.value as typeof stars)}>
          <option value="ALL">All ratings</option><option value="5">5 stars</option><option value="4">4 stars</option><option value="3">3 stars</option><option value="LOW">2 stars & below</option>
        </select>
        <select aria-label="Replied" className={sel} value={replied} onChange={(e) => setReplied(e.target.value as typeof replied)}>
          <option value="ALL">Replied & unreplied</option><option value="REPLIED">Replied</option><option value="UNREPLIED">Needs reply</option>
        </select>
        <select aria-label="Service" className={`${sel} max-w-[240px]`} value={service} onChange={(e) => setService(e.target.value)}>
          <option value="ALL">All services</option>{services.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <span className="ml-auto text-xs text-muted-foreground">{filtered.length} review{filtered.length === 1 ? "" : "s"}</span>
      </div>

      {filtered.length === 0 ? <EmptyState icon={StarIcon} title="No reviews match your filters" /> : (
        <div className="space-y-4">
          {filtered.map((r) => (
            <article key={r.id} className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <div className="flex items-start gap-3">
                <Avatar className="h-10 w-10"><AvatarImage src={r.avatar} alt={r.customer} /><AvatarFallback className="bg-primary/10 text-xs font-bold text-primary">{getInitials(r.customer)}</AvatarFallback></Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <p className="text-sm font-semibold">{r.customer}</p><Stars value={r.rating} /><span className="text-[11px] text-muted-foreground">{formatDate(r.date)}</span>
                    {reports.includes(r.id) && <Badge variant="warning">Reported</Badge>}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{r.service} · <Link href="/provider/p_orders" className="font-mono hover:text-primary hover:underline">{r.orderNumber}</Link></p>
                  <p className="mt-3 text-sm leading-relaxed">{r.comment}</p>

                  {replies[r.id] && drafting !== r.id && (
                    <div className="mt-4 rounded-xl border-l-2 border-primary bg-primary/5 p-3">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-primary">Your reply</p>
                      <p className="mt-1 text-sm">{replies[r.id]}</p>
                    </div>
                  )}

                  {drafting === r.id && (
                    <div className="mt-4 space-y-2">
                      <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Write a public reply…" autoFocus />
                      <div className="flex gap-2"><Button size="sm" className="rounded-lg" onClick={() => saveReply(r.id)}>Publish reply</Button><Button size="sm" variant="ghost" onClick={() => { setDrafting(null); setDraft(""); }}>Cancel</Button></div>
                    </div>
                  )}

                  {drafting !== r.id && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" className="gap-1.5 rounded-lg" onClick={() => { setDrafting(r.id); setDraft(replies[r.id] ?? ""); }}><MessageSquareReply className="h-3.5 w-3.5" />{replies[r.id] ? "Edit reply" : "Reply"}</Button>
                      <Button size="sm" variant="ghost" className="gap-1.5 rounded-lg text-muted-foreground" disabled={reports.includes(r.id)} onClick={() => report(r.id)}><Flag className="h-3.5 w-3.5" />{reports.includes(r.id) ? "Reported" : "Report"}</Button>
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

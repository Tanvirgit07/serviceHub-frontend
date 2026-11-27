"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileText, Loader2, Paperclip, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import RichText from "@/components/shared/RichText";
import { cn } from "@/lib/utils";
import { useDispute, useSupportMutations } from "@/features/support/hooks";
import { DISPUTE_CHIP, DISPUTE_LABEL, RESOLUTION_LABEL, textToHtml, when } from "./helpers";

/** One dispute: summary, shared conversation with the other party and support, evidence, timeline and the decision. */
export default function DisputeThreadLive({ disputeRef, backHref, myRole }: { disputeRef: string; backHref: string; myRole: "CUSTOMER" | "PROVIDER" }) {
  const q = useDispute(disputeRef);
  const { disputeMessage, evidence } = useSupportMutations();
  const [text, setText] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const d = q.data;

  if (q.isLoading) return <div className="flex min-h-[40vh] items-center justify-center gap-2 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Loading dispute…</div>;
  if (q.isError || !d) {
    const notFound = (q.error as { status?: number } | null)?.status === 404;
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h2 className="text-xl font-bold">{notFound ? "Dispute not found" : "Couldn't load this dispute"}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{notFound ? "It may belong to another account, or the link is wrong." : "Please try again."}</p>
        <div className="mt-5 flex justify-center gap-2">{!notFound && <Button variant="outline" onClick={() => q.refetch()}>Try again</Button>}<Button asChild><Link href={backHref}>Back to support</Link></Button></div>
      </div>
    );
  }

  const resolved = d.status === "RESOLVED";
  const other = myRole === "CUSTOMER" ? d.provider.name : d.customer.name;
  const send = () => {
    if (!text.trim()) return toast.error("Write a message first");
    disputeMessage.mutate({ ref: d.id, body: textToHtml(text) }, { onSuccess: () => setText("") });
  };

  return (
    <div className="space-y-5">
      <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Back to support</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{d.reasonLabel} · {d.order.service}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{d.number} · Order {d.order.number} · with {other} · opened {when(d.createdAt)}</p>
        </div>
        <span className={cn("rounded-full px-3 py-1 text-xs font-bold", DISPUTE_CHIP[d.status])}>{DISPUTE_LABEL[d.status]}</span>
      </div>

      {resolved && d.resolution && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5">
          <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300">Decision: {RESOLUTION_LABEL[d.resolution]}{d.resolutionAmount ? ` · ${d.resolutionAmount.toFixed(2)} refunded` : ""}</p>
          {d.resolutionNote && <RichText html={d.resolutionNote} className="mt-2 text-sm" />}
          {d.resolvedAt && <p className="mt-2 text-xs text-muted-foreground">{when(d.resolvedAt)}</p>}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-4">
          <div className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            {d.messages.map((m) => {
              const mine = m.authorRole === myRole;
              const staff = m.authorRole === "ADMIN";
              return (
                <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                  <div className="max-w-[85%]">
                    <div className={cn("rounded-2xl px-4 py-2.5 text-sm", mine ? "rounded-br-sm bg-primary text-primary-foreground" : staff ? "rounded-bl-sm border border-primary/30 bg-primary/5" : "rounded-bl-sm border border-border bg-muted/40")}>
                      <RichText html={m.body} className={cn(mine && "[&_a]:text-primary-foreground")} />
                    </div>
                    <p className={cn("mt-1 text-[11px] text-muted-foreground", mine && "text-right")}>{mine ? "You" : staff ? "ServiceHub Support" : m.authorName} · {when(m.createdAt)}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {resolved ? <p className="rounded-xl border border-border bg-muted/30 p-4 text-center text-sm text-muted-foreground">This dispute is resolved. Contact support if something is still wrong.</p> : (
            <div className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
              <Textarea value={text} maxLength={5000} onChange={(e) => setText(e.target.value)} placeholder="Add your version or reply to support…" aria-label="Message" className="min-h-[100px] rounded-xl" />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <>
                  <input ref={fileRef} type="file" hidden accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => { const f = e.target.files?.[0]; if (f) evidence.mutate({ ref: d.id, file: f }); e.target.value = ""; }} />
                  <Button type="button" variant="outline" size="sm" className="gap-1.5 rounded-xl" disabled={evidence.isPending} onClick={() => fileRef.current?.click()}>{evidence.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}Add evidence</Button>
                </>
                <Button className="h-10 gap-2 rounded-xl px-5" disabled={disputeMessage.isPending || !text.trim()} onClick={send}>{disputeMessage.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Send</Button>
              </div>
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <h2 className="text-sm font-bold">Evidence ({d.evidence.length})</h2>
            {d.evidence.length === 0 ? <p className="mt-2 text-xs text-muted-foreground">Nothing attached yet. Photos, receipts or screenshots help us decide faster.</p> : (
              <ul className="mt-2 space-y-1.5">{d.evidence.map((e) => (
                <li key={e.id}><a href={e.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-muted"><FileText className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="min-w-0 flex-1 truncate">{e.fileName}</span><span className="text-[10px] text-muted-foreground">{e.uploaderRole === myRole ? "you" : "other side"}</span></a></li>
              ))}</ul>
            )}
          </div>
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <h2 className="text-sm font-bold">Timeline</h2>
            <ol className="mt-2 space-y-2.5 border-l border-border pl-4">{d.timeline.map((t) => (
              <li key={t.id} className="relative text-xs"><span className="absolute -left-[21px] top-1 h-2 w-2 rounded-full bg-primary" /><p className="font-medium">{t.label}</p><p className="text-muted-foreground">{when(t.createdAt)}</p></li>
            ))}</ol>
          </div>
        </aside>
      </div>
    </div>
  );
}

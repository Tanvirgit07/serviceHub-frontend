"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2, Send, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import RichText from "@/components/shared/RichText";
import { cn } from "@/lib/utils";
import { useSupportMutations, useTicket } from "@/features/support/hooks";
import type { Attachment } from "@/features/support/api";
import { AttachmentLinks, AttachmentPicker } from "./Attachments";
import { TICKET_CHIP, TICKET_LABEL, textToHtml, when } from "./helpers";

/** One ticket: conversation, reply box (with attachments), close with a rating. Used on the customer and provider side. */
export default function TicketThreadLive({ ticketRef, backHref, myRole }: { ticketRef: string; backHref: string; myRole: "CUSTOMER" | "PROVIDER" }) {
  const q = useTicket(ticketRef);
  const { reply, close } = useSupportMutations();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<Attachment[]>([]);
  const [rating, setRating] = useState(0);
  const t = q.data;

  if (q.isLoading) {
    return (
      <div className="space-y-5">
        <div className="h-4 w-28 animate-pulse rounded bg-muted" />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <div className="h-7 w-72 max-w-full animate-pulse rounded bg-muted" />
            <div className="h-4 w-56 animate-pulse rounded bg-muted/60" />
          </div>
          <div className="h-6 w-24 animate-pulse rounded-full bg-muted" />
        </div>
        <div className="space-y-4 rounded-xl border border-border bg-card p-5">
          <div className="flex justify-end"><div className="h-16 w-2/3 animate-pulse rounded-xl bg-muted/70" /></div>
          <div className="flex justify-start"><div className="h-20 w-3/4 animate-pulse rounded-xl bg-muted/50" /></div>
        </div>
        <div className="space-y-3 rounded-xl border border-border bg-card p-5">
          <div className="h-28 w-full animate-pulse rounded-md bg-muted/50" />
          <div className="flex justify-end"><div className="h-10 w-28 animate-pulse rounded-md bg-muted" /></div>
        </div>
      </div>
    );
  }
  if (q.isError || !t) {
    const notFound = (q.error as { status?: number } | null)?.status === 404;
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h2 className="text-xl font-bold">{notFound ? "Ticket not found" : "Couldn't load this ticket"}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{notFound ? "It may belong to another account, or the link is wrong." : "Please try again."}</p>
        <div className="mt-5 flex justify-center gap-2">{!notFound && <Button variant="outline" onClick={() => q.refetch()}>Try again</Button>}<Button asChild><Link href={backHref}>Back to support</Link></Button></div>
      </div>
    );
  }

  const closed = t.status === "CLOSED";
  const send = () => {
    if (!text.trim()) return toast.error("Write a message first");
    reply.mutate({ ref: t.number, body: textToHtml(text), attachments: files }, { onSuccess: () => { setText(""); setFiles([]); } });
  };

  return (
    <div className="space-y-5">
      <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Back to support</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{t.subject}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t.number} · {t.category}{t.order ? ` · Order ${t.order.number}` : ""} · opened {when(t.createdAt)}</p>
        </div>
        <span className={cn("rounded-full px-3 py-1 text-xs font-bold", TICKET_CHIP[t.status])}>{TICKET_LABEL[t.status]}</span>
      </div>

      <div className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
        {t.messages.map((m) => {
          const mine = m.authorRole === myRole;
          return (
            <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
              <div className="max-w-[85%]">
                <div className={cn("rounded-2xl px-4 py-2.5 text-sm", mine ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm border border-border bg-muted/40")}>
                  <RichText html={m.body} className={cn("rich-text", mine && "[&_a]:text-primary-foreground")} />
                  <AttachmentLinks items={m.attachments} />
                </div>
                <p className={cn("mt-1 text-[11px] text-muted-foreground", mine && "text-right")}>{mine ? "You" : m.authorName} · {when(m.createdAt)}</p>
              </div>
            </div>
          );
        })}
      </div>

      {t.status === "RESOLVED" && !closed && <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">Marked as resolved. If it isn&apos;t, reply below and we&apos;ll reopen it.</p>}
      {closed ? (
        <div className="rounded-2xl border border-border bg-muted/30 p-5 text-center text-sm text-muted-foreground">
          <CheckCircle2 className="mx-auto mb-2 h-5 w-5 text-emerald-600" />This ticket is closed.{t.csat ? ` You rated the help ${t.csat}/5.` : ""} Need more help? <Link href={backHref} className="font-semibold text-primary hover:underline">Open a new ticket</Link>.
        </div>
      ) : (
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
          <Textarea value={text} maxLength={5000} onChange={(e) => setText(e.target.value)} placeholder="Write a reply…" aria-label="Reply" className="min-h-[110px] rounded-xl" />
          <AttachmentPicker value={files} onChange={setFiles} disabled={reply.isPending} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Done? Rate our help</span>
              {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-label={`${n} stars`} onClick={() => setRating(n)}><Star className={cn("h-4 w-4", n <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40")} /></button>)}
              <Button type="button" variant="outline" size="sm" className="ml-1 rounded-xl" disabled={close.isPending} onClick={() => close.mutate({ ref: t.number, csat: rating || undefined })}>Close ticket</Button>
            </div>
            <Button className="h-10 gap-2 rounded-xl px-5" disabled={reply.isPending || !text.trim()} onClick={send}>{reply.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Send reply</Button>
          </div>
        </div>
      )}
    </div>
  );
}

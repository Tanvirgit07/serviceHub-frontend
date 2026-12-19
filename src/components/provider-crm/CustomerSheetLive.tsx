"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  Check,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  StickyNote,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { getInitials } from "@/data/customerData";
import { cn } from "@/lib/utils";
import { useCrmActions, useCustomer } from "@/features/provider-crm/hooks";
import { SEGMENT_LABEL, type Segment } from "@/features/provider-crm/api";
import { formatMoney } from "@/lib/currency";

export const SEG_CHIP: Record<Segment, string> = {
  VIP: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  REGULAR: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  NEW: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  AT_RISK: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  LAPSED: "bg-muted text-muted-foreground",
};
export const SegChip = ({ s }: { s: Segment }) => (
  <span className={cn("inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold", SEG_CHIP[s])}>
    {SEGMENT_LABEL[s]}
  </span>
);
const SUGGESTED = ["prefers morning", "ac service", "pays cash", "needs reminder", "referral"];
export const money = (n: number) =>
  formatMoney(n, { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
export const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });
const STATUS_CHIP: Record<string, string> = {
  COMPLETED: "bg-emerald-500/10 text-emerald-600",
  PENDING: "bg-amber-500/10 text-amber-600",
  CONFIRMED: "bg-blue-500/10 text-blue-600",
  IN_PROGRESS: "bg-blue-500/10 text-blue-600",
  CANCELLED: "bg-rose-500/10 text-rose-600",
  NO_SHOW: "bg-rose-500/10 text-rose-600",
};

/** Side panel for one customer: numbers, orders, private notes, follow-ups and tags. Everything here is private to the provider. */
export default function CustomerSheetLive({
  customerId,
  onClose,
}: {
  customerId: string | null;
  onClose: () => void;
}) {
  const q = useCustomer(customerId);
  const act = useCrmActions();
  const [note, setNote] = useState("");
  const [fText, setFText] = useState("");
  const [fDate, setFDate] = useState("");
  const [tag, setTag] = useState("");
  const c = q.data;

  const addTag = (t: string) => {
    const v = t.trim().toLowerCase();
    if (!c || v.length < 2 || c.tags.includes(v)) return;
    act.setTags.mutate({ id: c.id, tags: [...c.tags, v] });
    setTag("");
  };
  const addFollowUp = () => {
    if (!c) return;
    if (fText.trim().length < 2) return toast.error("Say what the follow-up is about");
    if (!fDate) return toast.error("Pick a date");
    act.addFollowUp.mutate(
      { id: c.id, dueAt: new Date(`${fDate}T09:00:00`).toISOString(), note: fText.trim() },
      {
        onSuccess: () => {
          setFText("");
          setFDate("");
        },
      },
    );
  };

  return (
    <Sheet open={!!customerId} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader className="text-left">
          <SheetTitle>{c?.name ?? "Customer"}</SheetTitle>
          <SheetDescription>
            Private to your business — customers never see notes, tags or follow-ups.
          </SheetDescription>
        </SheetHeader>
        {q.isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : q.isError || !c ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            Couldn&apos;t load this customer.{" "}
            <button type="button" className="font-semibold text-primary hover:underline" onClick={() => q.refetch()}>
              Try again
            </button>
          </p>
        ) : (
          <div className="mt-5 space-y-6">
            <div className="flex items-center gap-4">
              <Avatar className="h-12 w-12 border border-border">
                <AvatarImage src={c.avatarUrl ?? undefined} alt={c.name} />
                <AvatarFallback>{getInitials(c.name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-bold">{c.name}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <SegChip s={c.segment} />
                  <span className="text-xs text-muted-foreground">customer since {day(c.firstOrderAt)}</span>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm" className="gap-1.5 rounded-md">
                <Link href={`/provider/p_messages?customer=${c.id}`}>
                  <MessageCircle className="h-4 w-4" />
                  Message
                </Link>
              </Button>
              {c.phone && (
                <Button asChild variant="outline" size="sm" className="gap-1.5 rounded-md">
                  <a href={`tel:${c.phone}`}>
                    <Phone className="h-4 w-4" />
                    {c.phone}
                  </a>
                </Button>
              )}
              <Button asChild variant="outline" size="sm" className="gap-1.5 rounded-md">
                <a href={`mailto:${c.email}`}>
                  <Mail className="h-4 w-4" />
                  Email
                </a>
              </Button>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                ["Lifetime value", money(c.lifetimeValue)],
                ["Bookings", String(c.orders)],
                ["Avg. order", money(c.averageOrder)],
              ].map(([l, v]) => (
                <div key={l} className="rounded-md border border-border/80 p-3">
                  <p className="text-base font-bold tabular-nums">{v}</p>
                  <p className="text-[11px] text-muted-foreground">{l}</p>
                </div>
              ))}
            </div>

            <section className="space-y-2">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Tag className="h-4 w-4 text-muted-foreground" />
                Tags
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {c.tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 rounded bg-muted py-1 pl-2.5 pr-1.5 text-xs font-medium text-foreground"
                  >
                    {t}
                    <button
                      type="button"
                      aria-label={`Remove ${t}`}
                      onClick={() => act.setTags.mutate({ id: c.id, tags: c.tags.filter((x) => x !== t) })}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                {c.tags.length === 0 && <span className="text-xs text-muted-foreground">No tags yet.</span>}
              </div>
              <div className="flex gap-2">
                <Input
                  value={tag}
                  maxLength={30}
                  onChange={(e) => setTag(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addTag(tag)}
                  placeholder="Add a tag..."
                  className="h-9 rounded-md text-sm"
                />
                <Button size="sm" className="rounded-md" onClick={() => addTag(tag)}>
                  Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED.filter((t) => !c.tags.includes(t)).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => addTag(t)}
                    className="rounded border border-dashed border-border px-2.5 py-0.5 text-[11px] text-muted-foreground hover:border-foreground hover:text-foreground"
                  >
                    + {t}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <CalendarClock className="h-4 w-4 text-muted-foreground" />
                Follow-ups
              </h3>
              {c.followUps.length === 0 && <p className="text-xs text-muted-foreground">Nothing scheduled.</p>}
              <ul className="space-y-2">
                {c.followUps.map((f) => (
                  <li
                    key={f.id}
                    className={cn(
                      "flex items-start gap-2 rounded-md border p-3 text-sm",
                      f.status === "DONE"
                        ? "border-border/60 opacity-60"
                        : f.overdue
                          ? "border-rose-500/40 bg-rose-500/5"
                          : "border-border/80",
                    )}
                  >
                    <button
                      type="button"
                      aria-label={f.status === "DONE" ? "Reopen" : "Mark done"}
                      onClick={() => act.updateFollowUp.mutate({ id: f.id, done: f.status !== "DONE" })}
                      className={cn(
                        "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border",
                        f.status === "DONE" ? "border-emerald-500 bg-emerald-500 text-white" : "border-border",
                      )}
                    >
                      {f.status === "DONE" && <Check className="h-3.5 w-3.5" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={cn(f.status === "DONE" && "line-through")}>{f.note}</p>
                      <p className={cn("text-xs", f.overdue ? "font-semibold text-rose-600" : "text-muted-foreground")}>
                        {f.overdue ? "Overdue · " : ""}
                        {day(f.dueAt)}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      aria-label="Delete follow-up"
                      onClick={() => act.deleteFollowUp.mutate(f.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </li>
                ))}
              </ul>
              <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
                <Input
                  value={fText}
                  maxLength={500}
                  onChange={(e) => setFText(e.target.value)}
                  placeholder="e.g. Offer the yearly AC plan"
                  className="h-9 rounded-md text-sm"
                />
                <Input
                  type="date"
                  value={fDate}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setFDate(e.target.value)}
                  className="h-9 rounded-md text-sm"
                  aria-label="Due date"
                />
                <Button size="sm" className="gap-1 rounded-md" disabled={act.addFollowUp.isPending} onClick={addFollowUp}>
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <StickyNote className="h-4 w-4 text-muted-foreground" />
                Notes
              </h3>
              <Textarea
                value={note}
                maxLength={2000}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Preferences, access instructions, things to remember..."
                className="min-h-[80px] rounded-md text-sm"
              />
              <div className="flex justify-end">
                <Button
                  size="sm"
                  className="rounded-md"
                  disabled={act.addNote.isPending || note.trim().length < 2}
                  onClick={() => act.addNote.mutate({ id: c.id, text: note.trim() }, { onSuccess: () => setNote("") })}
                >
                  Save note
                </Button>
              </div>
              <ul className="space-y-2">
                {c.notes.map((n) => (
                  <li key={n.id} className="group flex items-start gap-2 rounded-md bg-muted/40 p-3 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="whitespace-pre-line">{n.text}</p>
                      <p className="mt-1 text-[11px] text-muted-foreground">{day(n.createdAt)}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100"
                      aria-label="Delete note"
                      onClick={() => act.deleteNote.mutate(n.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </li>
                ))}
              </ul>
            </section>

            <section className="space-y-2">
              <h3 className="text-sm font-semibold">Bookings</h3>
              <ul className="divide-y divide-border/60 overflow-hidden rounded-md border border-border/80">
                {c.orderList.map((o) => (
                  <li key={o.id}>
                    <Link
                      href={`/provider/p_orders/${o.id}`}
                      className="flex items-center gap-3 p-3 text-sm hover:bg-muted/40"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{o.service.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {o.number} · {day(o.createdAt)}
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums">{money(o.total)}</span>
                      <span
                        className={cn(
                          "rounded px-2 py-0.5 text-[10px] font-semibold",
                          STATUS_CHIP[o.status] ?? "bg-muted",
                        )}
                      >
                        {o.status.toLowerCase().replace("_", " ")}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

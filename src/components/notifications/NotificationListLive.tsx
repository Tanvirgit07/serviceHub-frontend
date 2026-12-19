"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, Search, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useNotificationMutations, useNotifications } from "@/features/notifications/hooks";
import type { NotificationType } from "@/features/notifications/api";
import { FALLBACK_ICON, TYPE_META, isToday, timeAgo } from "./meta";

type Tab = "all" | "unread" | NotificationType;
const TABS: { id: Tab; label: string }[] = [
  { id: "all", label: "All" }, { id: "unread", label: "Unread" }, { id: "BOOKING", label: "Bookings" }, { id: "PAYMENT", label: "Payments" },
  { id: "REFUND", label: "Refunds" }, { id: "REVIEW", label: "Reviews" }, { id: "MESSAGE", label: "Messages" }, { id: "SYSTEM", label: "System" },
];
const LIMIT = 20;

/** Full notification list (filters, paging, mark read / all, delete). Wrapped by the customer and provider pages. */
export default function NotificationListLive({ onUnread }: { onUnread?: (n: number) => void }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("all");
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const q = { page, limit: LIMIT, ...(tab === "unread" ? { unread: true } : tab === "all" ? {} : { type: tab }) };
  const list = useNotifications(q);
  const { read, readAll, remove } = useNotificationMutations();
  const unread = list.data?.meta.unread ?? 0;
  useEffect(() => { onUnread?.(unread); }, [unread, onUnread]);

  const needle = query.trim().toLowerCase();
  const items = (list.data?.items ?? []).filter((n) => !needle || `${n.title} ${n.body}`.toLowerCase().includes(needle));
  const groups = [{ title: "Today", list: items.filter((n) => isToday(n.createdAt)) }, { title: "Earlier", list: items.filter((n) => !isToday(n.createdAt)) }].filter((g) => g.list.length);

  return (
    <div className="space-y-5">
      {/* Sticky search + filter bar */}
      <div className="sticky top-[72px] z-20 space-y-3 rounded-xl border border-border/80 bg-card/95 p-3 backdrop-blur supports-[backdrop-filter]:bg-card/85">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notifications…"
              aria-label="Search notifications"
              className="h-10 rounded-lg border-border/80 bg-muted/35 pl-9 pr-9 text-sm focus-visible:bg-background"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-10 gap-1.5 rounded-lg border-border/80 px-4 text-xs font-semibold shadow-none"
            disabled={!unread || readAll.isPending}
            onClick={() => readAll.mutate()}
          >
            <CheckCheck className="h-4 w-4" />
            Mark all as read
          </Button>
        </div>

        <div className="flex gap-1 overflow-x-auto rounded-lg bg-muted/60 p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => { setTab(t.id); setPage(1); }}
              className={cn(
                "flex-1 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                tab === t.id
                  ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
              {t.id === "unread" && unread > 0 ? ` (${unread})` : ""}
            </button>
          ))}
        </div>
      </div>

      {list.isLoading ? (
        <div className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border bg-card">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-start gap-3.5 p-4">
              <Skeleton className="h-10 w-10 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3.5 w-4/5" />
                <Skeleton className="h-3 w-28" />
              </div>
            </div>
          ))}
        </div>
      ) : list.isError ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          Couldn&apos;t load notifications. <button type="button" className="font-semibold text-primary hover:underline" onClick={() => list.refetch()}>Try again</button>
        </div>
      ) : groups.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-muted text-muted-foreground"><Bell className="h-6 w-6" /></div>
          <h3 className="mt-3 text-base font-semibold">No notifications</h3>
          <p className="mt-1 text-sm text-muted-foreground">Nothing here for this filter yet.</p>
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.title} className="space-y-2">
            <h2 className="px-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{g.title}</h2>
            <div className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border bg-card">
              {g.list.map((n) => {
                const meta = TYPE_META[n.type];
                const Icon = meta?.icon ?? FALLBACK_ICON;
                return (
                  <div key={n.id} className={cn("group flex items-start gap-3 p-4 transition-colors hover:bg-muted/40", !n.read && "bg-primary/[0.03]")}>
                    <button type="button" onClick={() => { if (!n.read) read.mutate(n.id); if (n.href) router.push(n.href); }} className="flex min-w-0 flex-1 items-start gap-3.5 text-left">
                      <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", meta?.tone)}><Icon className="h-5 w-5" /></div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className={cn("text-sm", !n.read ? "font-bold text-foreground" : "font-semibold text-foreground/90")}>{n.title}</p>
                          {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />}
                        </div>
                        {n.body && <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{n.body}</p>}
                        <p className="mt-1.5 text-[11px] font-medium text-muted-foreground/80">{meta?.label} · {timeAgo(n.createdAt)}</p>
                      </div>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Delete notification"
                      title="Delete notification"
                      disabled={remove.isPending}
                      onClick={() => remove.mutate(n.id)}
                      className="h-8 w-8 shrink-0 rounded-lg text-muted-foreground/70 transition-colors hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
          </section>
        ))
      )}

      {list.data && list.data.meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" className="rounded-lg" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
          <span className="text-xs text-muted-foreground">Page {list.data.meta.page} of {list.data.meta.totalPages}</span>
          <Button variant="outline" size="sm" className="rounded-lg" disabled={page >= list.data.meta.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </div>
      )}
    </div>
  );
}

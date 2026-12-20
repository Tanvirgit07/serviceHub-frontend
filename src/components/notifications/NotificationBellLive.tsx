"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useNotificationMutations, useNotifications, useUnreadCounts } from "@/features/notifications/hooks";
import { FALLBACK_ICON, TYPE_META, timeAgo } from "./meta";

/** Header bell backed by the real API: live unread dot, latest notifications, mark all read. */
export default function NotificationBellLive({ allHref, className }: { allHref: string; className?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const counts = useUnreadCounts();
  const list = useNotifications({ limit: 6 }, open);
  const { read, readAll } = useNotificationMutations();
  const unread = counts.data?.notifications ?? 0;

  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  return (
    <div className={cn("relative", className)} ref={ref}>
      <Button variant="ghost" size="icon" onClick={() => setOpen((v) => !v)} title="Notifications" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"} className="relative h-9 w-9 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-4 text-primary-foreground">{unread > 9 ? "9+" : unread}</span>
        )}
      </Button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-md border border-border bg-card p-3 shadow-xl animate-in fade-in zoom-in-95 duration-150">
          <div className="mb-2 flex items-center justify-between border-b border-border/60 px-1 pb-2.5">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-foreground">Notifications</h3>
              {unread > 0 && <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">{unread} new</span>}
            </div>
            {unread > 0 && (
              <button type="button" disabled={readAll.isPending} onClick={() => readAll.mutate()} className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline">
                <CheckCheck className="h-3 w-3" /> Mark all read
              </button>
            )}
          </div>
          <div className="max-h-80 space-y-1 overflow-y-auto">
            {list.isLoading ? (
              <div className="space-y-2 p-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-start gap-3 rounded-lg p-2">
                    <div className="h-8 w-8 shrink-0 animate-pulse rounded-lg bg-muted" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3.5 w-3/4 animate-pulse rounded bg-muted" />
                      <div className="h-3 w-1/2 animate-pulse rounded bg-muted/60" />
                    </div>
                  </div>
                ))}
              </div>
            ) : list.isError ? (
              <p className="p-6 text-center text-xs text-muted-foreground">Couldn&apos;t load notifications.</p>
            ) : (list.data?.items.length ?? 0) === 0 ? (
              <p className="p-6 text-center text-xs text-muted-foreground">You&apos;re all caught up.</p>
            ) : (
              list.data!.items.map((n) => {
                const Icon = TYPE_META[n.type]?.icon ?? FALLBACK_ICON;
                return (
                  <button
                    key={n.id} type="button"
                    onClick={() => { setOpen(false); if (!n.read) read.mutate(n.id); if (n.href) router.push(n.href); }}
                    className={cn("flex w-full items-start gap-3 rounded-xl p-2.5 text-left text-xs transition-colors", n.read ? "text-muted-foreground hover:bg-muted/40" : "bg-muted/30 font-medium text-foreground hover:bg-muted/60")}
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{n.title}</span>
                      {n.body && <span className="mt-0.5 line-clamp-2 block text-[11px] font-normal leading-relaxed text-muted-foreground">{n.body}</span>}
                      <span className="mt-1 block text-[10px] text-muted-foreground">{timeAgo(n.createdAt)}</span>
                    </span>
                    {!n.read && <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />}
                  </button>
                );
              })
            )}
          </div>
          <div className="mt-2 border-t border-border/60 pt-2 text-center">
            <Link href={allHref} onClick={() => setOpen(false)} className="text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground">View all notifications →</Link>
          </div>
        </div>
      )}
    </div>
  );
}

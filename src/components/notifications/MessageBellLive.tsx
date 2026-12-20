"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getInitials } from "@/data/customerData";
import { cn } from "@/lib/utils";
import { useConversations, useUnreadCounts } from "@/features/notifications/hooks";
import { timeAgo } from "./meta";

/** Header message box backed by the real API: live unread count badge + latest conversations. */
export default function MessageBellLive({ allHref, className }: { allHref: string; className?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const counts = useUnreadCounts();
  const convs = useConversations();
  const unread = counts.data?.messages ?? 0;
  const items = (convs.data?.items ?? []).slice(0, 6);

  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  return (
    <div className={cn("relative", className)} ref={ref}>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen((v) => !v)}
        title="Messages"
        aria-label={unread ? `Messages, ${unread} unread` : "Messages"}
        className="relative h-9 w-9 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <MessageCircle className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-4 text-primary-foreground">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </Button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-md border border-border bg-card p-3 shadow-xl animate-in fade-in zoom-in-95 duration-150">
          <div className="mb-2 flex items-center justify-between border-b border-border/60 px-1 pb-2.5">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-bold text-foreground">Messages</h3>
              {unread > 0 && <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">{unread} unread</span>}
            </div>
          </div>
          <div className="max-h-80 space-y-1 overflow-y-auto">
            {convs.isLoading ? (
              <div className="space-y-2 p-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 rounded-lg p-2">
                    <div className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-muted" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3.5 w-2/3 animate-pulse rounded bg-muted" />
                      <div className="h-3 w-full animate-pulse rounded bg-muted/60" />
                    </div>
                  </div>
                ))}
              </div>
            ) : convs.isError ? (
              <p className="p-6 text-center text-xs text-muted-foreground">Couldn&apos;t load messages.</p>
            ) : items.length === 0 ? (
              <p className="p-6 text-center text-xs text-muted-foreground">No conversations yet.</p>
            ) : (
              items.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => { setOpen(false); router.push(`${allHref}?c=${c.id}`); }}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-lg p-2.5 text-left text-xs transition-colors",
                    c.unread > 0 ? "bg-muted/30 font-medium text-foreground hover:bg-muted/60" : "text-muted-foreground hover:bg-muted/40"
                  )}
                >
                  <Avatar className="h-8 w-8 shrink-0 border border-border">
                    <AvatarImage src={c.with.avatarUrl ?? undefined} alt={c.with.name} />
                    <AvatarFallback className="text-[10px] font-bold">{getInitials(c.with.name)}</AvatarFallback>
                  </Avatar>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate font-semibold text-foreground">{c.with.name}</span>
                      {c.lastMessage && <span className="shrink-0 text-[10px] text-muted-foreground">{timeAgo(c.lastMessage.at)}</span>}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] font-normal text-muted-foreground">
                      {c.lastMessage ? (c.lastMessage.mine ? `You: ${c.lastMessage.preview}` : c.lastMessage.preview) : "Start a conversation"}
                    </span>
                  </span>
                  {c.unread > 0 && (
                    <span className="mt-1.5 flex h-4 min-w-[16px] shrink-0 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                      {c.unread}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
          <div className="mt-2 border-t border-border/60 pt-2 text-center">
            <Link href={allHref} onClick={() => setOpen(false)} className="text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground">
              View all messages →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

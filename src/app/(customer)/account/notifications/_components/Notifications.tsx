"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CalendarCheck, CheckCheck, CreditCard, MessageCircle, RotateCcw, Sparkles, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { cn } from "@/lib/utils";
import { INITIAL_NOTIFICATIONS, type NotificationItem, type NotificationType } from "@/data/customerData";

const TYPE_META: Record<NotificationType, { icon: React.ElementType; tone: string }> = {
  booking: { icon: CalendarCheck, tone: "bg-blue-500/10 text-blue-600" },
  payment: { icon: CreditCard, tone: "bg-amber-500/10 text-amber-600" },
  message: { icon: MessageCircle, tone: "bg-emerald-500/10 text-emerald-600" },
  review: { icon: Star, tone: "bg-amber-500/10 text-amber-500" },
  refund: { icon: RotateCcw, tone: "bg-violet-500/10 text-violet-600" },
  system: { icon: Sparkles, tone: "bg-primary/10 text-primary" },
};

const TABS = ["all", "unread", "booking", "payment", "message"] as const;
const TAB_LABEL: Record<(typeof TABS)[number], string> = {
  all: "All", unread: "Unread", booking: "Bookings", payment: "Payments", message: "Messages",
};

const isToday = (t: string) => /min|hr|just/i.test(t);

export default function Notifications() {
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [tab, setTab] = useState<(typeof TABS)[number]>("all");

  const filtered = useMemo(
    () =>
      items.filter((n) => (tab === "all" ? true : tab === "unread" ? !n.read : n.type === tab)),
    [items, tab]
  );
  const unread = items.filter((n) => !n.read).length;
  const groups = [
    { title: "Today", list: filtered.filter((n) => isToday(n.time)) },
    { title: "Earlier", list: filtered.filter((n) => !isToday(n.time)) },
  ].filter((g) => g.list.length);

  const open = (n: NotificationItem) => {
    setItems((p) => p.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    router.push(n.href);
  };

  return (
    <DashboardPage className="max-w-3xl">
      <PageHeader
        title="Notifications"
        description={unread ? `You have ${unread} unread notification${unread > 1 ? "s" : ""}.` : "You're all caught up."}
        actions={
          <Button variant="outline" size="sm" disabled={!unread} onClick={() => setItems((p) => p.map((n) => ({ ...n, read: true })))} className="gap-1.5">
            <CheckCheck className="h-4 w-4" /> Mark all as read
          </Button>
        }
      />

      <div className="flex gap-1.5 overflow-x-auto rounded-xl bg-muted p-1">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "flex-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
              tab === t ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {TAB_LABEL[t]}
          </button>
        ))}
      </div>

      {groups.length === 0 ? (
        <EmptyState icon={Bell} title="No notifications" description="Nothing here for this filter yet." />
      ) : (
        groups.map((g) => (
          <section key={g.title} className="space-y-2">
            <h2 className="px-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{g.title}</h2>
            <div className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
              {g.list.map((n) => {
                const meta = TYPE_META[n.type];
                const Icon = meta.icon;
                return (
                  <div key={n.id} className={cn("group flex items-start gap-3 p-4 transition-colors hover:bg-muted/50", !n.read && "bg-emerald-500/[0.04]")}>
                    <button onClick={() => open(n)} className="flex min-w-0 flex-1 items-start gap-3 text-left">
                      <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", meta.tone)}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold">{n.title}</p>
                          {!n.read && <span className="h-2 w-2 rounded-full bg-emerald-500" />}
                        </div>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{n.body}</p>
                        <p className="mt-1 text-[11px] text-muted-foreground/80">{n.time}</p>
                      </div>
                    </button>
                    <Button
                      variant="ghost" size="icon" aria-label="Dismiss"
                      className="h-7 w-7 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                      onClick={() => setItems((p) => p.filter((x) => x.id !== n.id))}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
          </section>
        ))
      )}
    </DashboardPage>
  );
}

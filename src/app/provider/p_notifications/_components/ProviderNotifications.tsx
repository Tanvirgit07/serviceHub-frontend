"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Bell, CalendarCheck, CheckCheck, Settings, Sparkles, Star, Wallet, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { EmptyState } from "@/components/customer/EmptyState";
import { useStored } from "@/data/provider/useStored";
import { INITIAL_PNOTIFS, PNOTIF_KEY, PNotifType, ProviderNotification } from "@/data/provider/businessData";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "all", label: "All" }, { id: "unread", label: "Unread" }, { id: "orders", label: "Orders" },
  { id: "payments", label: "Payments" }, { id: "reviews", label: "Reviews" }, { id: "system", label: "System" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const TYPE: Record<PNotifType, { icon: React.ElementType; tone: string }> = {
  orders: { icon: CalendarCheck, tone: "bg-primary/10 text-primary" },
  payments: { icon: Wallet, tone: "bg-emerald-500/10 text-emerald-600" },
  reviews: { icon: Star, tone: "bg-amber-500/10 text-amber-600" },
  system: { icon: Sparkles, tone: "bg-violet-500/10 text-violet-600" },
};

export default function ProviderNotifications() {
  const router = useRouter();
  const [items, setItems, hydrated] = useStored<ProviderNotification[]>(PNOTIF_KEY, INITIAL_PNOTIFS);
  const [tab, setTab] = useState<TabId>("all");

  const unread = items.filter((n) => !n.read).length;
  const filtered = useMemo(() => items.filter((n) => (tab === "all" ? true : tab === "unread" ? !n.read : n.type === tab)), [items, tab]);
  const groups = [{ label: "Today", list: filtered.filter((n) => n.today) }, { label: "Earlier", list: filtered.filter((n) => !n.today) }].filter((g) => g.list.length);

  const open = (n: ProviderNotification) => { setItems((p) => p.map((x) => (x.id === n.id ? { ...x, read: true } : x))); router.push(n.href); };

  return (
    <DashboardPage className="max-w-4xl">
      <PageHeader title="Notifications" description={unread ? `You have ${unread} unread ${unread === 1 ? "notification" : "notifications"}.` : "You are all caught up."}
        actions={<Button variant="outline" size="sm" disabled={!unread} className="gap-1.5 rounded-xl" onClick={() => { setItems((p) => p.map((n) => ({ ...n, read: true }))); toast.success("All notifications marked as read"); }}><CheckCheck className="h-4 w-4" />Mark all read</Button>} />

      <div className="flex gap-1 overflow-x-auto rounded-xl bg-muted p-1">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={cn("whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors", tab === t.id ? "bg-card shadow-sm" : "text-muted-foreground hover:text-foreground")}>
            {t.label}{t.id === "unread" && unread > 0 && <span className="ml-1.5 rounded-full bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground">{unread}</span>}
          </button>
        ))}
      </div>

      {!hydrated ? null : groups.length === 0 ? (
        <EmptyState icon={Bell} title="Nothing here" description="New activity will show up in this list." />
      ) : groups.map((g) => (
        <section key={g.label} className="space-y-2">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{g.label}</h2>
          <ul className="divide-y divide-border/60 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            {g.list.map((n) => {
              const T = TYPE[n.type]; const Icon = T.icon;
              return (
                <li key={n.id} className={cn("group flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40", !n.read && "bg-primary/[0.04]")}>
                  <button onClick={() => open(n)} className="flex min-w-0 flex-1 items-start gap-3 text-left">
                    <span className={cn("mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", T.tone)}><Icon className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2"><span className="text-sm font-semibold">{n.title}</span>{!n.read && <span className="h-2 w-2 rounded-full bg-primary" />}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{n.body}</span>
                      <span className="mt-1 block text-[11px] text-muted-foreground/80">{n.time}</span>
                    </span>
                  </button>
                  <button onClick={() => setItems((p) => p.filter((x) => x.id !== n.id))} className="rounded-lg p-1.5 text-muted-foreground opacity-0 transition-opacity hover:bg-muted hover:text-foreground group-hover:opacity-100 focus:opacity-100" aria-label="Dismiss"><X className="h-4 w-4" /></button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <p className="flex items-center gap-2 rounded-xl bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
        <Settings className="h-4 w-4" />Choose which alerts you receive in <Link href="/provider/p_settings" className="font-semibold text-primary hover:underline">Business Settings → Notifications</Link>.
      </p>
    </DashboardPage>
  );
}

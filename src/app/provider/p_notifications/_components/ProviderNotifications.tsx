"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Bell, BellRing, CalendarCheck, CheckCheck, Inbox, Search, Settings, Sparkles, Star, Trash2, Wallet, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DashboardPage } from "@/components/customer/PageHeader";
import { useStored } from "@/data/provider/useStored";
import { INITIAL_PNOTIFS, PNOTIF_KEY, PNotifType, ProviderNotification } from "@/data/provider/businessData";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "all", label: "All" }, { id: "unread", label: "Unread" }, { id: "orders", label: "Orders" },
  { id: "payments", label: "Payments" }, { id: "reviews", label: "Reviews" }, { id: "system", label: "System" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const TYPE: Record<PNotifType, { icon: React.ElementType; tone: string; label: string }> = {
  orders: { icon: CalendarCheck, tone: "bg-primary/10 text-primary", label: "Order" },
  payments: { icon: Wallet, tone: "bg-emerald-500/10 text-emerald-600", label: "Payment" },
  reviews: { icon: Star, tone: "bg-amber-500/10 text-amber-600", label: "Review" },
  system: { icon: Sparkles, tone: "bg-violet-500/10 text-violet-600", label: "System" },
};

export default function ProviderNotifications() {
  const router = useRouter();
  const [items, setItems, hydrated] = useStored<ProviderNotification[]>(PNOTIF_KEY, INITIAL_PNOTIFS);
  const [tab, setTab] = useState<TabId>("all");
  const [query, setQuery] = useState("");

  const unread = items.filter((n) => !n.read).length;
  const countOf = (id: TabId) => (id === "all" ? items.length : id === "unread" ? unread : items.filter((n) => n.type === id).length);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((n) => (tab === "all" ? true : tab === "unread" ? !n.read : n.type === tab) && (!q || `${n.title} ${n.body}`.toLowerCase().includes(q)));
  }, [items, tab, query]);
  const groups = [{ label: "Today", list: filtered.filter((n) => n.today) }, { label: "Earlier", list: filtered.filter((n) => !n.today) }].filter((g) => g.list.length);

  const open = (n: ProviderNotification) => { setItems((p) => p.map((x) => (x.id === n.id ? { ...x, read: true } : x))); router.push(n.href); };
  const toggleRead = (id: string) => setItems((p) => p.map((x) => (x.id === id ? { ...x, read: !x.read } : x)));

  const STATS = [
    { icon: Bell, label: "Total", value: items.length },
    { icon: BellRing, label: "Unread", value: unread },
    { icon: CalendarCheck, label: "Orders", value: items.filter((n) => n.type === "orders").length },
    { icon: Wallet, label: "Payments", value: items.filter((n) => n.type === "payments").length },
  ];

  return (
    <DashboardPage>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Notifications</h1>
          <p className="mt-1 text-sm text-muted-foreground">{unread ? `You have ${unread} unread ${unread === 1 ? "notification" : "notifications"}.` : "You are all caught up."}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={!items.length} className="h-11 gap-2 rounded-xl" onClick={() => { setItems([]); toast.success("All notifications cleared"); }}><Trash2 className="h-4 w-4" />Clear all</Button>
          <Button disabled={!unread} className="h-11 gap-2 rounded-xl px-5 font-semibold shadow-sm" onClick={() => { setItems((p) => p.map((n) => ({ ...n, read: true }))); toast.success("All notifications marked as read"); }}><CheckCheck className="h-4 w-4" />Mark all read</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.label} className="flex items-center gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-2xs sm:p-5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><s.icon className="h-5 w-5" /></span>
            <div><p className="text-2xl font-extrabold leading-none text-foreground">{s.value}</p><p className="mt-1 text-xs text-muted-foreground">{s.label}</p></div>
          </div>
        ))}
      </div>

      <div className="space-y-4 rounded-3xl border border-border/70 bg-card p-4 shadow-2xs sm:p-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search notifications..." aria-label="Search notifications" className="h-12 rounded-xl bg-muted/30 pl-11 pr-11 text-sm" />
          {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"><X className="h-4 w-4" /></button>}
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {TABS.map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id)}
              className={cn("inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all",
                tab === t.id ? "border-primary bg-primary text-primary-foreground shadow-sm" : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground")}>
              {t.label}
              <span className={cn("rounded-full px-2 py-0.5 text-xs leading-none", tab === t.id ? "bg-primary-foreground/20" : "bg-muted")}>{countOf(t.id)}</span>
            </button>
          ))}
        </div>
      </div>

      {!hydrated ? null : groups.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground"><Inbox className="h-7 w-7" /></div>
          <h3 className="mt-4 text-lg font-bold text-foreground">Nothing here</h3>
          <p className="mt-1 text-sm text-muted-foreground">{query || tab !== "all" ? "No notifications match your filters." : "New activity will show up in this list."}</p>
          {(query || tab !== "all") && <Button variant="outline" className="mt-5 h-10 rounded-xl" onClick={() => { setQuery(""); setTab("all"); }}>Reset filters</Button>}
        </div>
      ) : groups.map((g) => (
        <section key={g.label} className="space-y-3">
          <h2 className="flex items-center gap-2 px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">{g.label}<span className="rounded-full bg-muted px-2 py-0.5 text-[11px]">{g.list.length}</span></h2>
          <ul className="space-y-3">
            {g.list.map((n) => {
              const T = TYPE[n.type]; const Icon = T.icon;
              return (
                <li key={n.id} className={cn("group flex items-start gap-4 rounded-3xl border bg-card p-4 shadow-2xs transition-all hover:-translate-y-0.5 hover:shadow-md sm:p-5", n.read ? "border-border/70" : "border-primary/30 bg-primary/[0.03]")}>
                  <button type="button" onClick={() => open(n)} className="flex min-w-0 flex-1 items-start gap-4 text-left">
                    <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl", T.tone)}><Icon className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-semibold text-foreground">{n.title}</span>
                        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", T.tone)}>{T.label}</span>
                        {!n.read && <span className="inline-flex items-center gap-1 text-xs font-bold text-primary"><span className="h-2 w-2 rounded-full bg-primary" />New</span>}
                      </span>
                      <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{n.body}</span>
                      <span className="mt-2 block text-xs text-muted-foreground/80">{n.time}</span>
                    </span>
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    <button type="button" onClick={() => toggleRead(n.id)} title={n.read ? "Mark as unread" : "Mark as read"} aria-label={n.read ? "Mark as unread" : "Mark as read"} className="flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"><CheckCheck className="h-4 w-4" /></button>
                    <button type="button" onClick={() => setItems((p) => p.filter((x) => x.id !== n.id))} aria-label="Dismiss" title="Dismiss" className="flex h-9 w-9 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"><X className="h-4 w-4" /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <p className="flex items-center gap-3 rounded-2xl border border-border/70 bg-muted/30 px-5 py-4 text-sm text-muted-foreground">
        <Settings className="h-4 w-4 shrink-0" />Choose which alerts you receive in <Link href="/provider/p_settings" className="font-semibold text-primary hover:underline">Business Settings → Notifications</Link>.
      </p>
    </DashboardPage>
  );
}

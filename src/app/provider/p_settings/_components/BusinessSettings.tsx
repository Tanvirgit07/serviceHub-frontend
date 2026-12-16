"use client";

import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle, Banknote, Bell, CalendarClock, CalendarDays, Clock, Copy, CreditCard, Mail, MapPin,
  MessageSquare, Plus, Power, Receipt, RotateCcw, Save, SlidersHorizontal, Smartphone, Wallet, X, Zap,
  CheckCircle2, Info, Loader2, RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DashboardPage } from "@/components/customer/PageHeader";
import { useStored } from "@/data/provider/useStored";
import { BusinessSettings, DEFAULT_SETTINGS, SETTINGS_KEY, WEEK_DAYS } from "@/data/provider/businessData";
import { EmptyState } from "@/components/customer/EmptyState";
import { USE_BACKEND_BUSINESS } from "@/lib/flags";
import { CURRENCY_LIST, useCurrency, type CurrencyCode } from "@/lib/currency";
import { toApiSettings, toBusinessSettings, validateSettings } from "@/features/business/adapter";
import { useBusiness, useBusinessSettings, useSaveBusiness, useSaveSettings } from "@/features/business/hooks";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "hours", label: "Business hours", hint: "When customers can book you", icon: Clock },
  { id: "areas", label: "Service areas", hint: "Where you accept jobs", icon: MapPin },
  { id: "booking", label: "Booking rules", hint: "Notice, limits & cancellations", icon: SlidersHorizontal },
  { id: "pricing", label: "Pricing & tax", hint: "Currency, VAT & travel fee", icon: Receipt },
  { id: "payments", label: "Payment methods", hint: "How customers can pay", icon: CreditCard },
  { id: "notifications", label: "Notifications", hint: "What you get alerted about", icon: Bell },
  { id: "danger", label: "Danger zone", hint: "Pause or deactivate", icon: AlertTriangle },
] as const;
type TabId = (typeof TABS)[number]["id"];

const SUGGESTED_AREAS = ["Mirpur", "Mohammadpur", "Badda", "Rampura", "Motijheel", "Wari", "Mirpur DOHS", "Bashabo"];

/* ------------------------------ small pieces ------------------------------ */

function Panel({ icon: Icon, title, description, action, children, tone }: {
  icon: React.ElementType; title: string; description: string; action?: React.ReactNode; children: React.ReactNode; tone?: "danger";
}) {
  return (
    <section className={cn("overflow-hidden rounded-3xl border bg-card shadow-2xs", tone === "danger" ? "border-rose-500/30" : "border-border/70")}>
      <div className="flex flex-col gap-4 bg-muted/30 p-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div className="flex items-start gap-4">
          <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl", tone === "danger" ? "bg-rose-500/10 text-rose-600" : "bg-primary/10 text-primary")}>
            <Icon className="h-6 w-6" />
          </span>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-foreground">{title}</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
          </div>
        </div>
        {action}
      </div>
      <div className="p-6 sm:p-8">{children}</div>
    </section>
  );
}

function Label({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return (
    <div className="mb-2">
      <p className="text-sm font-semibold text-foreground">{children}</p>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Affix({ prefix, suffix, children }: { prefix?: string; suffix?: string; children: React.ReactNode }) {
  return (
    <div className="relative">
      {prefix && <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground">{prefix}</span>}
      {children}
      {suffix && <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">{suffix}</span>}
    </div>
  );
}

function SwitchCard({ icon: Icon, title, description, checked, onChange, highlight }: {
  icon?: React.ElementType; title: string; description?: string; checked: boolean; onChange: (v: boolean) => void; highlight?: boolean;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-4 rounded-2xl border p-4 transition-colors sm:p-5",
      checked ? "border-primary/30 bg-primary/5" : "border-border/70 bg-background", highlight && "sm:p-6")}>
      <div className="flex min-w-0 items-center gap-4">
        {Icon && (
          <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", checked ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
            <Icon className="h-5 w-5" />
          </span>
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{title}</p>
          {description && <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{description}</p>}
        </div>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={title} />
    </div>
  );
}

const inputCls = "h-12 rounded-xl text-sm";
const triggerCls = "h-12 rounded-xl px-4 text-sm";

/* --------------------------------- page ---------------------------------- */

export default function BusinessSettingsView() {
  const [dummySaved, setDummySaved, dummyHydrated] = useStored<BusinessSettings>(SETTINGS_KEY, DEFAULT_SETTINGS);
  // Live mode (NEXT_PUBLIC_USE_BACKEND_BUSINESS=true): settings come from the API; service areas and the
  // "accepting orders" switch live on the business profile, everything else on /provider/business/settings.
  const live = USE_BACKEND_BUSINESS;
  const biz = useBusiness();
  const apiSettings = useBusinessSettings(!!biz.data);
  const saveSettings = useSaveSettings();
  const saveBiz = useSaveBusiness({ silent: true });
  const saving = saveSettings.isPending || saveBiz.isPending;
  const liveSaved = useMemo(() => (biz.data && apiSettings.data ? toBusinessSettings(apiSettings.data, biz.data.serviceAreas, biz.data.isAcceptingOrders) : null), [biz.data, apiSettings.data]);
  const saved = live ? liveSaved ?? DEFAULT_SETTINGS : dummySaved;
  const hydrated = live ? !!liveSaved : dummyHydrated;
  const [draft, setDraft] = useState<BusinessSettings>(DEFAULT_SETTINGS);
  const { currency: displayCurrency, manual: manualCurrency, country: detectedCountry, setCurrency: setDisplayCurrencyPref, resetAuto: resetDisplayCurrency } = useCurrency();
  const [tab, setTab] = useState<TabId>("hours");
  const [areaInput, setAreaInput] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => { if (hydrated) setDraft(saved); }, [hydrated, saved]);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);

  const setSaved = (next: BusinessSettings) => {
    if (live) { saveBiz.mutate({ isAcceptingOrders: next.active }, { onSuccess: () => toast.success(next.active ? "Business reactivated" : "Business deactivated") }); return; }
    setDummySaved(next);
  };
  const save = async (label?: string) => {
    if (live) {
      const problem = validateSettings(draft);
      if (problem) return toast.error(problem);
      try {
        if (JSON.stringify(toApiSettings(draft)) !== JSON.stringify(toApiSettings(saved))) await saveSettings.mutateAsync(toApiSettings(draft));
        if (JSON.stringify(draft.areas) !== JSON.stringify(saved.areas)) await saveBiz.mutateAsync({ serviceAreas: draft.areas });
        toast.success(label ? `${label} saved` : "Settings saved");
      } catch { /* the mutation hooks already show the error message */ }
      return;
    }
    setDummySaved(draft);
    toast.success(label ? `${label} saved` : "Settings saved");
  };
  const discard = () => { setDraft(saved); toast.message("Changes discarded"); };
  const patch = <K extends keyof BusinessSettings>(key: K, value: BusinessSettings[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const SaveBtn = ({ label }: { label: string }) => (
    <Button className="h-11 gap-2 rounded-xl px-5 text-sm font-semibold" disabled={saving} onClick={() => save(label)}>
      {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save {label.toLowerCase()}
    </Button>
  );

  const addArea = (value?: string) => {
    const v = (value ?? areaInput).trim();
    if (!v) return;
    if (draft.areas.some((a) => a.toLowerCase() === v.toLowerCase())) return toast.error("Area already added");
    patch("areas", [...draft.areas, v]);
    setAreaInput("");
  };

  const openDays = WEEK_DAYS.filter((d) => draft.hours[d]?.open);
  const methodsOn = Object.values(draft.payments).filter(Boolean).length;
  const sym = draft.pricing.currency === "BDT" ? "৳" : "$";
  const availableSuggestions = SUGGESTED_AREAS.filter((a) => !draft.areas.some((x) => x.toLowerCase() === a.toLowerCase()));

  const copyHoursToAll = () => {
    const src = openDays[0];
    if (!src) return toast.error("Turn on at least one day first");
    const { from, to } = draft.hours[src];
    patch("hours", Object.fromEntries(WEEK_DAYS.map((d) => [d, draft.hours[d].open ? { ...draft.hours[d], from, to } : draft.hours[d]])) as BusinessSettings["hours"]);
    toast.success(`Applied ${src}'s hours to all open days`);
  };

  const STATS = [
    { icon: CalendarDays, label: "Open days", value: `${openDays.length} / 7`, tab: "hours" as TabId },
    { icon: MapPin, label: "Service areas", value: String(draft.areas.length), tab: "areas" as TabId },
    { icon: Zap, label: "Auto-accept", value: draft.booking.autoAccept ? "On" : "Off", tab: "booking" as TabId },
    { icon: Wallet, label: "Payment methods", value: `${methodsOn} active`, tab: "payments" as TabId },
  ];

  if (live && biz.isLoading) return <DashboardPage><div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Loading your settings…</div></DashboardPage>;
  if (live && biz.isError) return <DashboardPage><EmptyState icon={AlertTriangle} title="We could not load your business" description={biz.error?.message || "Please check your connection and try again."} action={<Button onClick={() => biz.refetch()} className="gap-2"><RefreshCw className="h-4 w-4" />Try again</Button>} /></DashboardPage>;
  if (live && !biz.data) return <DashboardPage><EmptyState icon={Info} title="Register your business first" description="Your settings are created together with your business profile. Add your business details to get started." action={<Button asChild><Link href="/provider/p_profile">Go to Business Profile</Link></Button>} /></DashboardPage>;
  if (live && apiSettings.isError) return <DashboardPage><EmptyState icon={AlertTriangle} title="We could not load your settings" description={apiSettings.error?.message || "Please try again."} action={<Button onClick={() => apiSettings.refetch()} className="gap-2"><RefreshCw className="h-4 w-4" />Try again</Button>} /></DashboardPage>;
  if (live && !liveSaved) return <DashboardPage><div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" />Loading your settings…</div></DashboardPage>;

  return (
    <DashboardPage className={dirty ? "pb-28" : undefined}>
      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-card p-6 shadow-2xs sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Business Settings</h1>
              <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold",
                saved.active ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600")}>
                <span className={cn("h-1.5 w-1.5 rounded-full", saved.active ? "bg-emerald-500" : "bg-rose-500")} />
                {saved.active ? "Accepting bookings" : "Deactivated"}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Control how customers can book you and how your business operates. Changes apply to new bookings as soon as you save.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:w-[560px]">
            {STATS.map((s) => (
              <button key={s.label} type="button" onClick={() => setTab(s.tab)}
                className="group rounded-2xl border border-border/70 bg-background p-4 text-left transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                  <s.icon className="h-[18px] w-[18px]" />
                </span>
                <p className="mt-3 text-xl font-extrabold leading-none text-foreground">{s.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{s.label}</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        {/* Navigation */}
        <nav aria-label="Settings sections" className="rounded-3xl border border-border/70 bg-card p-3 shadow-2xs lg:sticky lg:top-24">
          <p className="px-3 pb-2 pt-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Settings</p>
          <div className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              const danger = t.id === "danger";
              return (
                <button key={t.id} type="button" onClick={() => setTab(t.id)}
                  className={cn("flex shrink-0 items-center gap-3 rounded-2xl px-3.5 py-3 text-left transition-all lg:w-full",
                    active ? "bg-primary text-primary-foreground shadow-sm" : danger ? "text-rose-600 hover:bg-rose-500/10" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                  <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", active ? "bg-primary-foreground/15" : danger ? "bg-rose-500/10" : "bg-muted")}>
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <span className="min-w-0">
                    <span className="block whitespace-nowrap text-sm font-semibold lg:whitespace-normal">{t.label}</span>
                    <span className={cn("hidden text-xs lg:block", active ? "text-primary-foreground/75" : "text-muted-foreground")}>{t.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="min-w-0 space-y-6">
          {/* HOURS */}
          {tab === "hours" && (
            <Panel icon={Clock} title="Business hours" description="Customers can only pick time slots inside these hours." action={<SaveBtn label="Hours" />}>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground"><span className="font-bold text-foreground">{openDays.length}</span> of 7 days open</p>
                <Button type="button" variant="outline" onClick={copyHoursToAll} className="h-10 gap-2 rounded-xl text-sm">
                  <Copy className="h-4 w-4" />Apply first open day to all
                </Button>
              </div>
              <div className="space-y-3">
                {WEEK_DAYS.map((d) => {
                  const h = draft.hours[d];
                  const set = (p: Partial<typeof h>) => patch("hours", { ...draft.hours, [d]: { ...h, ...p } });
                  return (
                    <div key={d} className={cn("flex flex-col gap-3 rounded-2xl border p-4 transition-colors sm:flex-row sm:items-center sm:justify-between sm:px-5", h.open ? "border-border/70 bg-background" : "border-dashed border-border bg-muted/30")}>
                      <div className="flex items-center gap-4">
                        <Switch checked={h.open} onCheckedChange={(v) => set({ open: v })} aria-label={`${d} open`} />
                        <span className={cn("w-28 text-sm font-semibold", !h.open && "text-muted-foreground")}>{d}</span>
                      </div>
                      {h.open ? (
                        <div className="flex items-center gap-3">
                          <Input type="time" value={h.from} onChange={(e) => set({ from: e.target.value })} className="h-11 w-[140px] rounded-xl text-sm" aria-label={`${d} opening time`} />
                          <span className="text-sm text-muted-foreground">to</span>
                          <Input type="time" value={h.to} onChange={(e) => set({ to: e.target.value })} className="h-11 w-[140px] rounded-xl text-sm" aria-label={`${d} closing time`} />
                        </div>
                      ) : (
                        <span className="w-fit rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">Closed</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </Panel>
          )}

          {/* AREAS */}
          {tab === "areas" && (
            <Panel icon={MapPin} title="Service areas" description="Neighbourhoods where you accept jobs." action={<SaveBtn label="Areas" />}>
              <Label hint="Press Enter or click Add area.">Add a neighbourhood</Label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Input value={areaInput} onChange={(e) => setAreaInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addArea(); } }} placeholder="e.g. Mirpur DOHS" className={cn(inputCls, "sm:max-w-md")} />
                <Button type="button" className="h-12 gap-2 rounded-xl px-6 text-sm font-semibold" onClick={() => addArea()}><Plus className="h-4 w-4" />Add area</Button>
              </div>

              {availableSuggestions.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground">Suggestions:</span>
                  {availableSuggestions.map((a) => (
                    <button key={a} type="button" onClick={() => addArea(a)} className="inline-flex items-center gap-1 rounded-full border border-dashed border-border px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary hover:bg-primary/5 hover:text-primary">
                      <Plus className="h-3 w-3" />{a}
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-6 rounded-2xl border border-border/70 bg-muted/20 p-5">
                <p className="mb-3 text-sm font-semibold text-foreground">Active areas <span className="ml-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">{draft.areas.length}</span></p>
                <div className="flex flex-wrap gap-2.5">
                  {draft.areas.map((a) => (
                    <span key={a} className="inline-flex items-center gap-2 rounded-full border border-border bg-background py-1.5 pl-3.5 pr-2 text-sm font-medium shadow-2xs">
                      <MapPin className="h-3.5 w-3.5 text-primary" />{a}
                      <button type="button" onClick={() => patch("areas", draft.areas.filter((x) => x !== a))} className="rounded-full p-1 text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-600" aria-label={`Remove ${a}`}><X className="h-3.5 w-3.5" /></button>
                    </span>
                  ))}
                  {draft.areas.length === 0 && <p className="text-sm text-muted-foreground">No areas yet — customers will not find you in search.</p>}
                </div>
              </div>
            </Panel>
          )}

          {/* BOOKING */}
          {tab === "booking" && (
            <Panel icon={SlidersHorizontal} title="Booking rules" description="Rules applied to every new booking request." action={<SaveBtn label="Booking rules" />}>
              <SwitchCard highlight icon={Zap} title="Auto-accept bookings" description="Instantly confirm requests that fit your hours and daily limit."
                checked={draft.booking.autoAccept} onChange={(v) => patch("booking", { ...draft.booking, autoAccept: v })} />

              <div className="mt-6 grid gap-6 sm:grid-cols-2">
                <div>
                  <Label hint="How far ahead customers must book.">Minimum notice</Label>
                  <Affix suffix="hours"><Input type="number" min={0} value={draft.booking.minNoticeHours} onChange={(e) => patch("booking", { ...draft.booking, minNoticeHours: Number(e.target.value) })} className={cn(inputCls, "pr-16")} /></Affix>
                </div>
                <div>
                  <Label hint="Stops new requests once reached.">Max bookings per day</Label>
                  <Affix suffix="per day"><Input type="number" min={1} value={draft.booking.maxPerDay} onChange={(e) => patch("booking", { ...draft.booking, maxPerDay: Number(e.target.value) })} className={cn(inputCls, "pr-20")} /></Affix>
                </div>
                <div>
                  <Label hint="Customers cancel free before this window.">Free cancellation window</Label>
                  <Select value={String(draft.booking.cancellationHours)} onValueChange={(v) => patch("booking", { ...draft.booking, cancellationHours: Number(v) })}>
                    <SelectTrigger className={triggerCls} aria-label="Free cancellation window"><SelectValue /></SelectTrigger>
                    <SelectContent>{Array.from(new Set([2, 6, 12, 24, 48, 72, draft.booking.cancellationHours])).sort((a, b) => a - b).map((h) => <SelectItem key={h} value={String(h)}>{h} hours before</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label hint="Gap kept between two jobs.">Buffer between jobs</Label>
                  <Select value={String(draft.booking.bufferMinutes)} onValueChange={(v) => patch("booking", { ...draft.booking, bufferMinutes: Number(v) })}>
                    <SelectTrigger className={triggerCls} aria-label="Buffer between jobs"><SelectValue /></SelectTrigger>
                    <SelectContent>{Array.from(new Set([0, 15, 30, 45, 60, draft.booking.bufferMinutes])).sort((a, b) => a - b).map((m) => <SelectItem key={m} value={String(m)}>{m === 0 ? "No buffer" : `${m} minutes`}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
            </Panel>
          )}

          {/* PRICING */}
          {tab === "pricing" && (
            <Panel icon={Receipt} title="Pricing & tax" description="How prices are displayed to customers." action={<SaveBtn label="Pricing" />}>
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <Label>Display currency</Label>
                  <Select value={draft.pricing.currency} onValueChange={(v) => patch("pricing", { ...draft.pricing, currency: v as "USD" | "BDT" })}>
                    <SelectTrigger className={triggerCls} aria-label="Display currency"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="USD">USD ($)</SelectItem><SelectItem value="BDT">BDT (৳)</SelectItem></SelectContent>
                  </Select>
                </div>
                <div>
                  <Label hint={detectedCountry ? `Detected: ${detectedCountry.name}` : "Auto-detected by country"}>Your view currency</Label>
                  <div className="flex items-center gap-2">
                    <Select
                      value={displayCurrency}
                      onValueChange={(v) => {
                        setDisplayCurrencyPref(v as CurrencyCode);
                        toast.success(`Display currency switched to ${v}`);
                      }}
                    >
                      <SelectTrigger className={triggerCls} aria-label="Your view currency"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {CURRENCY_LIST.map((c) => (
                          <SelectItem key={c.code} value={c.code}>{c.symbol.trim()} · {c.code} — {c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {manualCurrency && (
                      <Button type="button" size="sm" variant="outline" onClick={() => { resetDisplayCurrency(); toast.success("Reset to auto-detected currency"); }}>
                        Auto
                      </Button>
                    )}
                  </div>
                </div>
                <div>
                  <Label>Tax / VAT</Label>
                  <Affix suffix="%"><Input type="number" min={0} max={30} value={draft.pricing.taxPercent} onChange={(e) => patch("pricing", { ...draft.pricing, taxPercent: Number(e.target.value) })} className={cn(inputCls, "pr-10")} /></Affix>
                </div>
                <div>
                  <Label hint="Optional flat fee added to each booking.">Travel fee</Label>
                  <Affix prefix={sym}><Input type="number" min={0} value={draft.pricing.travelFee} onChange={(e) => patch("pricing", { ...draft.pricing, travelFee: Number(e.target.value) })} className={cn(inputCls, "pl-9")} /></Affix>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <SwitchCard icon={Receipt} title="Show fee breakdown" description="Customers see service price, platform fee and tax separately."
                  checked={draft.pricing.showFeeBreakdown} onChange={(v) => patch("pricing", { ...draft.pricing, showFeeBreakdown: v })} />
                <div className="flex items-start gap-3 rounded-2xl bg-muted/40 p-4 text-sm leading-relaxed text-muted-foreground">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-foreground" />
                  ServiceHub adds a platform fee ($5.00) to each booking and deducts a category commission (8–15%) from your earnings at payout time.
                </div>
              </div>
            </Panel>
          )}

          {/* PAYMENTS */}
          {tab === "payments" && (
            <Panel icon={CreditCard} title="Payment methods accepted" description="Customers can only choose methods you enable." action={<SaveBtn label="Payment methods" />}>
              <div className="grid gap-4 md:grid-cols-2">
                {([
                  ["card", "Credit / debit card", "Visa, Mastercard, Amex", CreditCard],
                  ["bkash", "bKash", "Mobile wallet", Smartphone],
                  ["nagad", "Nagad", "Mobile wallet", Wallet],
                  ["cash", "Cash on service", "Collected by your staff after the job", Banknote],
                ] as const).map(([k, t, d, Ic]) => (
                  <SwitchCard key={k} icon={Ic} title={t} description={d} checked={draft.payments[k]} onChange={(v) => patch("payments", { ...draft.payments, [k]: v })} />
                ))}
              </div>
              {methodsOn === 0 && <p className="mt-4 rounded-xl bg-amber-500/10 px-4 py-3 text-sm text-amber-700">Enable at least one method so customers can pay you.</p>}
            </Panel>
          )}

          {/* NOTIFICATIONS */}
          {tab === "notifications" && (
            <Panel icon={Bell} title="Notifications" description="Choose what you want to be alerted about." action={<SaveBtn label="Notifications" />}>
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">Alert me about</p>
              <div className="grid gap-4 md:grid-cols-2">
                {([["newOrder", "New booking requests", CalendarClock], ["orderUpdates", "Order updates & cancellations", RotateCcw], ["payouts", "Payouts & payments", Wallet], ["reviews", "New reviews", MessageSquare], ["marketing", "Tips & promotions", Zap]] as const).map(([k, t, Ic]) => (
                  <SwitchCard key={k} icon={Ic} title={t} checked={draft.notifications[k]} onChange={(v) => patch("notifications", { ...draft.notifications, [k]: v })} />
                ))}
              </div>
              <p className="mb-3 mt-8 text-xs font-bold uppercase tracking-wider text-muted-foreground">Deliver via</p>
              <div className="grid gap-4 md:grid-cols-2">
                <SwitchCard icon={Mail} title="Email alerts" checked={draft.notifications.email} onChange={(v) => patch("notifications", { ...draft.notifications, email: v })} />
              </div>
            </Panel>
          )}

          {/* DANGER */}
          {tab === "danger" && (
            <Panel tone="danger" icon={AlertTriangle} title="Danger zone" description="Pause or deactivate your business.">
              <div className="flex flex-col gap-5 rounded-2xl border border-rose-500/25 bg-rose-500/5 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="flex items-start gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600"><Power className="h-5 w-5" /></span>
                  <div>
                    <p className="text-base font-semibold text-foreground">{saved.active ? "Deactivate business" : "Business is deactivated"}</p>
                    <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">{saved.active ? "Your services are hidden from the marketplace and new bookings stop. Existing orders are not affected." : "Reactivate to appear in the marketplace again."}</p>
                  </div>
                </div>
                {saved.active ? (
                  <Button variant="outline" className="h-11 rounded-xl border-rose-500/40 px-6 text-rose-600 hover:bg-rose-500/10 hover:text-rose-600" onClick={() => setConfirmOpen(true)}>Deactivate</Button>
                ) : (
                  <Button className="h-11 gap-2 rounded-xl px-6" disabled={saving} onClick={() => { setSaved({ ...saved, active: true }); if (!live) toast.success("Business reactivated"); }}><CheckCircle2 className="h-4 w-4" />Reactivate</Button>
                )}
              </div>
            </Panel>
          )}
        </div>
      </div>

      {/* Unsaved changes bar */}
      {dirty && (
        <div className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-2xl items-center justify-between gap-3 rounded-2xl border border-border bg-card/95 p-3 pl-5 shadow-2xl backdrop-blur md:left-[calc(50%+144px)] md:right-auto md:w-[640px] md:-translate-x-1/2">
          <p className="flex items-center gap-2 text-sm font-medium text-foreground"><span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />You have unsaved changes</p>
          <div className="flex items-center gap-2">
            <Button variant="ghost" className="h-10 rounded-xl text-sm" onClick={discard} disabled={saving}>Discard</Button>
            <Button className="h-10 gap-2 rounded-xl px-5 text-sm font-semibold" disabled={saving} onClick={() => save()}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save changes</Button>
          </div>
        </div>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Deactivate your business?</DialogTitle><DialogDescription>Customers will no longer see your services or be able to book you. You can reactivate any time.</DialogDescription></DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Keep active</Button>
            <Button variant="destructive" disabled={saving} onClick={() => { setSaved({ ...saved, active: false }); setConfirmOpen(false); if (!live) toast.success("Business deactivated"); }}>Deactivate</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardPage>
  );
}

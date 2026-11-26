"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Bell, Clock, CreditCard, MapPin, Plus, Receipt, Save, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DashboardPage, PageHeader } from "@/components/customer/PageHeader";
import { Field, NativeSelect, SectionCard, ToggleRow } from "@/components/provider/FormBits";
import { useStored } from "@/data/provider/useStored";
import { BusinessSettings, DEFAULT_SETTINGS, SETTINGS_KEY, WEEK_DAYS } from "@/data/provider/businessData";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "hours", label: "Business hours", icon: Clock },
  { id: "areas", label: "Service areas", icon: MapPin },
  { id: "booking", label: "Booking rules", icon: SlidersHorizontal },
  { id: "pricing", label: "Pricing & tax", icon: Receipt },
  { id: "payments", label: "Payment methods", icon: CreditCard },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "danger", label: "Danger zone", icon: AlertTriangle },
] as const;
type TabId = (typeof TABS)[number]["id"];

export default function BusinessSettingsView() {
  const [saved, setSaved, hydrated] = useStored<BusinessSettings>(SETTINGS_KEY, DEFAULT_SETTINGS);
  const [draft, setDraft] = useState<BusinessSettings>(DEFAULT_SETTINGS);
  const [tab, setTab] = useState<TabId>("hours");
  const [areaInput, setAreaInput] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => { if (hydrated) setDraft(saved); }, [hydrated, saved]);

  const save = (label: string) => {
    setSaved(draft);
    toast.success(`${label} saved`);
  };

  const patch = <K extends keyof BusinessSettings>(key: K, value: BusinessSettings[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const SaveBtn = ({ label }: { label: string }) => (
    <Button size="sm" className="gap-1.5 rounded-xl" onClick={() => save(label)}><Save className="h-3.5 w-3.5" />Save {label.toLowerCase()}</Button>
  );

  const addArea = () => {
    const v = areaInput.trim();
    if (!v) return;
    if (draft.areas.some((a) => a.toLowerCase() === v.toLowerCase())) return toast.error("Area already added");
    patch("areas", [...draft.areas, v]);
    setAreaInput("");
  };

  return (
    <DashboardPage>
      <PageHeader title="Business Settings" description="Control how customers can book you and how your business operates." />

      <div className="grid gap-6 lg:grid-cols-[230px_minmax(0,1fr)]">
        {/* Tabs */}
        <nav className="flex gap-1 overflow-x-auto rounded-2xl border border-border bg-card p-2 shadow-sm lg:flex-col lg:overflow-visible">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={cn("flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors",
                  tab === t.id ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  t.id === "danger" && tab !== t.id && "text-rose-600 hover:text-rose-600")}>
                <Icon className="h-4 w-4" />{t.label}
              </button>
            );
          })}
        </nav>

        <div className="min-w-0 space-y-6">
          {tab === "hours" && (
            <SectionCard title="Business hours" description="Customers can only pick time slots inside these hours." action={<SaveBtn label="Hours" />}>
              <div className="space-y-2">
                {WEEK_DAYS.map((d) => {
                  const h = draft.hours[d];
                  const set = (p: Partial<typeof h>) => patch("hours", { ...draft.hours, [d]: { ...h, ...p } });
                  return (
                    <div key={d} className="flex flex-wrap items-center gap-3 rounded-xl border border-border/60 px-4 py-2.5">
                      <div className="flex w-36 items-center gap-3"><Switch checked={h.open} onCheckedChange={(v) => set({ open: v })} aria-label={`${d} open`} /><span className="text-sm font-medium">{d}</span></div>
                      {h.open ? (
                        <div className="flex items-center gap-2 text-sm">
                          <Input type="time" value={h.from} onChange={(e) => set({ from: e.target.value })} className="h-8 w-[118px] text-xs" />
                          <span className="text-muted-foreground">to</span>
                          <Input type="time" value={h.to} onChange={(e) => set({ to: e.target.value })} className="h-8 w-[118px] text-xs" />
                        </div>
                      ) : <span className="text-xs text-muted-foreground">Closed</span>}
                    </div>
                  );
                })}
              </div>
            </SectionCard>
          )}

          {tab === "areas" && (
            <SectionCard title="Service areas" description="Neighbourhoods where you accept jobs." action={<SaveBtn label="Areas" />}>
              <div className="flex gap-2">
                <Input value={areaInput} onChange={(e) => setAreaInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addArea(); } }} placeholder="e.g. Mirpur DOHS" className="max-w-sm" />
                <Button variant="outline" className="gap-1.5" onClick={addArea}><Plus className="h-4 w-4" />Add area</Button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {draft.areas.map((a) => (
                  <span key={a} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 py-1 pl-3 pr-1.5 text-xs font-medium">
                    <MapPin className="h-3 w-3 text-primary" />{a}
                    <button onClick={() => patch("areas", draft.areas.filter((x) => x !== a))} className="rounded-full p-0.5 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600" aria-label={`Remove ${a}`}><X className="h-3 w-3" /></button>
                  </span>
                ))}
                {draft.areas.length === 0 && <p className="text-sm text-muted-foreground">No areas yet — customers will not find you in search.</p>}
              </div>
            </SectionCard>
          )}

          {tab === "booking" && (
            <SectionCard title="Booking rules" description="Rules applied to every new booking request." action={<SaveBtn label="Booking rules" />}>
              <div className="space-y-4">
                <ToggleRow title="Auto-accept bookings" description="Instantly confirm requests that fit your hours and daily limit.">
                  <Switch checked={draft.booking.autoAccept} onCheckedChange={(v) => patch("booking", { ...draft.booking, autoAccept: v })} />
                </ToggleRow>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Minimum notice (hours)" hint="How far ahead customers must book.">
                    <Input type="number" min={0} value={draft.booking.minNoticeHours} onChange={(e) => patch("booking", { ...draft.booking, minNoticeHours: Number(e.target.value) })} />
                  </Field>
                  <Field label="Max bookings per day">
                    <Input type="number" min={1} value={draft.booking.maxPerDay} onChange={(e) => patch("booking", { ...draft.booking, maxPerDay: Number(e.target.value) })} />
                  </Field>
                  <Field label="Free cancellation window (hours)" hint="Customers cancel free before this window.">
                    <NativeSelect value={draft.booking.cancellationHours} onChange={(e) => patch("booking", { ...draft.booking, cancellationHours: Number(e.target.value) })}>
                      {[2, 6, 12, 24, 48, 72].map((h) => <option key={h} value={h}>{h} hours before</option>)}
                    </NativeSelect>
                  </Field>
                  <Field label="Buffer between jobs (minutes)">
                    <NativeSelect value={draft.booking.bufferMinutes} onChange={(e) => patch("booking", { ...draft.booking, bufferMinutes: Number(e.target.value) })}>
                      {[0, 15, 30, 45, 60].map((m) => <option key={m} value={m}>{m === 0 ? "No buffer" : `${m} minutes`}</option>)}
                    </NativeSelect>
                  </Field>
                </div>
              </div>
            </SectionCard>
          )}

          {tab === "pricing" && (
            <SectionCard title="Pricing & tax" description="How prices are displayed to customers." action={<SaveBtn label="Pricing" />}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Display currency">
                  <NativeSelect value={draft.pricing.currency} onChange={(e) => patch("pricing", { ...draft.pricing, currency: e.target.value as "USD" | "BDT" })}>
                    <option value="USD">USD ($)</option><option value="BDT">BDT (৳)</option>
                  </NativeSelect>
                </Field>
                <Field label="Tax / VAT (%)"><Input type="number" min={0} max={30} value={draft.pricing.taxPercent} onChange={(e) => patch("pricing", { ...draft.pricing, taxPercent: Number(e.target.value) })} /></Field>
                <Field label="Travel fee" hint="Optional flat fee added to each booking."><Input type="number" min={0} value={draft.pricing.travelFee} onChange={(e) => patch("pricing", { ...draft.pricing, travelFee: Number(e.target.value) })} /></Field>
              </div>
              <div className="mt-4 space-y-3">
                <ToggleRow title="Show fee breakdown" description="Customers see service price, platform fee and tax separately.">
                  <Switch checked={draft.pricing.showFeeBreakdown} onCheckedChange={(v) => patch("pricing", { ...draft.pricing, showFeeBreakdown: v })} />
                </ToggleRow>
                <p className="rounded-xl bg-muted/40 px-4 py-3 text-xs text-muted-foreground">ServiceHub adds a platform fee ($5.00) to each booking and deducts a category commission (8–15%) from your earnings at payout time.</p>
              </div>
            </SectionCard>
          )}

          {tab === "payments" && (
            <SectionCard title="Payment methods accepted" description="Customers can only choose methods you enable." action={<SaveBtn label="Payment methods" />}>
              <div className="space-y-3">
                {([["card", "Credit / debit card", "Visa, Mastercard, Amex"], ["bkash", "bKash", "Mobile wallet"], ["nagad", "Nagad", "Mobile wallet"], ["cash", "Cash on service", "Collected by your staff after the job"]] as const).map(([k, t, d]) => (
                  <ToggleRow key={k} title={t} description={d}>
                    <Switch checked={draft.payments[k]} onCheckedChange={(v) => patch("payments", { ...draft.payments, [k]: v })} />
                  </ToggleRow>
                ))}
              </div>
            </SectionCard>
          )}

          {tab === "notifications" && (
            <SectionCard title="Notifications" description="Choose what you want to be alerted about." action={<SaveBtn label="Notifications" />}>
              <div className="space-y-3">
                {([["newOrder", "New booking requests"], ["orderUpdates", "Order updates & cancellations"], ["payouts", "Payouts & payments"], ["reviews", "New reviews"], ["marketing", "Tips & promotions"]] as const).map(([k, t]) => (
                  <ToggleRow key={k} title={t}><Switch checked={draft.notifications[k]} onCheckedChange={(v) => patch("notifications", { ...draft.notifications, [k]: v })} /></ToggleRow>
                ))}
                <div className="grid gap-3 pt-2 sm:grid-cols-2">
                  <ToggleRow title="Email alerts"><Switch checked={draft.notifications.email} onCheckedChange={(v) => patch("notifications", { ...draft.notifications, email: v })} /></ToggleRow>
                  <ToggleRow title="SMS alerts"><Switch checked={draft.notifications.sms} onCheckedChange={(v) => patch("notifications", { ...draft.notifications, sms: v })} /></ToggleRow>
                </div>
              </div>
            </SectionCard>
          )}

          {tab === "danger" && (
            <SectionCard title="Danger zone" description="Pause or deactivate your business." className="border-rose-500/30">
              <div className="flex flex-col gap-4 rounded-xl border border-rose-500/20 bg-rose-500/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold">{saved.active ? "Deactivate business" : "Business is deactivated"}</p>
                  <p className="text-xs text-muted-foreground">{saved.active ? "Your services are hidden from the marketplace and new bookings stop. Existing orders are not affected." : "Reactivate to appear in the marketplace again."}</p>
                </div>
                {saved.active ? (
                  <Button variant="outline" className="border-rose-500/40 text-rose-600 hover:bg-rose-500/10 hover:text-rose-600" onClick={() => setConfirmOpen(true)}>Deactivate</Button>
                ) : (
                  <Button onClick={() => { setSaved({ ...saved, active: true }); toast.success("Business reactivated"); }}>Reactivate</Button>
                )}
              </div>
            </SectionCard>
          )}
        </div>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Deactivate your business?</DialogTitle><DialogDescription>Customers will no longer see your services or be able to book you. You can reactivate any time.</DialogDescription></DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Keep active</Button>
            <Button variant="destructive" onClick={() => { setSaved({ ...saved, active: false }); setConfirmOpen(false); toast.success("Business deactivated"); }}>Deactivate</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardPage>
  );
}

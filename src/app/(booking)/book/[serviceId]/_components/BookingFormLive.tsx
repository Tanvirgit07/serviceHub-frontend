"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { AlertTriangle, ArrowLeft, ArrowRight, BadgeCheck, Banknote, CalendarDays, Check, Clock, CreditCard, LogIn, MapPin, MapPinned, Plus, ShieldCheck, Smartphone, Wallet, ClipboardList, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingStepper } from "@/components/customer/BookingStepper";
import { BookingCalendar } from "@/components/customer/BookingCalendar";
import { SlotPicker } from "@/components/customer/SlotPicker";
import { useBookingDraft } from "@/components/customer/useBookingDraft";
import { formatCurrency } from "@/data/customerData";
import { useCatalogDetail } from "@/features/catalog/hooks";
import { useBookingAddresses, usePaymentMethods } from "@/features/orders/hooks";
import { PAYMENT_LABEL } from "@/features/orders/adapter";
import type { ApiAddress } from "@/features/account/api";
import { cn } from "@/lib/utils";
import { Card, FieldError, MissingService, ServiceMini, SummaryCard, isoDate } from "../../../_components/shared";

const PAYMENT_INFO: Record<string, { title: string; hint: string; tag: string; icon: React.ElementType }> = {
  CARD: {
    title: "Card / Online",
    hint: "Pay securely by Visa, Mastercard, or Stripe after provider accepts.",
    tag: "Protected",
    icon: CreditCard,
  },
  BKASH: {
    title: "bKash",
    hint: "Pay via bKash mobile wallet once the provider confirms.",
    tag: "Instant",
    icon: Smartphone,
  },
  NAGAD: {
    title: "Nagad",
    hint: "Pay directly from your Nagad account after confirmation.",
    tag: "Instant",
    icon: Smartphone,
  },
  CASH: {
    title: "Cash on Service",
    hint: "Pay in cash directly to the provider after the job is completed.",
    tag: "Pay later",
    icon: Banknote,
  },
};

const longDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const addrText = (a: Pick<ApiAddress, "line1" | "area" | "city">) => [a.line1, a.area, a.city].filter(Boolean).join(", ");
const NOTES_MAX = 1000;

/** Booking step 1 against the real API: live slots, saved addresses, payment method preference. */
export default function BookingFormLive({ serviceId }: { serviceId: string }) {
  const router = useRouter();
  const { status } = useSession();
  const signedIn = status === "authenticated";
  const { draft, update, hydrated } = useBookingDraft(serviceId);
  const detail = useCatalogDetail(serviceId);
  const { list: addrQ, create: addrCreate } = useBookingAddresses(signedIn);
  const { methods, maintenance } = usePaymentMethods();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [adding, setAdding] = useState(false);
  const [newAddr, setNewAddr] = useState({ label: "Home", line1: "", area: "", city: "" });

  const addresses = useMemo(() => addrQ.data ?? [], [addrQ.data]);

  // Preselect the default address once the list is known (the saved draft may hold a stale/dummy id).
  useEffect(() => {
    if (!hydrated || !addrQ.data || !addrQ.data.length) return;
    if (!addrQ.data.some((a) => a.id === draft.addressId)) update({ addressId: (addrQ.data.find((a) => a.isDefault) ?? addrQ.data[0]).id });
  }, [hydrated, addrQ.data, draft.addressId, update]);

  const { minDate, maxDate } = useMemo(() => {
    const b = new Date();
    b.setDate(b.getDate() + 120);
    return { minDate: isoDate(new Date()), maxDate: isoDate(b) };
  }, []);

  if (!hydrated || detail.isLoading) {
    return (
      <div className="container mx-auto space-y-4 px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-full" /><Skeleton className="h-72 w-full rounded-lg" /><Skeleton className="h-48 w-full rounded-lg" />
      </div>
    );
  }
  if (detail.isError) {
    const gone = /not found/i.test(detail.error.message);
    if (gone) return <MissingService />;
    return (
      <div className="mx-auto w-full max-w-lg px-4 py-20 text-center">
        <h1 className="text-xl font-bold">We could not load this service</h1>
        <p className="mt-2 text-sm text-muted-foreground">{detail.error.message}</p>
        <Button className="mt-6 gap-2" onClick={() => detail.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button>
      </div>
    );
  }
  if (!detail.data) return <MissingService />;
  const { service, provider } = detail.data;

  const selectedAddress = addresses.find((a) => a.id === draft.addressId);
  const methodChoice = methods.includes(draft.paymentMethod as never) ? draft.paymentMethod : "";
  const unavailable = !service.availability || !provider.isAcceptingOrders;

  const validate = () => {
    const e: Record<string, string> = {};
    if (!draft.date) e.date = "Please choose a date.";
    else if (!draft.slotStart) e.timeSlot = "Please choose an available time.";
    if (signedIn && !selectedAddress) e.address = addresses.length ? "Please select an address." : "Please add an address for the visit.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) { setTimeout(() => document.querySelector("[data-error]")?.scrollIntoView({ behavior: "smooth", block: "center" }), 0); return; }
    if (!signedIn) { router.push(`/signin?callbackUrl=${encodeURIComponent(`/book/${serviceId}`)}`); return; }
    router.push(`/book/${serviceId}/review`);
  };

  const saveAddress = () => {
    if (!newAddr.line1.trim() || !newAddr.city.trim()) { setErrors((e) => ({ ...e, address: "Street address and city are required." })); return; }
    addrCreate.mutate(
      { label: newAddr.label, line1: newAddr.line1.trim(), area: newAddr.area.trim() || null, city: newAddr.city.trim(), isDefault: addresses.length === 0 },
      { onSuccess: (a) => { update({ addressId: a.id }); setAdding(false); setNewAddr({ label: "Home", line1: "", area: "", city: "" }); setErrors((e) => ({ ...e, address: "" })); } }
    );
  };

  const showAddForm = signedIn && addrQ.isSuccess && (adding || addresses.length === 0);

  return (
    <form onSubmit={submit} className="container mx-auto px-4 pb-28 pt-8 sm:px-6 lg:px-8 lg:pb-12">
      <BookingStepper current={0} />

      <div className="mt-7 flex flex-col gap-3 border-b border-border/60 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Step 1 of 4</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Tell us about your booking</h1>
          <p className="mt-1 text-sm text-muted-foreground">Choose when and where you need the service. You will review everything before submitting.</p>
        </div>
        <Link
          href={`/services/${service.id}`}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-border/80 bg-card px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
        >
          <ArrowLeft className="h-3.5 w-3.5" />Back to service
        </Link>
      </div>

      {maintenance?.enabled && (
        <div className="mt-6 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{maintenance.message || "ServiceHub is under maintenance. Bookings are temporarily unavailable."}</div>
      )}
      {unavailable && (
        <div className="mt-6 flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/5 p-3 text-sm text-rose-700 dark:text-rose-400"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />This service is not taking bookings right now ({!service.availability ? "it is marked unavailable" : "the provider is not accepting orders"}). You can still look at the times, but the booking may be refused.</div>
      )}
      {draft.slotNotice && (
        <div className="mt-6 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{draft.slotNotice}</div>
      )}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <Card title="Date & time" description="Pick a day, then a time window that suits you." icon={CalendarDays}>
            <div className="grid gap-8 md:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
              <div data-error={errors.date ? true : undefined} className="rounded-lg border border-border/80 bg-muted/25 p-4">
                <BookingCalendar value={draft.date} onChange={(d) => update({ date: d, timeSlot: "", slotStart: "", slotNotice: "" })} min={minDate} max={maxDate} />
                <FieldError msg={errors.date} />
                <div className="mt-3 flex items-center gap-4 border-t border-border/70 pt-3 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-primary" />Selected</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm ring-1 ring-primary/50" />Today</span>
                </div>
              </div>
              <div data-error={errors.timeSlot ? true : undefined}>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <Label className="text-sm font-semibold">Available time slots</Label>
                  {draft.date && <span className="rounded-md bg-muted px-2.5 py-1 text-[11px] font-semibold text-foreground">{longDate(draft.date)}</span>}
                </div>
                <SlotPicker serviceId={serviceId} date={draft.date} value={draft.slotStart ?? ""} onChange={(s) => { update({ slotStart: s.start, timeSlot: s.label, slotNotice: "" }); setErrors((e) => ({ ...e, timeSlot: "" })); }} />
                <FieldError msg={errors.timeSlot} />
              </div>
            </div>
          </Card>

          <Card title="Service location" description="Where should the professional come?" icon={MapPin}>
            <div data-error={errors.address ? true : undefined}>
              {status === "loading" ? (
                <div className="grid gap-3 sm:grid-cols-2"><Skeleton className="h-20 rounded-lg" /><Skeleton className="h-20 rounded-lg" /></div>
              ) : !signedIn ? (
                <div className="flex flex-col gap-3 rounded-lg border border-primary/25 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="flex items-center gap-2 text-sm"><LogIn className="h-4 w-4 shrink-0 text-primary" />Sign in to choose or add your address. Your date and time are saved.</p>
                  <Button asChild size="sm"><Link href={`/signin?callbackUrl=${encodeURIComponent(`/book/${serviceId}`)}`}>Sign in</Link></Button>
                </div>
              ) : addrQ.isLoading ? (
                <div className="grid gap-3 sm:grid-cols-2"><Skeleton className="h-20 rounded-lg" /><Skeleton className="h-20 rounded-lg" /></div>
              ) : addrQ.isError ? (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-4 text-sm"><p className="font-semibold text-rose-700 dark:text-rose-400">{addrQ.error.message || "Could not load your addresses"}</p><Button type="button" size="sm" variant="outline" className="mt-3" onClick={() => addrQ.refetch()}>Try again</Button></div>
              ) : (
                <>
                  {addresses.length === 0 && <p className="mb-3 rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">You have no saved addresses yet. Add the address where the service should happen — it will be saved to your account.</p>}
                  <div className="grid gap-3 sm:grid-cols-2">
                    {addresses.map((a) => {
                      const on = draft.addressId === a.id;
                      return (
                        <label key={a.id} className={cn("relative flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors", on ? "border-slate-900 bg-muted/40 dark:border-slate-100" : "border-border/80 hover:border-slate-400 hover:bg-muted/30")}>
                          <input type="radio" name="address" className="sr-only" checked={on} onChange={() => { update({ addressId: a.id }); setErrors((e) => ({ ...e, address: "" })); }} />
                          <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", on ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900" : "bg-muted text-muted-foreground")}><MapPin className="h-4 w-4" /></span>
                          <div className="min-w-0 text-sm">
                            <p className="flex flex-wrap items-center gap-2 font-bold">{a.label}{a.isDefault && <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">Default</span>}</p>
                            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{addrText(a)}</p>
                          </div>
                          {on && <Check className="absolute right-3 top-3 h-4 w-4 text-foreground" />}
                        </label>
                      );
                    })}
                    {addresses.length > 0 && !adding && (
                      <button type="button" onClick={() => setAdding(true)} className="flex items-center gap-3 rounded-lg border border-dashed border-border/80 p-4 text-left transition-colors hover:border-slate-400 hover:bg-muted/30 sm:col-span-2">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-muted-foreground"><Plus className="h-4 w-4" /></span><span className="text-sm font-semibold">Add a new address</span>
                      </button>
                    )}
                  </div>
                  {showAddForm && (
                    <div className="mt-3 space-y-3 rounded-lg border border-border/80 bg-muted/25 p-4">
                      <p className="flex items-center gap-2 text-sm font-bold"><MapPinned className="h-4 w-4 text-foreground" />New address</p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <Label className="text-xs">Label</Label>
                          <div className="mt-1.5 flex gap-2">{["Home", "Office", "Other"].map((l) => (
                            <button key={l} type="button" onClick={() => setNewAddr((s) => ({ ...s, label: l }))} className={cn("rounded-lg border px-3 py-1 text-xs font-semibold transition-colors", newAddr.label === l ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900" : "border-border bg-background hover:bg-muted")}>{l}</button>
                          ))}</div>
                        </div>
                        <div><Label htmlFor="a-city" className="text-xs">City</Label><Input id="a-city" className="mt-1.5" value={newAddr.city} onChange={(e) => setNewAddr((s) => ({ ...s, city: e.target.value }))} placeholder="Dhaka" /></div>
                        <div className="sm:col-span-2"><Label htmlFor="a-line" className="text-xs">House, road, block</Label><Input id="a-line" className="mt-1.5" value={newAddr.line1} onChange={(e) => setNewAddr((s) => ({ ...s, line1: e.target.value }))} placeholder="House 42, Road 11, Block D" /></div>
                        <div className="sm:col-span-2"><Label htmlFor="a-area" className="text-xs">Area <span className="font-normal text-muted-foreground">(optional)</span></Label><Input id="a-area" className="mt-1.5" value={newAddr.area} onChange={(e) => setNewAddr((s) => ({ ...s, area: e.target.value }))} placeholder="Banani" /></div>
                      </div>
                      <div className="flex gap-2">
                        <Button type="button" size="sm" onClick={saveAddress} disabled={addrCreate.isPending}>{addrCreate.isPending ? "Saving…" : "Save address"}</Button>
                        {addresses.length > 0 && <Button type="button" size="sm" variant="outline" onClick={() => setAdding(false)} disabled={addrCreate.isPending}>Cancel</Button>}
                      </div>
                    </div>
                  )}
                </>
              )}
              <FieldError msg={errors.address} />
            </div>
          </Card>

          <Card title="Notes for the provider" description="Anything that helps them prepare: parking, gate code, pets, the problem to fix." icon={ClipboardList}>
            <div className="flex items-center justify-between"><Label htmlFor="notes" className="text-sm">Notes <span className="font-normal text-muted-foreground">(optional)</span></Label><span className="text-[11px] tabular-nums text-muted-foreground">{draft.notes.length}/{NOTES_MAX}</span></div>
            <Textarea id="notes" maxLength={NOTES_MAX} className="mt-1.5 min-h-[110px]" placeholder="Describe the work or add special instructions…" value={draft.notes} onChange={(e) => update({ notes: e.target.value })} />
          </Card>

          {methods.length > 0 && (
            <Card title="Payment method" description="Choose how you prefer to pay once the provider confirms your booking." icon={Wallet}>
              <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment method">
                {methods.map((m) => {
                  const on = methodChoice === m;
                  const meta = PAYMENT_INFO[m] ?? { title: PAYMENT_LABEL[m], hint: "Pay after provider confirms.", tag: "Available", icon: Wallet };
                  const Icon = meta.icon;
                  return (
                    <button
                      key={m}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => update({ paymentMethod: on ? "" : m })}
                      className={cn(
                        "relative flex items-start gap-3 rounded-lg border p-4 text-left transition-colors",
                        on
                          ? "border-slate-900 bg-muted/40 dark:border-slate-100"
                          : "border-border/80 bg-background hover:border-slate-400 hover:bg-muted/30",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                          on ? "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900" : "bg-muted text-muted-foreground",
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1 pr-5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-foreground">{meta.title}</span>
                          <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            {meta.tag}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{meta.hint}</p>
                      </div>
                      {on && <Check className="absolute right-3.5 top-3.5 h-4 w-4 text-foreground" />}
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                Optional — nothing is charged now. You only pay after the provider accepts.
              </p>
            </Card>
          )}
        </div>

        <SummaryCard>
          <ServiceMini service={service} />
          <div className="space-y-2.5 rounded-lg bg-muted/40 p-3.5 text-xs">
            <p className="flex items-start gap-2.5"><CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" /><span className={cn("font-semibold", !draft.date && "font-normal text-muted-foreground")}>{draft.date ? longDate(draft.date) : "Date not selected"}</span></p>
            <p className="flex items-start gap-2.5"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" /><span className={cn("font-semibold", !draft.slotStart && "font-normal text-muted-foreground")}>{draft.slotStart ? draft.timeSlot : "Time not selected"}</span></p>
            <p className="flex items-start gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" /><span className={cn("font-semibold", !selectedAddress && "font-normal text-muted-foreground")}>{selectedAddress ? addrText(selectedAddress) : "Address not selected"}</span></p>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Service price</span><span className="tabular-nums font-semibold">{formatCurrency(service.price)}</span></div>
            <p className="text-[11px] text-muted-foreground">Fees and taxes are calculated by ServiceHub when you submit — the exact total is shown on your confirmation.</p>
          </div>
          <Button type="submit" size="lg" className="hidden h-11 w-full gap-2 rounded-lg bg-slate-900 font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 lg:inline-flex">Continue to review <ArrowRight className="h-4 w-4" /></Button>
          <ul className="space-y-2 border-t border-border pt-4 text-[11px] text-muted-foreground">
            <li className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />You won&apos;t be charged yet</li>
            <li className="flex items-center gap-2"><Wallet className="h-3.5 w-3.5 shrink-0 text-emerald-600" />Pay only after the provider accepts</li>
            <li className="flex items-center gap-2"><BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />Cancel any time before the service starts</li>
          </ul>
        </SummaryCard>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 p-3 backdrop-blur lg:hidden">
        <div className="container mx-auto flex items-center justify-between gap-3 px-1">
          <div><p className="text-[11px] text-muted-foreground">Service price</p><p className="text-lg font-extrabold tabular-nums leading-tight">{formatCurrency(service.price)}</p></div>
          <Button type="submit" size="lg" className="gap-2 rounded-lg bg-slate-900 px-6 font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900">Continue <ArrowRight className="h-4 w-4" /></Button>
        </div>
      </div>
    </form>
  );
}

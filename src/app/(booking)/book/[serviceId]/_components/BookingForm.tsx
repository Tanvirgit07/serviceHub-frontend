"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarDays,
  Check,
  Clock,
  CloudSun,
  Home,
  Mail,
  MapPin,
  MapPinned,
  Moon,
  Paperclip,
  Phone,
  ShieldCheck,
  Sun,
  UserRound,
  Wallet,
  X,
  ClipboardList,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingStepper } from "@/components/customer/BookingStepper";
import { BookingCalendar } from "@/components/customer/BookingCalendar";
import { useBookingDraft } from "@/components/customer/useBookingDraft";
import { getServiceById, getStoredAddresses, TIME_SLOTS, calcPricing, formatCurrency, type Address } from "@/data/customerData";
import type { Service } from "@/data/servicesData";
import { cn } from "@/lib/utils";
import { Card, FieldError, MissingService, PriceRows, ServiceMini, SummaryCard, isoDate, resolveAddress } from "../../../_components/shared";

/** Start hour (24h) of a slot like "10:00 AM - 12:00 PM". */
function startHour(slot: string): number {
  const m = slot.match(/^(\d{1,2}):\d{2}\s*(AM|PM)/i);
  if (!m) return 9;
  const h = Number(m[1]) % 12;
  return m[2].toUpperCase() === "PM" ? h + 12 : h;
}

/** Group slots by part of the day so long lists stay scannable. */
const PERIODS = [
  { key: "morning", label: "Morning", icon: Sun, match: (t: string) => startHour(t) < 12 },
  { key: "afternoon", label: "Afternoon", icon: CloudSun, match: (t: string) => startHour(t) >= 12 && startHour(t) < 16 },
  { key: "evening", label: "Evening", icon: Moon, match: (t: string) => startHour(t) >= 16 },
] as const;

/** "08:00 AM - 10:00 AM" → "8:00 – 10:00 AM" (keeps both meridiems only when they differ). */
function compactSlot(slot: string): string {
  const m = slot.match(/^0?(\d{1,2}:\d{2})\s*(AM|PM)\s*-\s*0?(\d{1,2}:\d{2})\s*(AM|PM)$/i);
  if (!m) return slot;
  return m[2].toUpperCase() === m[4].toUpperCase() ? `${m[1]} – ${m[3]} ${m[4].toUpperCase()}` : `${m[1]} ${m[2].toUpperCase()} – ${m[3]} ${m[4].toUpperCase()}`;
}

const ADDRESS_ICON: Record<string, React.ElementType> = { Home, Office: Building2, Other: MapPinned };

const longDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export default function BookingForm({ serviceId }: { serviceId: string }) {
  const router = useRouter();
  const { draft, update, hydrated } = useBookingDraft(serviceId);
  const [service, setService] = useState<Service | undefined>();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [ready, setReady] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setService(getServiceById(serviceId));
    setAddresses(getStoredAddresses());
    setReady(true);
  }, [serviceId]);

  // Preselect default address once on first load
  useEffect(() => {
    if (!hydrated || !addresses.length) return;
    if (draft.addressId !== "new" && !addresses.some((a) => a.id === draft.addressId)) {
      update({ addressId: (addresses.find((a) => a.isDefault) ?? addresses[0]).id });
    }
  }, [hydrated, addresses, draft.addressId, update]);

  /** bookable window: tomorrow … 60 days ahead */
  const { minDate, maxDate } = useMemo(() => {
    const a = new Date();
    a.setDate(a.getDate() + 1);
    const b = new Date();
    b.setDate(b.getDate() + 60);
    return { minDate: isoDate(a), maxDate: isoDate(b) };
  }, []);

  if (!ready || !hydrated) {
    return (
      <div className="container mx-auto space-y-4 px-4 py-8 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-72 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }
  if (!service) return <MissingService />;

  const pricing = calcPricing(service, draft.coupon);
  const addressText = resolveAddress(draft, addresses);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!draft.date) e.date = "Please choose a date.";
    if (!draft.timeSlot) e.timeSlot = "Please choose a time slot.";
    if (draft.addressId === "new" ? !draft.customAddress.trim() : !draft.addressId) e.address = "Please select or enter an address.";
    if (!draft.name.trim()) e.name = "Name is required.";
    if (!/^[+\d][\d\s-]{6,}$/.test(draft.phone.trim())) e.phone = "Enter a valid phone number.";
    if (!/^\S+@\S+\.\S+$/.test(draft.email.trim())) e.email = "Enter a valid email.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (validate()) router.push(`/book/${serviceId}/review`);
    else document.querySelector("[data-error]")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <form onSubmit={submit} className="container mx-auto px-4 pb-28 pt-8 sm:px-6 lg:px-8 lg:pb-12">
      <BookingStepper current={0} />

      {/* heading */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">Step 1 of 4</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Tell us about your booking</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Choose when and where you need the service. You will review everything before submitting.</p>
        </div>
        <Link href={`/services/${service.id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Back to service
        </Link>
      </div>

      {/* two columns: the summary starts level with the first card */}
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          {/* 1 · Date & time */}
          <Card title="Date & time" description="Pick a day, then a time window that suits you." icon={CalendarDays}>
            <div className="grid gap-8 md:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
              <div data-error={errors.date ? true : undefined} className="rounded-2xl border border-border bg-muted/30 p-4">
                <BookingCalendar value={draft.date} onChange={(d) => update({ date: d })} min={minDate} max={maxDate} />
                <FieldError msg={errors.date} />
                <div className="mt-3 flex items-center gap-4 border-t border-border pt-3 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-primary" />Selected</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm ring-1 ring-primary/50" />Today</span>
                  <span className="ml-auto">Bookable up to 60 days ahead</span>
                </div>
              </div>

              <div data-error={errors.timeSlot ? true : undefined}>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <Label className="text-sm">Available time slots</Label>
                  {draft.date && <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">{longDate(draft.date)}</span>}
                </div>

                {!draft.date && (
                  <div className="mb-3 flex items-center gap-2 rounded-xl border border-dashed border-border bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground">
                    <CalendarDays className="h-4 w-4 shrink-0" />
                    Choose a date on the calendar to enable the time slots.
                  </div>
                )}

                <div className={cn("space-y-4", !draft.date && "pointer-events-none opacity-50")}>
                  {PERIODS.map((p) => {
                    const slots = TIME_SLOTS.filter(p.match);
                    if (slots.length === 0) return null;
                    const Icon = p.icon;
                    return (
                      <div key={p.key}>
                        <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
                          <Icon className="h-3.5 w-3.5" />
                          {p.label}
                        </p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {slots.map((t) => {
                            const on = draft.timeSlot === t;
                            return (
                              <button
                                key={t}
                                type="button"
                                onClick={() => update({ timeSlot: t })}
                                aria-pressed={on}
                                aria-label={`Time slot ${t}`}
                                className={cn(
                                  "relative flex items-center justify-center whitespace-nowrap rounded-xl border px-3 py-2.5 text-[13px] font-semibold tabular-nums transition-all",
                                  on
                                    ? "border-primary bg-primary text-primary-foreground shadow-md shadow-primary/25"
                                    : "border-border bg-background hover:border-primary/50 hover:bg-primary/5"
                                )}
                              >
                                {compactSlot(t)}
                                {on && <Check className="absolute right-2 h-3.5 w-3.5" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <FieldError msg={errors.timeSlot} />
              </div>
            </div>
          </Card>

          {/* 2 · Location */}
          <Card title="Service location" description="Where should the professional come?" icon={MapPin}>
            <div data-error={errors.address ? true : undefined}>
              <div className="grid gap-3 sm:grid-cols-2">
                {addresses.map((a) => {
                  const Icon = ADDRESS_ICON[a.label] ?? MapPin;
                  const on = draft.addressId === a.id;
                  return (
                    <label
                      key={a.id}
                      className={cn(
                        "relative flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-all",
                        on ? "border-primary bg-primary/5 shadow-sm ring-1 ring-primary/30" : "border-border hover:border-primary/40 hover:bg-muted/40"
                      )}
                    >
                      <input type="radio" name="address" className="sr-only" checked={on} onChange={() => update({ addressId: a.id })} />
                      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 text-sm">
                        <p className="flex flex-wrap items-center gap-2 font-bold">
                          {a.label}
                          {a.isDefault && <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">Default</span>}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{a.line}, {a.city}</p>
                      </div>
                      {on && <Check className="absolute right-3 top-3 h-4 w-4 text-primary" />}
                    </label>
                  );
                })}

                <label
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-xl border border-dashed p-4 transition-all sm:col-span-2",
                    draft.addressId === "new" ? "border-primary bg-primary/5 ring-1 ring-primary/30" : "border-border hover:border-primary/40 hover:bg-muted/40"
                  )}
                >
                  <input type="radio" name="address" className="sr-only" checked={draft.addressId === "new"} onChange={() => update({ addressId: "new" })} />
                  <span className={cn("flex h-9 w-9 items-center justify-center rounded-lg", draft.addressId === "new" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                    <MapPinned className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-bold">Use a different address</span>
                </label>
              </div>
              {draft.addressId === "new" && (
                <Textarea className="mt-3" placeholder="House, road, area, city" value={draft.customAddress} onChange={(e) => update({ customAddress: e.target.value })} />
              )}
              <FieldError msg={errors.address} />
            </div>
          </Card>

          {/* 3 · Requirements */}
          <Card title="Job details" description="The more detail you share, the better the quote and arrival." icon={ClipboardList}>
            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="req" className="text-sm">What do you need done?</Label>
                  <span className="text-[11px] tabular-nums text-muted-foreground">{draft.requirements.length}/500</span>
                </div>
                <Textarea id="req" maxLength={500} className="mt-1.5" placeholder="Describe the problem or the work you need…" value={draft.requirements} onChange={(e) => update({ requirements: e.target.value })} />
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <Label htmlFor="notes" className="text-sm">Special instructions <span className="font-normal text-muted-foreground">(optional)</span></Label>
                  <Textarea id="notes" className="mt-1.5 min-h-[104px]" placeholder="Parking, gate code, pets, etc." value={draft.notes} onChange={(e) => update({ notes: e.target.value })} />
                </div>
                <div>
                  <Label className="text-sm">Photos or files <span className="font-normal text-muted-foreground">(optional)</span></Label>
                  <label className="mt-1.5 flex min-h-[104px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border bg-muted/30 p-4 text-center text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/5">
                    <Paperclip className="h-5 w-5" />
                    <span className="font-semibold text-foreground">Click to add photos or files</span>
                    <span>Helps the pro prepare the right tools</span>
                    <input
                      type="file"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        const names = Array.from(e.target.files ?? []).map((f) => f.name);
                        update({ attachments: Array.from(new Set([...draft.attachments, ...names])) });
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {draft.attachments.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {draft.attachments.map((n) => (
                        <span key={n} className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px]">
                          {n}
                          <button type="button" aria-label={`Remove ${n}`} onClick={() => update({ attachments: draft.attachments.filter((x) => x !== n) })}>
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </Card>

          {/* 4 · Contact */}
          <Card title="Contact details" description="We will use these to confirm your booking." icon={UserRound}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div data-error={errors.name ? true : undefined}>
                <Label htmlFor="name" className="text-sm">Full name</Label>
                <div className="relative mt-1.5">
                  <UserRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="name" className="h-11 pl-10" value={draft.name} onChange={(e) => update({ name: e.target.value })} />
                </div>
                <FieldError msg={errors.name} />
              </div>
              <div data-error={errors.phone ? true : undefined}>
                <Label htmlFor="phone" className="text-sm">Phone</Label>
                <div className="relative mt-1.5">
                  <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="phone" className="h-11 pl-10" value={draft.phone} onChange={(e) => update({ phone: e.target.value })} />
                </div>
                <FieldError msg={errors.phone} />
              </div>
              <div className="sm:col-span-2" data-error={errors.email ? true : undefined}>
                <Label htmlFor="email" className="text-sm">Email</Label>
                <div className="relative mt-1.5">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input id="email" type="email" className="h-11 pl-10" value={draft.email} onChange={(e) => update({ email: e.target.value })} />
                </div>
                <FieldError msg={errors.email} />
              </div>
            </div>
          </Card>
        </div>

        {/* summary: sticky, aligned with the Date & time card */}
        <SummaryCard>
          <ServiceMini service={service} />

          <div className="space-y-2.5 rounded-xl bg-muted/50 p-3.5 text-xs">
            <p className="flex items-start gap-2.5">
              <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span className={cn("font-semibold", !draft.date && "font-normal text-muted-foreground")}>{draft.date ? longDate(draft.date) : "Date not selected"}</span>
            </p>
            <p className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span className={cn("font-semibold", !draft.timeSlot && "font-normal text-muted-foreground")}>{draft.timeSlot || "Time not selected"}</span>
            </p>
            <p className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span className={cn("font-semibold", !addressText && "font-normal text-muted-foreground")}>{addressText || "Address not selected"}</span>
            </p>
          </div>

          <PriceRows {...pricing} />

          <Button type="submit" size="lg" className="hidden w-full gap-2 rounded-xl font-semibold shadow-md lg:inline-flex">
            Continue to review <ArrowRight className="h-4 w-4" />
          </Button>

          <ul className="space-y-2 border-t border-border pt-4 text-[11px] text-muted-foreground">
            <li className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />You won&apos;t be charged yet</li>
            <li className="flex items-center gap-2"><Wallet className="h-3.5 w-3.5 shrink-0 text-emerald-600" />Pay only after the provider accepts</li>
            <li className="flex items-center gap-2"><BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />Free cancellation up to 24 hours before</li>
          </ul>
        </SummaryCard>
      </div>

      {/* mobile: sticky action bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 p-3 backdrop-blur lg:hidden">
        <div className="container mx-auto flex items-center justify-between gap-3 px-1">
          <div>
            <p className="text-[11px] text-muted-foreground">Total</p>
            <p className="text-lg font-extrabold tabular-nums leading-tight">{formatCurrency(pricing.total)}</p>
          </div>
          <Button type="submit" size="lg" className="gap-2 rounded-xl px-6 font-semibold">
            Continue <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </form>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  Home,
  LogIn,
  MapPin,
  Pencil,
  Phone,
  Receipt,
  ShieldCheck,
  Tag,
  UserRound,
  Wallet,
} from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingStepper } from "@/components/customer/BookingStepper";
import { useBookingDraft } from "@/components/customer/useBookingDraft";
import { COUPONS, calcPricing, formatCurrency, formatDate, getServiceById, getStoredAddresses, type Address } from "@/data/customerData";
import { createStoredOrder, type OrderItem } from "@/data/ordersData";
import type { Service } from "@/data/servicesData";
import { Card, MissingService, PriceRows, SummaryCard, isoDate, resolveAddress } from "../../../_components/shared";

export default function ReviewStep({ serviceId }: { serviceId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const { status } = useSession();
  const { draft, update, hydrated } = useBookingDraft(serviceId);
  const [service, setService] = useState<Service | undefined>();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [ready, setReady] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [termsError, setTermsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setService(getServiceById(serviceId));
    setAddresses(getStoredAddresses());
    setReady(true);
  }, [serviceId]);

  useEffect(() => { if (hydrated) setCouponInput(draft.coupon); }, [hydrated]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready || !hydrated || status === "loading") {
    return <div className="container mx-auto space-y-4 px-4 py-8 sm:px-6 lg:px-8"><Skeleton className="h-8 w-full" /><Skeleton className="h-72 w-full rounded-2xl" /></div>;
  }
  if (!service) return <MissingService />;

  const address = resolveAddress(draft, addresses);
  const incomplete = !draft.date || !draft.timeSlot || !address;
  const pricing = calcPricing(service, draft.coupon);
  const editHref = `/book/${serviceId}`;

  if (incomplete) {
    return (
      <div className="mx-auto w-full max-w-lg px-4 py-20 text-center">
        <h1 className="text-xl font-bold">Your booking details are incomplete</h1>
        <p className="mt-2 text-sm text-muted-foreground">Please choose a date, time and address first.</p>
        <Button asChild className="mt-6"><Link href={editHref}>Back to booking details</Link></Button>
      </div>
    );
  }

  const applyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) { update({ coupon: "" }); setCouponMsg(null); return; }
    if (COUPONS[code]) { update({ coupon: code }); setCouponMsg({ ok: true, text: `Coupon ${code} applied — ${COUPONS[code] * 100}% off.` }); }
    else { update({ coupon: "" }); setCouponMsg({ ok: false, text: "Invalid coupon code." }); }
  };

  const confirm = () => {
    if (!draft.termsAccepted) { setTermsError(true); return; }
    setSubmitting(true);
    const orderNumber = `ORD-${Math.floor(10000 + Math.random() * 90000)}`;
    const order: OrderItem = {
      id: `ord-${Date.now()}`,
      orderNumber,
      serviceId: service.id,
      serviceTitle: service.title,
      category: service.category,
      serviceImage: service.imageUrl,
      price: pricing.base,
      platformFee: pricing.platformFee,
      totalAmount: pricing.total,
      status: "PENDING",
      bookingDate: isoDate(new Date()),
      scheduledDate: draft.date,
      scheduledTimeSlot: draft.timeSlot,
      paymentMethod: "Pending",
      paymentStatus: "PENDING",
      customer: { name: draft.name, phone: draft.phone, address, notes: [draft.requirements, draft.notes].filter(Boolean).join(" — ") || undefined },
      provider: {
        id: service.provider.id,
        name: service.provider.name,
        avatar: service.provider.avatar ?? "",
        phone: service.provider.phone,
        email: service.provider.email,
        rating: service.provider.rating,
      },
    };
    createStoredOrder(order);
    update({ orderNumber });
    toast.success("Booking request submitted");
    router.push(`/book/confirmation?order=${orderNumber}`);
  };

  const EditLink = ({ label = "Edit" }: { label?: string }) => (
    <Link href={editHref} className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-semibold transition-colors hover:border-primary/40 hover:text-primary">
      <Pencil className="h-3 w-3" />
      {label}
    </Link>
  );

  return (
    <div className="container mx-auto px-4 pb-12 pt-8 sm:px-6 lg:px-8">
      <BookingStepper current={1} />

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">Step 2 of 4</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Review your booking</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Check the details below, then send your request to the provider.</p>
        </div>
        <Link href={editHref} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Back to details
        </Link>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          {/* Service + price details together */}
          <Card title="Service & price details" description="What you are booking and what it costs." icon={Receipt} action={<EditLink />}>
            <div className="flex flex-col gap-5 sm:flex-row">
              <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl bg-muted sm:aspect-auto sm:h-32 sm:w-48">
                <Image src={service.imageUrl} alt={service.title} fill sizes="200px" className="object-cover" />
                <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-neutral-800">{service.category}</span>
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-bold leading-snug">{service.title}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                  by {service.provider.name}
                  <BadgeCheck className="h-4 w-4 text-emerald-600" aria-label="Verified provider" />
                </p>
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  {service.duration}
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-6 border-t border-dashed border-border pt-6 md:grid-cols-2">
              {/* coupon */}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Promo code</p>
                <div className="mt-2 flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input value={couponInput} onChange={(e) => setCouponInput(e.target.value)} placeholder="Enter code" aria-label="Coupon code" className="h-10 pl-9 text-sm uppercase" />
                  </div>
                  <Button type="button" variant="outline" className="h-10" onClick={applyCoupon}>Apply</Button>
                </div>
                {couponMsg ? (
                  <p className={`mt-2 text-xs font-medium ${couponMsg.ok ? "text-emerald-600" : "text-rose-600"}`}>{couponMsg.text}</p>
                ) : (
                  <p className="mt-2 text-xs text-muted-foreground">Try <span className="font-semibold text-foreground">WELCOME10</span> or <span className="font-semibold text-foreground">HUB5</span>.</p>
                )}
              </div>

              {/* price breakdown */}
              <div className="rounded-xl bg-muted/50 p-4">
                <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Price details</p>
                <PriceRows {...pricing} />
              </div>
            </div>
          </Card>

          {/* Schedule & location */}
          <Card title="Schedule & location" description="When and where the professional will arrive." icon={CalendarDays} action={<EditLink />}>
            <dl className="grid gap-3 sm:grid-cols-2">
              <InfoTile icon={CalendarDays} label="Date" value={formatDate(draft.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} />
              <InfoTile icon={Clock} label="Time" value={draft.timeSlot} />
              <InfoTile icon={MapPin} label="Address" value={address} className="sm:col-span-2" />
              <InfoTile icon={UserRound} label="Contact" value={draft.name} sub={draft.phone} />
              <InfoTile icon={Phone} label="Email" value={draft.email} />
            </dl>
          </Card>

          {/* Requirements */}
          <Card title="Job details" description="What you asked the provider to do." icon={ClipboardList} action={<EditLink />}>
            <p className="text-sm leading-relaxed">{draft.requirements || <span className="text-muted-foreground">No requirements added.</span>}</p>
            {draft.notes && (
              <p className="mt-3 rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground"><span className="font-semibold text-foreground">Special instructions: </span>{draft.notes}</p>
            )}
            {draft.attachments.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">{draft.attachments.map((n) => <span key={n} className="rounded-full bg-muted px-2.5 py-1 text-[11px]">{n}</span>)}</div>
            )}
          </Card>

          {/* Cancellation */}
          <Card title="Cancellation policy" icon={ShieldCheck}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4">
                <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">More than 24 hours before</p>
                <p className="mt-1 text-xs text-muted-foreground">Free cancellation. Nothing is charged.</p>
              </div>
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4">
                <p className="text-sm font-bold text-amber-700 dark:text-amber-400">Within 24 hours</p>
                <p className="mt-1 text-xs text-muted-foreground">A small fee may apply, depending on the provider&apos;s policy.</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Confirm panel */}
        <SummaryCard title="Confirm your request">
          <div className="rounded-xl bg-primary/5 p-4">
            <p className="text-xs font-medium text-muted-foreground">Total to pay after acceptance</p>
            <p className="mt-1 text-3xl font-extrabold tabular-nums tracking-tight">{formatCurrency(pricing.total)}</p>
            {pricing.discount > 0 && <p className="mt-1 text-xs font-semibold text-emerald-600">You save {formatCurrency(pricing.discount)}</p>}
          </div>

          <div className="space-y-2 text-xs">
            <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 shrink-0 text-primary" /><span className="font-semibold">{formatDate(draft.date, { weekday: "short", day: "numeric", month: "short" })}</span></p>
            <p className="flex items-center gap-2"><Clock className="h-4 w-4 shrink-0 text-primary" /><span className="font-semibold">{draft.timeSlot}</span></p>
            <p className="flex items-start gap-2"><Home className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span className="font-semibold">{address}</span></p>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border p-3 text-xs transition-colors hover:bg-muted/40">
            <input type="checkbox" className="mt-0.5 accent-primary" checked={draft.termsAccepted} onChange={(e) => { update({ termsAccepted: e.target.checked }); setTermsError(false); }} />
            <span>I agree to the <Link href="/terms" className="font-semibold underline">Terms</Link> and the cancellation policy.</span>
          </label>
          {termsError && <p className="-mt-2 text-[11px] font-medium text-rose-600">Please accept the terms to continue.</p>}

          {status === "unauthenticated" ? (
            <div className="space-y-3 rounded-xl border border-primary/25 bg-primary/5 p-4">
              <p className="flex items-center gap-2 text-sm font-bold"><LogIn className="h-4 w-4 text-primary" />Sign in to submit your request</p>
              <p className="text-xs text-muted-foreground">Your selections are saved. You&apos;ll come right back here.</p>
              <div className="flex gap-2">
                <Button asChild className="flex-1"><Link href={`/signin?callbackUrl=${encodeURIComponent(pathname)}`}>Sign in</Link></Button>
                <Button asChild variant="outline" className="flex-1"><Link href={`/signup?callbackUrl=${encodeURIComponent(pathname)}`}>Sign up</Link></Button>
              </div>
            </div>
          ) : (
            <Button size="lg" className="w-full gap-2 rounded-xl font-semibold shadow-md" disabled={submitting} onClick={confirm}>
              <CheckCircle2 className="h-4 w-4" />{submitting ? "Submitting…" : "Confirm booking request"}
            </Button>
          )}

          <ul className="space-y-2 border-t border-border pt-4 text-[11px] text-muted-foreground">
            <li className="flex items-center gap-2"><Wallet className="h-3.5 w-3.5 shrink-0 text-emerald-600" />No payment now. You pay after the provider accepts.</li>
            <li className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />Verified, background-checked professional</li>
          </ul>
        </SummaryCard>
      </div>
    </div>
  );
}

function InfoTile({ icon: Icon, label, value, sub, className }: { icon: React.ElementType; label: string; value: string; sub?: string; className?: string }) {
  return (
    <div className={`flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-3.5 ${className ?? ""}`}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="h-4 w-4" /></span>
      <div className="min-w-0">
        <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 break-words text-sm font-semibold">{value}</dd>
        {sub && <dd className="text-xs text-muted-foreground">{sub}</dd>}
      </div>
    </div>
  );
}

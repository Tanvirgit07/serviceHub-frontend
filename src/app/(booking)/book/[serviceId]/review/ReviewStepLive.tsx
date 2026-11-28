"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { AlertTriangle, ArrowLeft, BadgeCheck, CalendarDays, CheckCircle2, ClipboardList, Clock, Home, LogIn, MapPin, Pencil, Receipt, ShieldCheck, Wallet, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BookingStepper } from "@/components/customer/BookingStepper";
import { useBookingDraft } from "@/components/customer/useBookingDraft";
import { formatCurrency, formatDate } from "@/data/customerData";
import { useCatalogDetail } from "@/features/catalog/hooks";
import { useBookingAddresses, useCreateOrder, orderKeys } from "@/features/orders/hooks";
import { PAYMENT_LABEL } from "@/features/orders/adapter";
import { codeOf, statusOf, type ApiPaymentMethod } from "@/features/orders/api";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, MissingService, SummaryCard } from "../../../_components/shared";

/** Booking step 2 against the real API. Money is shown as the service price only — the server computes fees/tax on POST /orders. */
export default function ReviewStepLive({ serviceId }: { serviceId: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const qc = useQueryClient();
  const { status } = useSession();
  const signedIn = status === "authenticated";
  const { draft, update, hydrated } = useBookingDraft(serviceId);
  const detail = useCatalogDetail(serviceId);
  const { list: addrQ } = useBookingAddresses(signedIn);
  const create = useCreateOrder();
  const [termsError, setTermsError] = useState(false);
  const locked = useRef(false); // hard guard against double submit
  const [cashIssue, setCashIssue] = useState<string | null>(null); // "cash is not available for this booking" — pick another method
  const [duplicate, setDuplicate] = useState<string | null>(null); // message of the "already booked on this day" warning

  const editHref = `/book/${serviceId}`;
  if (!hydrated || status === "loading" || detail.isLoading || (signedIn && addrQ.isLoading)) {
    return <div className="container mx-auto space-y-4 px-4 py-8 sm:px-6 lg:px-8"><Skeleton className="h-8 w-full" /><Skeleton className="h-72 w-full rounded-2xl" /></div>;
  }
  if (detail.isError) {
    if (/not found/i.test(detail.error.message)) return <MissingService />;
    return (
      <div className="mx-auto w-full max-w-lg px-4 py-20 text-center">
        <h1 className="text-xl font-bold">We could not load this service</h1><p className="mt-2 text-sm text-muted-foreground">{detail.error.message}</p>
        <Button className="mt-6 gap-2" onClick={() => detail.refetch()}><RefreshCw className="h-4 w-4" />Try again</Button>
      </div>
    );
  }
  if (!detail.data) return <MissingService />;
  const { service } = detail.data;

  const address = (addrQ.data ?? []).find((a) => a.id === draft.addressId);
  const incomplete = !draft.date || !draft.slotStart || (signedIn && !address);
  if (incomplete) {
    return (
      <div className="mx-auto w-full max-w-lg px-4 py-20 text-center">
        <h1 className="text-xl font-bold">Your booking details are incomplete</h1>
        <p className="mt-2 text-sm text-muted-foreground">Please choose a date, a time and an address first.</p>
        <Button asChild className="mt-6"><Link href={editHref}>Back to booking details</Link></Button>
      </div>
    );
  }
  const addressStr = address ? [address.line1, address.area, address.city].filter(Boolean).join(", ") : "";
  const method = (["CARD", "BKASH", "NAGAD", "CASH"] as const).find((m) => m === draft.paymentMethod) as ApiPaymentMethod | undefined;

  const backToSlots = (message: string) => {
    update({ slotStart: "", timeSlot: "", slotNotice: message });
    qc.invalidateQueries({ queryKey: ["orders-live", "slots"] });
    router.push(editHref);
  };

  const confirm = () => {
    if (!draft.termsAccepted) { setTermsError(true); return; }
    submit(false);
  };

  const submit = (confirmDuplicate: boolean) => {
    if (locked.current || create.isPending || !address) return;
    locked.current = true;
    setDuplicate(null);
    setCashIssue(null);
    create.mutate(
      { serviceId, scheduledAt: draft.slotStart!, addressId: address.id, notes: draft.notes.trim() || undefined, paymentMethod: method, ...(confirmDuplicate ? { confirmDuplicate: true } : {}) },
      {
        onSuccess: (order) => {
          qc.setQueryData(orderKeys.detail(order.id), order);
          toast.success(order.status === "CONFIRMED" ? "Booking confirmed" : "Booking request submitted");
          router.push(`/book/confirmation?order=${encodeURIComponent(order.id)}`);
          // locked stays true: the page is navigating away, a second click must not create a second order
        },
        onError: (e) => {
          locked.current = false;
          const code = statusOf(e);
          if (code === 409 && codeOf(e) === "DUPLICATE_BOOKING") { setDuplicate(e.message); return; } // ask first, nothing was created
          if (code === 409 && codeOf(e) === "CASH_NOT_AVAILABLE") { setCashIssue(e.message); return; } // nothing was created; the customer picks another method
          if (code === 409) { toast.error(e.message || "That time was just taken. Please pick another slot."); backToSlots("That time is no longer available — please choose another slot."); }
          else if (code === 503) toast.error(e.message || "ServiceHub is under maintenance. Please try again shortly.");
          else if (code === 404) toast.error("This service is no longer available.");
          else if (code === 403) toast.error("Only customer accounts can book services. Please sign in with a customer account.");
          else toast.error(e.message || "Could not submit your booking. Please check the details and try again.");
        },
      }
    );
  };

  const EditLink = () => (
    <Link href={editHref} className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-semibold transition-colors hover:border-primary/40 hover:text-primary"><Pencil className="h-3 w-3" />Edit</Link>
  );
  const busy = create.isPending || create.isSuccess;

  return (
    <div className="container mx-auto px-4 pb-12 pt-8 sm:px-6 lg:px-8">
      <BookingStepper current={1} />
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">Step 2 of 4</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Review your booking</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Check the details below, then send your request to the provider.</p>
        </div>
        <Link href={editHref} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Back to details</Link>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <Card title="Service & price" description="What you are booking and what it costs." icon={Receipt} action={<EditLink />}>
            <div className="flex flex-col gap-5 sm:flex-row">
              <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl bg-muted sm:aspect-auto sm:h-32 sm:w-48">
                <Image src={service.imageUrl} alt={service.title} fill sizes="200px" className="object-cover" />
                <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-neutral-800">{service.category}</span>
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-bold leading-snug">{service.title}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">by {service.provider.name}{service.live?.verified && <BadgeCheck className="h-4 w-4 text-emerald-600" aria-label="Verified provider" />}</p>
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"><Clock className="h-3.5 w-3.5" />{service.duration}</p>
              </div>
            </div>
            <div className="mt-6 rounded-xl bg-muted/50 p-4">
              <div className="flex justify-between text-sm"><span className="text-muted-foreground">Service price</span><span className="font-semibold tabular-nums">{formatCurrency(service.price)}</span></div>
              <p className="mt-2 text-xs text-muted-foreground">Platform fee, tax and any travel fee are calculated by ServiceHub when you submit. You will see the exact total on the next page — you pay nothing now.</p>
            </div>
          </Card>

          <Card title="Schedule & location" description="When and where the professional will arrive." icon={CalendarDays} action={<EditLink />}>
            <dl className="grid gap-3 sm:grid-cols-2">
              <Tile icon={CalendarDays} label="Date" value={formatDate(draft.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} />
              <Tile icon={Clock} label="Time" value={draft.timeSlot} />
              <Tile icon={MapPin} label="Address" value={addressStr || "—"} className="sm:col-span-2" />
              {method && <Tile icon={Wallet} label="Payment method" value={`${PAYMENT_LABEL[method]} — pay after the provider confirms`} className="sm:col-span-2" />}
            </dl>
          </Card>

          <Card title="Notes" description="What you asked the provider." icon={ClipboardList} action={<EditLink />}>
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{draft.notes.trim() || <span className="text-muted-foreground">No notes added.</span>}</p>
          </Card>

          <Card title="Cancellation" icon={ShieldCheck}>
            <p className="text-sm text-muted-foreground">You can cancel while the booking is pending or confirmed. If you cancel a confirmed booking inside the provider&apos;s free-cancellation window, it is recorded as a late cancellation.</p>
          </Card>
        </div>

        <SummaryCard title="Confirm your request">
          <div className="rounded-xl bg-primary/5 p-4">
            <p className="text-xs font-medium text-muted-foreground">Service price</p>
            <p className="mt-1 text-3xl font-extrabold tabular-nums tracking-tight">{formatCurrency(service.price)}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">+ fees and tax shown after you submit</p>
          </div>
          <div className="space-y-2 text-xs">
            <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 shrink-0 text-primary" /><span className="font-semibold">{formatDate(draft.date, { weekday: "short", day: "numeric", month: "short" })}</span></p>
            <p className="flex items-center gap-2"><Clock className="h-4 w-4 shrink-0 text-primary" /><span className="font-semibold">{draft.timeSlot}</span></p>
            {addressStr && <p className="flex items-start gap-2"><Home className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span className="font-semibold">{addressStr}</span></p>}
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border p-3 text-xs transition-colors hover:bg-muted/40">
            <input type="checkbox" className="mt-0.5 accent-primary" checked={draft.termsAccepted} onChange={(e) => { update({ termsAccepted: e.target.checked }); setTermsError(false); }} />
            <span>I agree to the <Link href="/terms" className="font-semibold underline">Terms</Link> and the cancellation policy.</span>
          </label>
          {termsError && <p className="-mt-2 text-[11px] font-medium text-rose-600">Please accept the terms to continue.</p>}

          {!signedIn ? (
            <div className="space-y-3 rounded-xl border border-primary/25 bg-primary/5 p-4">
              <p className="flex items-center gap-2 text-sm font-bold"><LogIn className="h-4 w-4 text-primary" />Sign in to submit your request</p>
              <p className="text-xs text-muted-foreground">Your selections are saved. You&apos;ll come right back here.</p>
              <div className="flex gap-2">
                <Button asChild className="flex-1"><Link href={`/signin?callbackUrl=${encodeURIComponent(pathname)}`}>Sign in</Link></Button>
                <Button asChild variant="outline" className="flex-1"><Link href={`/signup?callbackUrl=${encodeURIComponent(pathname)}`}>Sign up</Link></Button>
              </div>
            </div>
          ) : (
            <Button size="lg" className="w-full gap-2 rounded-xl font-semibold shadow-md" disabled={busy} onClick={confirm}>
              <CheckCircle2 className="h-4 w-4" />{busy ? "Submitting…" : "Confirm booking request"}
            </Button>
          )}
          {cashIssue && (
            <div role="alert" className="space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
              <p className="flex items-start gap-2 font-semibold"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />Cash isn&apos;t available for this booking</p>
              <p>{cashIssue}</p>
              <Link href={editHref} className="inline-block font-semibold underline">Choose another payment method</Link>
            </div>
          )}
          {create.isError && statusOf(create.error) === 503 && (
            <p className="flex items-start gap-2 rounded-lg bg-amber-500/10 p-2.5 text-xs text-amber-800 dark:text-amber-300"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />ServiceHub is under maintenance — bookings will work again shortly. Your details are saved.</p>
          )}
          <ul className="space-y-2 border-t border-border pt-4 text-[11px] text-muted-foreground">
            <li className="flex items-center gap-2"><Wallet className="h-3.5 w-3.5 shrink-0 text-emerald-600" />No payment now. You pay after the provider accepts.</li>
            <li className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />The provider must accept before it is confirmed</li>
          </ul>
        </SummaryCard>
      </div>

      <Dialog open={duplicate !== null} onOpenChange={(o) => { if (!o) setDuplicate(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>You already have this service booked</DialogTitle>
            <DialogDescription>{duplicate}</DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">Book it again only if you really need a second visit (for example another room or a follow-up). Otherwise go to your bookings.</p>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" asChild><Link href="/account/my-orders">View my bookings</Link></Button>
            <Button onClick={() => submit(true)}>Book again anyway</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Tile({ icon: Icon, label, value, className }: { icon: React.ElementType; label: string; value: string; className?: string }) {
  return (
    <div className={`flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-3.5 ${className ?? ""}`}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="h-4 w-4" /></span>
      <div className="min-w-0"><dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</dt><dd className="mt-0.5 break-words text-sm font-semibold">{value}</dd></div>
    </div>
  );
}

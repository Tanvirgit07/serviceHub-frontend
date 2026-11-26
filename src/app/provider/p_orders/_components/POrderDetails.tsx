"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useSearchParams } from "next/navigation";
import {
  Mail,
  Phone,
  MapPin,
  Calendar,
  Clock,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Check,
  X,
  Printer,
  Sparkles,
  ShieldCheck,
  ExternalLink,
  Briefcase,
  Loader2,
  CreditCard,
  StickyNote,
  History,
  Hourglass,
  Navigation,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useOrderData, type OrderStatus } from "@/data/provider/ordersDemo";
import { formatDate } from "@/data/customerData";
import { cn } from "@/lib/utils";

interface POrderDetailsProps {
  orderId?: string;
}

const STATUS_STYLE: Record<OrderStatus, { label: string; chip: string; dot: string }> = {
  PENDING: { label: "Pending action", chip: "bg-amber-500/10 text-amber-600 dark:text-amber-400", dot: "bg-amber-500 animate-pulse" },
  CONFIRMED: { label: "Confirmed", chip: "bg-blue-500/10 text-blue-600 dark:text-blue-400", dot: "bg-blue-500" },
  COMPLETED: { label: "Completed", chip: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400", dot: "bg-emerald-500" },
  CANCELLED: { label: "Cancelled", chip: "bg-rose-500/10 text-rose-600 dark:text-rose-400", dot: "bg-rose-500" },
};

function Card({ icon: Icon, title, aside, children, className }: {
  icon: React.ElementType; title: string; aside?: React.ReactNode; children: React.ReactNode; className?: string;
}) {
  return (
    <section className={cn("overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-border/60 bg-muted/30 px-5 py-4 sm:px-6">
        <h3 className="flex items-center gap-3 text-base font-bold text-foreground">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-[18px] w-[18px]" /></span>
          {title}
        </h3>
        {aside}
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

export default function POrderDetails({ orderId: propId }: POrderDetailsProps) {
  const params = useParams();
  const searchParams = useSearchParams();

  const resolvedId =
    propId ||
    (params?.orderId as string) ||
    (params?.id as string) ||
    searchParams?.get("id") ||
    searchParams?.get("orderId") ||
    "";

  const { order, isLoading, setStatus, isPending: isUpdating } = useOrderData(resolvedId);

  const [workNotes, setWorkNotes] = useState("");
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="space-y-3 py-24 text-center">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading booking details...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="space-y-4 py-20 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <AlertCircle className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-bold text-foreground">Booking not found</h2>
        <p className="mx-auto max-w-sm text-sm text-muted-foreground">The requested service order could not be located.</p>
        <Button asChild className="h-11 rounded-xl px-6">
          <Link href="/provider/p_orders">Back to bookings</Link>
        </Button>
      </div>
    );
  }

  const handleStatusChange = (newStatus: OrderStatus) => {
    setStatus(order.id, newStatus, () => {
      if (newStatus === "CANCELLED") setIsCancelModalOpen(false);
    });
  };

  const st = STATUS_STYLE[order.status];
  const customerInitials = order.customer.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
  const mapLink = order.customer.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.customer.address)}` : "";

  // 4-step progress
  const cancelled = order.status === "CANCELLED";
  const stepState = (n: number): "done" | "current" | "todo" | "cancelled" => {
    if (cancelled) return n === 1 ? "done" : n === 2 ? "cancelled" : "todo";
    const reached = { PENDING: 1, CONFIRMED: 3, COMPLETED: 4, CANCELLED: 1 }[order.status];
    if (n < reached) return "done";
    if (n === reached) return order.status === "COMPLETED" ? "done" : "current";
    return "todo";
  };
  const STEPS = [
    { title: "Booking placed", sub: formatDate(order.bookingDate) },
    { title: cancelled ? "Declined" : "Provider confirmed", sub: order.status === "PENDING" ? "Waiting for you" : cancelled ? "Booking cancelled" : "Accepted" },
    { title: "Job scheduled", sub: order.scheduledDate ? formatDate(order.scheduledDate, { day: "numeric", month: "short" }) : "Date to be set" },
    { title: "Job completed", sub: order.status === "COMPLETED" ? "Verified & closed" : "Not yet finished" },
  ];

  const timeline = [
    { icon: FileText, title: "Booking placed by customer", sub: formatDate(order.bookingDate), show: true },
    { icon: CheckCircle2, title: "Provider accepted the booking", sub: "Customer notified", show: order.status === "CONFIRMED" || order.status === "COMPLETED" },
    { icon: Calendar, title: "Job scheduled", sub: order.scheduledDate ? `${formatDate(order.scheduledDate, { weekday: "long", day: "numeric", month: "long" })}${order.scheduledTimeSlot ? ` · ${order.scheduledTimeSlot}` : ""}` : "", show: !!order.scheduledDate && !cancelled },
    { icon: ShieldCheck, title: "Job completed", sub: "Payment released after review", show: order.status === "COMPLETED" },
    { icon: XCircle, title: "Booking cancelled", sub: "Customer notified", show: cancelled },
  ].filter((t) => t.show);

  const platformFee = order.platformFee || 0;

  return (
    <div className="p-6">
      <div className="space-y-6">
        {/* Top bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Button asChild variant="outline" className="h-11 gap-2 rounded-xl text-sm">
              <Link href="/provider/p_orders"><ArrowLeft className="h-4 w-4" />All bookings</Link>
            </Button>
            <span className="hidden text-sm text-muted-foreground sm:inline">/</span>
            <span className="font-mono text-sm font-bold text-foreground">#{order.orderNumber.replace(/^ORD-/, "")}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {order.status === "PENDING" && (
              <>
                <Button disabled={isUpdating} onClick={() => handleStatusChange("CONFIRMED")} className="h-11 gap-2 rounded-xl bg-emerald-600 px-5 text-sm text-white shadow-2xs hover:bg-emerald-700"><Check className="h-4 w-4" />Accept booking</Button>
                <Button variant="outline" disabled={isUpdating} onClick={() => setIsCancelModalOpen(true)} className="h-11 gap-2 rounded-xl border-rose-200 px-4 text-sm text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/30"><X className="h-4 w-4" />Decline</Button>
              </>
            )}
            {order.status === "CONFIRMED" && (
              <>
                <Button disabled={isUpdating} onClick={() => handleStatusChange("COMPLETED")} className="h-11 gap-2 rounded-xl px-5 text-sm shadow-2xs"><CheckCircle2 className="h-4 w-4" />Mark as completed</Button>
                <Button variant="outline" disabled={isUpdating} onClick={() => setIsCancelModalOpen(true)} className="h-11 gap-2 rounded-xl border-rose-200 px-4 text-sm text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/30"><X className="h-4 w-4" />Cancel booking</Button>
              </>
            )}
            {order.customer.email && (
              <Button asChild variant="outline" className="h-11 gap-2 rounded-xl text-sm"><a href={`mailto:${order.customer.email}`}><Mail className="h-4 w-4 text-primary" />Email client</a></Button>
            )}
            <Button variant="outline" size="icon" onClick={() => typeof window !== "undefined" && window.print()} className="h-11 w-11 rounded-xl text-muted-foreground hover:text-foreground" title="Print job sheet" aria-label="Print job sheet"><Printer className="h-4 w-4" /></Button>
          </div>
        </div>

        {/* Hero summary */}
        <div className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-2xs">
          <div className="flex flex-col gap-6 p-5 sm:p-7 md:flex-row md:items-center">
            <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-2xl bg-muted md:h-32 md:w-48">
              {order.serviceImage ? (
                <Image src={order.serviceImage} alt={order.serviceTitle} fill sizes="(max-width:768px) 100vw, 192px" className="object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-primary"><Briefcase className="h-9 w-9" /></div>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-base font-extrabold text-foreground">#{order.orderNumber.replace(/^ORD-/, "")}</span>
                <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold", st.chip)}><span className={cn("h-1.5 w-1.5 rounded-full", st.dot)} />{st.label}</span>
                {order.category && <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">{order.category}</span>}
              </div>
              <h1 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">{order.serviceTitle}</h1>
              <p className="text-sm text-muted-foreground">Booking placed on <strong className="text-foreground">{formatDate(order.bookingDate, { day: "numeric", month: "long", year: "numeric" })}</strong></p>
            </div>
            <div className="rounded-2xl bg-muted/40 p-5 md:min-w-[190px] md:text-right">
              <p className="text-xs font-medium text-muted-foreground">Total job value</p>
              <p className="mt-1 text-3xl font-extrabold tracking-tight text-foreground">${order.price.toFixed(2)}</p>
            </div>
          </div>

          {/* Stepper */}
          <div className="border-t border-border/60 bg-muted/20 px-5 py-6 sm:px-7">
            <ol className="grid grid-cols-2 gap-5 md:grid-cols-4">
              {STEPS.map((s, i) => {
                const state = stepState(i + 1);
                return (
                  <li key={s.title} className="flex items-start gap-3">
                    <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold shadow-xs",
                      state === "done" ? "bg-emerald-500 text-white" : state === "current" ? "bg-primary text-primary-foreground ring-4 ring-primary/20" : state === "cancelled" ? "bg-rose-500 text-white" : "bg-muted text-muted-foreground")}>
                      {state === "done" ? <Check className="h-4 w-4" /> : state === "cancelled" ? <X className="h-4 w-4" /> : state === "current" ? <Hourglass className="h-4 w-4" /> : i + 1}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-foreground">{s.title}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{s.sub}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        {/* Content */}
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
          <div className="min-w-0 space-y-6">
            {/* Service */}
            <Card icon={Briefcase} title="Ordered service" aside={
              <Button asChild variant="ghost" size="sm" className="h-9 gap-1.5 rounded-xl text-sm"><Link href={`/provider/p_services/${order.serviceId}`}>View listing<ExternalLink className="h-3.5 w-3.5" /></Link></Button>}>
              <h4 className="text-lg font-bold text-foreground">{order.serviceTitle}</h4>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{order.serviceDescription}</p>
              <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-emerald-600 dark:text-emerald-400"><ShieldCheck className="h-4 w-4" />Backed by ServiceHub quality guarantee</p>
            </Card>

            {/* Schedule */}
            <Card icon={Calendar} title="Appointment & location">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-border/70 bg-muted/20 p-4">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground"><Calendar className="h-3.5 w-3.5" />Date</p>
                  <p className="mt-1.5 text-base font-bold text-foreground">{order.scheduledDate ? formatDate(order.scheduledDate, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "To be scheduled"}</p>
                </div>
                <div className="rounded-2xl border border-border/70 bg-muted/20 p-4">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground"><Clock className="h-3.5 w-3.5" />Time slot</p>
                  <p className="mt-1.5 text-base font-bold text-foreground">{order.scheduledTimeSlot ?? "Flexible"}</p>
                </div>
                <div className="rounded-2xl border border-border/70 bg-muted/20 p-4 sm:col-span-2">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground"><MapPin className="h-3.5 w-3.5" />Service address</p>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-base font-semibold text-foreground">{order.customer.address ?? "Address not provided"}</p>
                    {mapLink && <Button asChild variant="outline" size="sm" className="h-10 gap-2 rounded-xl text-sm"><a href={mapLink} target="_blank" rel="noopener noreferrer"><Navigation className="h-4 w-4" />Open in Maps</a></Button>}
                  </div>
                </div>
              </div>
            </Card>

            {/* Notes */}
            <Card icon={StickyNote} title="Notes" aside={<span className="text-xs text-muted-foreground">Internal log is private to you</span>}>
              {order.customer.notes && (
                <div className="mb-5 rounded-2xl border border-primary/20 bg-primary/5 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">Customer note</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-foreground">{order.customer.notes}</p>
                </div>
              )}
              <label htmlFor="job-notes" className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground"><Sparkles className="h-4 w-4 text-primary" />Technician job log</label>
              <textarea
                id="job-notes"
                rows={4}
                placeholder="Log internal job notes, diagnosis findings, replacement parts, or client feedback..."
                value={workNotes}
                onChange={(e) => setWorkNotes(e.target.value)}
                className="w-full rounded-2xl border border-border/70 bg-muted/20 p-4 text-sm text-foreground outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/15"
              />
            </Card>

            {/* Timeline */}
            <Card icon={History} title="Activity timeline">
              <ol className="relative space-y-5 border-l-2 border-border/70 pl-6">
                {timeline.map((t) => (
                  <li key={t.title} className="relative">
                    <span className="absolute -left-[37px] flex h-7 w-7 items-center justify-center rounded-full bg-card text-primary ring-2 ring-border"><t.icon className="h-3.5 w-3.5" /></span>
                    <p className="text-sm font-semibold text-foreground">{t.title}</p>
                    {t.sub && <p className="text-xs text-muted-foreground">{t.sub}</p>}
                  </li>
                ))}
              </ol>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="min-w-0 space-y-6 xl:sticky xl:top-24">
            <Card icon={Phone} title="Customer" aside={<span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Verified client</span>}>
              <div className="flex items-center gap-4">
                <Avatar className="h-14 w-14 border border-border"><AvatarFallback className="bg-primary/10 text-base font-bold text-primary">{customerInitials}</AvatarFallback></Avatar>
                <div className="min-w-0">
                  <h4 className="truncate text-base font-bold text-foreground">{order.customer.name}</h4>
                  <p className="text-sm text-muted-foreground">Registered ServiceHub customer</p>
                </div>
              </div>
              <div className="mt-5 space-y-3 border-t border-border/60 pt-5 text-sm">
                {order.customer.phone && <div className="flex items-center justify-between gap-3"><span className="flex items-center gap-2 text-muted-foreground"><Phone className="h-4 w-4" />Phone</span><a href={`tel:${order.customer.phone.replace(/[^+\d]/g, "")}`} className="font-semibold text-primary hover:underline">{order.customer.phone}</a></div>}
                {order.customer.email && <div className="flex items-center justify-between gap-3"><span className="flex items-center gap-2 text-muted-foreground"><Mail className="h-4 w-4" />Email</span><a href={`mailto:${order.customer.email}`} className="truncate font-semibold text-primary hover:underline">{order.customer.email}</a></div>}
              </div>
              {(order.customer.phone || order.customer.email) && (
                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  {order.customer.phone && <Button asChild className="h-11 gap-2 rounded-xl text-sm"><a href={`tel:${order.customer.phone.replace(/[^+\d]/g, "")}`}><Phone className="h-4 w-4" />Call</a></Button>}
                  {order.customer.email && <Button asChild variant="outline" className="h-11 gap-2 rounded-xl text-sm"><a href={`mailto:${order.customer.email}`}><Mail className="h-4 w-4" />Email</a></Button>}
                </div>
              )}
            </Card>

            <Card icon={CreditCard} title="Payment summary">
              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-muted-foreground"><span>Base service rate</span><span className="font-semibold text-foreground">${order.price.toFixed(2)}</span></div>
                {platformFee > 0 && <div className="flex justify-between text-muted-foreground"><span>Platform fee (paid by customer)</span><span className="font-semibold text-foreground">${platformFee.toFixed(2)}</span></div>}
                <div className="flex justify-between border-t border-border/60 pt-3 text-base font-extrabold text-foreground"><span>Your earning</span><span>${order.price.toFixed(2)}</span></div>
              </div>
              <div className="mt-4 space-y-2 rounded-2xl border border-border/60 bg-muted/30 p-4 text-sm">
                <div className="flex items-center justify-between"><span className="text-muted-foreground">Method</span><span className="font-semibold text-foreground">{order.paymentMethod ?? "Pay on completion"}</span></div>
                <div className="flex items-center justify-between"><span className="text-muted-foreground">Status</span>
                  <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold", order.paymentStatus === "PAID" ? "bg-emerald-500/10 text-emerald-600" : order.paymentStatus === "REFUNDED" ? "bg-muted text-muted-foreground" : "bg-amber-500/10 text-amber-600")}>
                    {order.paymentStatus === "PAID" ? "Paid" : order.paymentStatus === "REFUNDED" ? "Refunded" : "Payment due"}
                  </span>
                </div>
              </div>
            </Card>

            <Card icon={Sparkles} title="Update order lifecycle">
              <div className="grid grid-cols-3 gap-2">
                <Button disabled={isUpdating} variant={order.status === "CONFIRMED" ? "default" : "outline"} onClick={() => handleStatusChange("CONFIRMED")} className="h-11 rounded-xl text-sm">Confirm</Button>
                <Button disabled={isUpdating} variant={order.status === "COMPLETED" ? "default" : "outline"} onClick={() => handleStatusChange("COMPLETED")} className="h-11 rounded-xl text-sm">Complete</Button>
                <Button disabled={isUpdating} variant={order.status === "CANCELLED" ? "destructive" : "outline"} onClick={() => setIsCancelModalOpen(true)} className="h-11 rounded-xl border-rose-200 text-sm text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/30">Cancel</Button>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Cancel confirmation */}
      <Dialog open={isCancelModalOpen} onOpenChange={setIsCancelModalOpen}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <DialogHeader>
            <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive"><XCircle className="h-5 w-5" /></div>
            <DialogTitle className="text-lg font-bold">Decline / cancel booking</DialogTitle>
            <DialogDescription className="text-sm">
              Are you sure you want to cancel booking #{order.orderNumber.replace(/^ORD-/, "")}? The customer will be notified immediately.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 border-t border-border/60 pt-4 sm:gap-0">
            <Button variant="outline" disabled={isUpdating} onClick={() => setIsCancelModalOpen(false)} className="h-10 rounded-xl">Back</Button>
            <Button variant="destructive" disabled={isUpdating} onClick={() => handleStatusChange("CANCELLED")} className="h-10 rounded-xl">
              {isUpdating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Confirm cancellation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

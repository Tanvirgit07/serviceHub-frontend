"use client";

import { USE_BACKEND_SUPPORT, USE_BACKEND_ORDERS } from "@/lib/flags";
import DisputeDialog from "@/components/support/DisputeDialog";
import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  Briefcase,
  Calendar,
  CalendarClock,
  Check,
  Clock,
  CreditCard,
  History,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  SearchX,
  StickyNote,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { businessApi } from "@/features/business/api";
import { businessKeys } from "@/features/business/hooks";
import { cn } from "@/lib/utils";
import { useAssignStaff, useDecideReschedule, useProviderOrder } from "@/features/provider-orders/hooks";
import type { ApiOrderDetail, Reschedule } from "@/features/provider-orders/api";
import {
  OrderActions,
  PageError,
  PaymentBadge,
  Skel,
  StatusChip,
  addressLine,
  fmtDateTime,
  fmtDay,
  money,
  orderNo,
} from "@/features/provider-orders/shared";

function Card({
  icon: Icon,
  title,
  aside,
  children,
  className,
}: {
  icon: React.ElementType;
  title: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("overflow-hidden rounded-md border border-border/80 bg-card", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-border/70 bg-muted/20 px-5 py-3.5">
        <h3 className="flex items-center gap-2.5 text-sm font-bold text-foreground sm:text-base">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-muted text-foreground">
            <Icon className="h-4 w-4" />
          </span>
          {title}
        </h3>
        {aside}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

const NONE = "none";

function AssignStaff({ order }: { order: ApiOrderDetail }) {
  const staff = useQuery({
    queryKey: businessKeys.staff,
    queryFn: businessApi.listStaff,
    enabled: USE_BACKEND_ORDERS,
    retry: 1,
  });
  const assign = useAssignStaff();
  const finished = ["COMPLETED", "CANCELLED", "NO_SHOW"].includes(order.status);
  const active = (staff.data ?? []).filter((s) => s.status === "ACTIVE");
  const current = order.assignedStaff;
  const team = order.assignedTeam?.length ? order.assignedTeam : current ? [{ ...current, isLead: true }] : [];
  const payouts = order.staffPayouts ?? [];
  const poolTotal = payouts.reduce((s, p) => s + p.amount, 0);
  // keep the currently assigned person visible even if they are no longer active
  const options =
    current && !active.some((s) => s.id === current.id)
      ? [{ id: current.id, name: `${current.name} (not active)` }, ...active]
      : active;

  return (
    <Card icon={Users} title="Assigned staff & payout">
      {finished ? (
        <div className="space-y-3">
          {team.length === 0 ? (
            <p className="text-sm text-muted-foreground">No staff member was assigned to this job.</p>
          ) : (
            <div className="space-y-2">
              {team.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-md border border-border/70 bg-muted/20 px-3 py-2 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="truncate font-semibold text-foreground">{m.name}</span>
                    {m.isLead && team.length > 1 && (
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-foreground">
                        Lead
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">{m.role.replace(/_/g, " ")}</span>
                </div>
              ))}
            </div>
          )}

          {order.status === "COMPLETED" && payouts.length > 0 && (
            <div className="space-y-2 rounded-md border border-emerald-500/25 bg-emerald-500/5 p-3.5">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                <span>Staff Pool ({order.service.staffCommissionPercent ?? 40}%)</span>
                <span className="tabular-nums">{money(poolTotal)}</span>
              </div>
              <div className="space-y-1.5">
                {payouts.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-foreground">{p.staffName}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold tabular-nums">{money(p.amount)}</span>
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 text-[10px] font-semibold",
                          p.status === "PAID" ? "bg-emerald-500/15 text-emerald-700" : "bg-amber-500/15 text-amber-700",
                        )}
                      >
                        {p.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : staff.isLoading ? (
        <Skel className="h-10 rounded-md" />
      ) : staff.isError ? (
        <p className="text-sm text-destructive">
          Could not load your staff.{" "}
          <button className="font-semibold underline" onClick={() => staff.refetch()}>
            Try again
          </button>
        </p>
      ) : (
        <div className="space-y-2.5">
          <Select
            value={current?.id ?? NONE}
            disabled={assign.isPending}
            onValueChange={(v) => assign.mutate({ id: order.id, staffId: v === NONE ? null : v })}
          >
            <SelectTrigger aria-label="Assign staff" className="h-10 w-full rounded-md text-sm">
              <SelectValue placeholder="Choose who does this job" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>Nobody assigned</SelectItem>
              {options.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {assign.isPending && (
            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Saving...
            </p>
          )}
          {active.length === 0 && (
            <p className="text-xs text-muted-foreground">
              You have no active staff yet.{" "}
              <Link href="/provider/p_staff" className="font-semibold text-primary hover:underline">
                Add staff
              </Link>{" "}
              to assign jobs.
            </p>
          )}
          <p className="text-xs text-muted-foreground">A staff member cannot be given two jobs at the same time.</p>
        </div>
      )}
    </Card>
  );
}

function RescheduleCard({ order, r }: { order: ApiOrderDetail; r: Reschedule }) {
  const decide = useDecideReschedule();
  const [note, setNote] = useState("");
  const when = new Date(r.newScheduledAt).toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return (
    <section className="overflow-hidden rounded-md border border-sky-500/40 bg-sky-500/5">
      <div className="space-y-4 p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-sky-500/15 text-sky-600">
            <CalendarClock className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-foreground sm:text-base">The customer asked for a new time</h3>
            <p className="text-xs text-muted-foreground sm:text-sm">
              The booking stays on its current time until you approve.
            </p>
          </div>
        </div>
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-md bg-background/80 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Current time</p>
            <p className="mt-1 font-semibold text-foreground">
              {fmtDay(order.date, { weekday: "short", day: "numeric", month: "short" })} {order.slot ?? ""}
            </p>
          </div>
          <div className="rounded-md bg-background/80 p-3.5 ring-1 ring-sky-500/40">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-600">Requested time</p>
            <p className="mt-1 font-semibold text-foreground">
              {when}
              {r.newSlot ? ` · ${r.newSlot}` : ""}
            </p>
          </div>
        </div>
        {r.note && (
          <p className="rounded-md bg-background/80 p-3.5 text-sm">
            <span className="font-semibold">Customer message: </span>
            {r.note}
          </p>
        )}
        <div className="space-y-1.5">
          <label htmlFor="resched-note" className="block text-xs font-semibold text-foreground">
            Message to the customer (optional)
          </label>
          <textarea
            id="resched-note"
            rows={2}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full rounded-md border border-border/80 bg-background p-3 text-sm outline-hidden focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={decide.isPending}
            onClick={() => decide.mutate({ id: r.id, decision: "approve", note: note.trim() || undefined })}
            className="h-9 gap-1.5 rounded-md bg-emerald-600 px-4 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            {decide.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
            Approve new time
          </Button>
          <Button
            variant="outline"
            disabled={decide.isPending}
            onClick={() => decide.mutate({ id: r.id, decision: "reject", note: note.trim() || undefined })}
            className="h-9 gap-1.5 rounded-md border-rose-200 px-4 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700"
          >
            <X className="h-3.5 w-3.5" />
            Keep current time
          </Button>
        </div>
      </div>
    </section>
  );
}

const ROLE: Record<string, string> = { CUSTOMER: "Customer", PROVIDER: "You", ADMIN: "ServiceHub", SYSTEM: "System" };
const CANCEL_BY: Record<string, string> = {
  CUSTOMER: "the customer",
  PROVIDER: "you",
  ADMIN: "ServiceHub support",
  SYSTEM: "the system (no answer in time)",
};

export default function POrderDetailsLive({ orderId }: { orderId: string }) {
  const { data: order, isLoading, isError, error, refetch } = useProviderOrder(orderId);
  const [disputeOpen, setDisputeOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <Skel className="h-10 w-64 rounded-md" />
        <Skel className="h-44 rounded-md" />
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="space-y-6">
            <Skel className="h-48 rounded-md" />
            <Skel className="h-60 rounded-md" />
          </div>
          <div className="space-y-6">
            <Skel className="h-56 rounded-md" />
            <Skel className="h-48 rounded-md" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !order) {
    const notFound = /not found/i.test((error as Error)?.message ?? "");
    if (notFound) {
      return (
        <div className="space-y-4 py-20 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <SearchX className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-foreground">Booking not found</h2>
          <p className="mx-auto max-w-sm text-sm text-muted-foreground">
            This booking does not exist or belongs to another business.
          </p>
          <Button asChild className="h-9 rounded-md px-5 text-xs font-semibold">
            <Link href="/provider/p_orders">Back to bookings</Link>
          </Button>
        </div>
      );
    }
    return (
      <div className="p-6">
        <PageError message={(error as Error)?.message} onRetry={() => refetch()} />
      </div>
    );
  }

  const addr = addressLine(order.address);
  const mapLink = addr ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}` : "";
  const initials = order.customer.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  const tel = order.customer.phone?.replace(/[^+\d]/g, "");
  const events = order.events ?? [];

  return (
    <div className="p-6">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Button asChild variant="outline" className="h-9 gap-1.5 rounded-md px-3 text-xs font-semibold">
              <Link href="/provider/p_orders">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Link>
            </Button>
            <span className="hidden text-sm text-muted-foreground sm:inline">/</span>
            <span className="font-mono text-sm font-semibold text-foreground">{orderNo(order.number)}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <OrderActions order={order} size="sm" />
            <Button asChild variant="outline" className="h-9 gap-1.5 rounded-md px-3 text-xs font-semibold">
              <Link href={`/provider/p_messages?customer=${order.customer.id}`}>
                <MessageCircle className="h-3.5 w-3.5 text-muted-foreground" />
                Message customer
              </Link>
            </Button>
            {USE_BACKEND_SUPPORT && order.status !== "PENDING" && (
              <>
                <Button
                  variant="outline"
                  className="h-9 gap-1.5 rounded-md px-3 text-xs font-semibold"
                  onClick={() => setDisputeOpen(true)}
                >
                  <AlertTriangle className="h-3.5 w-3.5 text-muted-foreground" />
                  Report a problem
                </Button>
                <DisputeDialog
                  orderId={order.id}
                  orderNumber={order.number}
                  open={disputeOpen}
                  onOpenChange={setDisputeOpen}
                  disputeBase="/provider/p_support/disputes"
                />
              </>
            )}
          </div>
        </div>

        {order.status === "CANCELLED" && (
          <div className="rounded-md border border-rose-500/30 bg-rose-500/5 p-4 text-sm">
            <p className="font-semibold text-foreground">
              This booking was cancelled by {order.cancelledBy ? CANCEL_BY[order.cancelledBy] : "someone"}.
            </p>
            {order.cancelReason && <p className="mt-1 text-muted-foreground">Reason: {order.cancelReason}</p>}
            {order.lateCancellation && (
              <p className="mt-1 font-medium text-amber-700 dark:text-amber-400">
                The customer cancelled late, inside your cancellation window.
              </p>
            )}
          </div>
        )}

        <div className="overflow-hidden rounded-md border border-border/80 bg-card">
          <div className="flex flex-col gap-5 p-5 md:flex-row md:items-center">
            <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-md bg-muted md:h-28 md:w-44">
              {order.service.image ? (
                <Image
                  src={order.service.image}
                  alt={order.service.title}
                  fill
                  sizes="(max-width:768px) 100vw, 176px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                  <Briefcase className="h-8 w-8" />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold text-muted-foreground">{orderNo(order.number)}</span>
                <StatusChip status={order.status} />
                {order.service.category && (
                  <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    {order.service.category.name}
                  </span>
                )}
              </div>
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">{order.service.title}</h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Booked on <span className="font-medium text-foreground">{fmtDateTime(order.createdAt)}</span>
              </p>
            </div>
            <div className="rounded-md border border-border/70 bg-muted/30 p-4 md:min-w-[170px] md:text-right">
              <p className="text-xs font-medium text-muted-foreground">Order total</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-foreground tabular-nums">{money(order.total)}</p>
            </div>
          </div>
        </div>

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-6">
            {order.pendingReschedule && <RescheduleCard order={order} r={order.pendingReschedule} />}

            <Card
              icon={Calendar}
              title="Appointment & location"
              aside={
                <Button asChild variant="ghost" size="sm" className="h-8 rounded-md px-2.5 text-xs font-semibold">
                  <Link href="/provider/p_calendar">Open calendar</Link>
                </Button>
              }
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-md border border-border/70 bg-muted/20 p-3.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5" />
                    Date
                  </p>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    {order.date
                      ? fmtDay(order.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })
                      : "Not scheduled"}
                  </p>
                </div>
                <div className="rounded-md border border-border/70 bg-muted/20 p-3.5">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    Time
                  </p>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    {order.slot ?? "Flexible"}
                    {order.durationMinutes ? (
                      <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                        ({order.durationMinutes} min)
                      </span>
                    ) : null}
                  </p>
                </div>
                <div className="rounded-md border border-border/70 bg-muted/20 p-3.5 sm:col-span-2">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" />
                    Service address
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      {order.address?.label && (
                        <p className="text-xs font-semibold text-foreground">{order.address.label}</p>
                      )}
                      <p className="text-sm font-medium text-foreground">{addr || "Address not provided"}</p>
                    </div>
                    {mapLink && (
                      <Button asChild variant="outline" size="sm" className="h-8 gap-1.5 rounded-md px-3 text-xs font-semibold">
                        <a href={mapLink} target="_blank" rel="noopener noreferrer">
                          <Navigation className="h-3.5 w-3.5" />
                          Open in Maps
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </Card>

            <Card icon={StickyNote} title="Customer note">
              {order.notes ? (
                <p className="whitespace-pre-line rounded-md border border-border/70 bg-muted/30 p-3.5 text-sm leading-relaxed text-foreground">
                  {order.notes}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">The customer did not leave a note.</p>
              )}
            </Card>

            <Card icon={History} title="Activity timeline">
              {events.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nothing has happened on this booking yet.</p>
              ) : (
                <ol className="relative space-y-4 border-l-2 border-border/70 pl-5">
                  {events.map((e) => (
                    <li key={e.id} className="relative">
                      <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full bg-foreground/60 ring-4 ring-card" />
                      <p className="text-sm font-semibold text-foreground">{e.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {fmtDateTime(e.createdAt)}
                        {e.actor ? ` · ${ROLE[e.actor.role] ?? e.actor.role}` : ""}
                      </p>
                      {e.note && (
                        <p className="mt-1.5 whitespace-pre-line rounded-md bg-muted/40 px-3 py-2 text-xs text-foreground sm:text-sm">
                          {e.note}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </Card>
          </div>

          <div className="min-w-0 space-y-6 xl:sticky xl:top-24">
            <Card icon={Phone} title="Customer">
              <div className="flex items-center gap-3.5">
                <Avatar className="h-11 w-11 border border-border">
                  <AvatarFallback className="bg-muted text-sm font-semibold text-foreground">{initials}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <h4 className="truncate text-sm font-bold text-foreground sm:text-base">{order.customer.name}</h4>
                  <p className="text-xs text-muted-foreground">ServiceHub customer</p>
                </div>
              </div>
              <div className="mt-4 space-y-2.5 border-t border-border/60 pt-4 text-xs sm:text-sm">
                {order.customer.phone && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Phone className="h-3.5 w-3.5" />
                      Phone
                    </span>
                    <a href={`tel:${tel}`} className="font-semibold text-foreground hover:text-primary">
                      {order.customer.phone}
                    </a>
                  </div>
                )}
                {order.customer.email && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-3.5 w-3.5" />
                      Email
                    </span>
                    <a href={`mailto:${order.customer.email}`} className="truncate font-semibold text-foreground hover:text-primary">
                      {order.customer.email}
                    </a>
                  </div>
                )}
              </div>
              {(order.customer.phone || order.customer.email) && (
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {order.customer.phone && (
                    <Button asChild className="h-9 gap-1.5 rounded-md text-xs font-semibold">
                      <a href={`tel:${tel}`}>
                        <Phone className="h-3.5 w-3.5" />
                        Call
                      </a>
                    </Button>
                  )}
                  {order.customer.email && (
                    <Button asChild variant="outline" className="h-9 gap-1.5 rounded-md text-xs font-semibold">
                      <a href={`mailto:${order.customer.email}`}>
                        <Mail className="h-3.5 w-3.5" />
                        Email
                      </a>
                    </Button>
                  )}
                </div>
              )}
            </Card>

            <AssignStaff order={order} />

            <Card icon={CreditCard} title="Price details">
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Service price</span>
                  <span className="font-semibold text-foreground tabular-nums">{money(order.amount)}</span>
                </div>
                {order.travelFee > 0 && (
                  <div className="flex justify-between text-muted-foreground">
                    <span>Travel fee</span>
                    <span className="font-semibold text-foreground tabular-nums">{money(order.travelFee)}</span>
                  </div>
                )}
                {order.platformFee > 0 && (
                  <div className="flex justify-between text-muted-foreground">
                    <span>Platform fee</span>
                    <span className="font-semibold text-foreground tabular-nums">{money(order.platformFee)}</span>
                  </div>
                )}
                {order.tax > 0 && (
                  <div className="flex justify-between text-muted-foreground">
                    <span>Tax</span>
                    <span className="font-semibold text-foreground tabular-nums">{money(order.tax)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-border/60 pt-2.5 text-base font-bold text-foreground">
                  <span>Total</span>
                  <span className="tabular-nums">{money(order.total)}</span>
                </div>
              </div>
              <div className="mt-4 space-y-2 rounded-md border border-border/70 bg-muted/30 p-3.5 text-xs sm:text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Method</span>
                  <span className="font-semibold capitalize text-foreground">
                    {order.paymentMethod ? order.paymentMethod.toLowerCase() : "Not chosen"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Payment</span>
                  <PaymentBadge status={order.paymentStatus} />
                </div>
              </div>
            </Card>

            {order.reschedules?.some((r) => r.status !== "PENDING") && (
              <Card icon={UserCheck} title="Past time-change requests">
                <ul className="space-y-2.5 text-sm">
                  {order.reschedules
                    .filter((r) => r.status !== "PENDING")
                    .map((r) => (
                      <li key={r.id} className="rounded-md bg-muted/40 p-3">
                        <p className="font-semibold text-foreground">
                          {fmtDateTime(r.newScheduledAt)} {r.newSlot ? `· ${r.newSlot}` : ""}
                        </p>
                        <p className={cn("text-xs font-semibold", r.status === "APPROVED" ? "text-emerald-600" : "text-rose-600")}>
                          {r.status === "APPROVED" ? "Approved" : "Declined"}
                        </p>
                        {r.decisionNote && <p className="mt-1 text-xs text-muted-foreground">{r.decisionNote}</p>}
                      </li>
                    ))}
                </ul>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

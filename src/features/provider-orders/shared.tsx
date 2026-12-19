"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, Banknote, Check, CheckCircle2, Eye, Loader2, MoreVertical, Play, Users, UserX, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { businessApi } from "@/features/business/api";
import { businessKeys } from "@/features/business/hooks";
import { USE_BACKEND_ORDERS } from "@/lib/flags";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/currency";
import { useOrderAction } from "./hooks";
import type { ApiOrder, ApiOrderStatus, ApiPaymentStatus } from "./api";

export const money = (n: number) => formatMoney(n, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const orderNo = (n: string) => `#${n.replace(/^ORD-/, "")}`;

/** "YYYY-MM-DD" (platform-local day) → readable text, without any timezone shifting. */
export function fmtDay(ymd: string | null | undefined, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) {
  if (!ymd) return "";
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", opts);
}
export const fmtDateTime = (iso: string) => new Date(iso).toLocaleString("en-US", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

export const STATUS_META: Record<ApiOrderStatus, { label: string; chip: string; dot: string; pill: string }> = {
  PENDING: { label: "Pending action", chip: "bg-amber-500/10 text-amber-600 dark:text-amber-400", dot: "bg-amber-500 animate-pulse", pill: "bg-amber-500/15 text-amber-700 dark:text-amber-400" },
  CONFIRMED: { label: "Confirmed", chip: "bg-blue-500/10 text-blue-600 dark:text-blue-400", dot: "bg-blue-500", pill: "bg-blue-500/15 text-blue-700 dark:text-blue-400" },
  IN_PROGRESS: { label: "In progress", chip: "bg-violet-500/10 text-violet-600 dark:text-violet-400", dot: "bg-violet-500 animate-pulse", pill: "bg-violet-500/15 text-violet-700 dark:text-violet-400" },
  COMPLETED: { label: "Completed", chip: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400", dot: "bg-emerald-500", pill: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" },
  CANCELLED: { label: "Cancelled", chip: "bg-rose-500/10 text-rose-600 dark:text-rose-400", dot: "bg-rose-500", pill: "bg-rose-500/10 text-rose-600 line-through dark:text-rose-400" },
  NO_SHOW: { label: "No-show", chip: "bg-slate-500/10 text-slate-600 dark:text-slate-400", dot: "bg-slate-500", pill: "bg-slate-500/15 text-slate-700 dark:text-slate-400" },
};

export function StatusChip({ status, className }: { status: ApiOrderStatus; className?: string }) {
  const s = STATUS_META[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold", s.chip, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", s.dot)} />{s.label}
    </span>
  );
}

const PAY: Record<ApiPaymentStatus, { label: string; cls: string }> = {
  UNPAID: { label: "Not paid yet", cls: "bg-amber-500/10 text-amber-600" },
  PENDING: { label: "Payment processing", cls: "bg-sky-500/10 text-sky-600" },
  PAID: { label: "Paid", cls: "bg-emerald-500/10 text-emerald-600" },
  FAILED: { label: "Payment failed", cls: "bg-rose-500/10 text-rose-600" },
  REFUNDED: { label: "Refunded", cls: "bg-muted text-muted-foreground" },
};
export const PAYMENT_LABELS = Object.fromEntries(Object.entries(PAY).map(([k, v]) => [k, v.label])) as Record<ApiPaymentStatus, string>;
export function PaymentBadge({ status, className }: { status: ApiPaymentStatus; className?: string }) {
  return <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", PAY[status].cls, className)}>{PAY[status].label}</span>;
}

export const addressLine = (a: ApiOrder["address"]) => (a ? [a.line1, a.area, a.city].filter(Boolean).join(", ") : "");

/** True once the scheduled start time has passed (no-show is only allowed after that). */
export const hasStarted = (o: Pick<ApiOrder, "scheduledAt">) => !o.scheduledAt || new Date(o.scheduledAt).getTime() <= Date.now();

export function PageError({ message, onRetry }: { message?: string; onRetry: () => void }) {
  return (
    <div className="mx-auto max-w-md space-y-4 py-20 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive"><AlertCircle className="h-7 w-7" /></div>
      <h2 className="text-lg font-bold text-foreground">We could not load this page</h2>
      <p className="text-sm text-muted-foreground">{message || "Please check your internet connection and try again."}</p>
      <Button onClick={onRetry} className="h-11 rounded-xl px-6">Try again</Button>
    </div>
  );
}

export function Skel({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-2xl bg-muted/70", className)} />;
}

/* ------------------------- reason dialog (decline / cancel) ------------------------- */
export function ReasonDialog({ open, onOpenChange, title, description, confirmLabel, busy, onConfirm }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; description: string; confirmLabel: string; busy: boolean; onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const trimmed = reason.trim();
  const invalid = trimmed.length < 3;
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!busy) { onOpenChange(o); if (!o) { setReason(""); setTouched(false); } } }}>
      <DialogContent className="rounded-md sm:max-w-lg">
        <DialogHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-md bg-destructive/10 text-destructive"><X className="h-5 w-5" /></div>
          <DialogTitle className="text-lg font-bold">{title}</DialogTitle>
          <DialogDescription className="text-sm">{description}</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <label htmlFor="order-reason" className="text-sm font-semibold text-foreground">Reason (the customer will see this)</label>
          <textarea id="order-reason" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} onBlur={() => setTouched(true)} placeholder="For example: we are fully booked on that day"
            className="w-full rounded-md border border-border/80 bg-muted/20 p-3 text-sm outline-hidden focus:border-primary focus:ring-1 focus:ring-primary" />
          {touched && invalid && <p className="text-xs text-destructive">Please write at least 3 characters.</p>}
        </div>
        <DialogFooter className="gap-2 border-t border-border/60 pt-4 sm:gap-2">
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)} className="h-9 rounded-md">Back</Button>
          <Button variant="destructive" disabled={busy} onClick={() => { setTouched(true); if (!invalid) onConfirm(trimmed); }} className="h-9 rounded-md">
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Cash job: the customer reads out the 4-digit code on their order page once the work is done and the cash is handed over. */
function CashCodeDialog({ open, onOpenChange, busy, order, error, onConfirm }: { open: boolean; onOpenChange: (o: boolean) => void; busy: boolean; order: ApiOrder; error?: string; onConfirm: (code: string) => void }) {
  const [code, setCode] = useState("");
  const valid = /^\d{4}$/.test(code);
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!busy) { onOpenChange(o); if (!o) setCode(""); } }}>
      <DialogContent className="rounded-md sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Banknote className="h-5 w-5 text-emerald-600" />Complete cash job {orderNo(order.number)}</DialogTitle>
          <DialogDescription>Collect <span className="font-semibold text-foreground">{money(order.total)}</span> in cash from the customer, then ask for the 4-digit code shown on their order page. This proves the job is done and paid.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Input inputMode="numeric" autoComplete="one-time-code" maxLength={4} placeholder="••••" value={code} autoFocus
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
            onKeyDown={(e) => { if (e.key === "Enter" && valid && !busy) onConfirm(code); }}
            className="h-14 text-center text-3xl font-bold tracking-[0.6em]" aria-label="Customer completion code" />
          {error && <p role="alert" className="flex items-start gap-1.5 text-xs font-medium text-rose-600"><AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{error}</p>}
          <p className="text-xs text-muted-foreground">Customer not available or no code? Do not complete the job — contact support.</p>
        </div>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)} className="h-9 rounded-md">Back</Button>
          <Button disabled={busy || !valid} onClick={() => onConfirm(code)} className="h-9 gap-1.5 rounded-md">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}Confirm &amp; complete</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AcceptAssignDialog({ open, onOpenChange, busy, order, onConfirm }: {
  open: boolean; onOpenChange: (o: boolean) => void; busy: boolean; order: ApiOrder; onConfirm: (staffId: string, staffIds: string[]) => void;
}) {
  const [staffId, setStaffId] = useState<string>("");
  const [helperIds, setHelperIds] = useState<string[]>([]);
  const staff = useQuery({ queryKey: businessKeys.staff, queryFn: businessApi.listStaff, enabled: open && USE_BACKEND_ORDERS, retry: 1 });
  const serviceHint = `${order.service?.title ?? ""} ${order.service?.category?.name ?? ""}`.toLowerCase();
  const active = (staff.data ?? [])
    .filter((s) => s.status === "ACTIVE")
    .sort((a, b) => {
      const aMatch = (a.skills ?? []).some((sk) => serviceHint.includes(sk.toLowerCase())) ? 1 : 0;
      const bMatch = (b.skills ?? []).some((sk) => serviceHint.includes(sk.toLowerCase())) ? 1 : 0;
      return bMatch - aMatch;
    });
  const selected = staffId && active.some((s) => s.id === staffId) ? staffId : "";
  const validHelpers = helperIds.filter((id) => id !== selected && active.some((s) => s.id === id));
  const teamIds = selected ? [selected, ...validHelpers] : [];
  const poolPct = order.service?.staffCommissionPercent ?? 40;
  const poolTotal = (order.total * poolPct) / 100;
  const perStaff = teamIds.length > 0 ? poolTotal / teamIds.length : poolTotal;

  const toggleHelper = (id: string) => {
    setHelperIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!busy) { onOpenChange(o); if (!o) { setStaffId(""); setHelperIds([]); } } }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-md sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Users className="h-5 w-5 text-emerald-600" />Accept &amp; assign {orderNo(order.number)}</DialogTitle>
          <DialogDescription>Select a Lead Staff member (and optional co-workers). The service&apos;s staff pool is split equally among everyone assigned.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground">Lead staff member *</label>
            <Select value={selected} onValueChange={(v) => { setStaffId(v); setHelperIds((p) => p.filter((x) => x !== v)); }} disabled={staff.isLoading || busy || active.length === 0}>
              <SelectTrigger className="h-11 rounded-xl text-sm"><SelectValue placeholder={staff.isLoading ? "Loading staff…" : active.length === 0 ? "No active staff available" : "Choose lead staff"} /></SelectTrigger>
              <SelectContent>
                {active.map((s) => {
                  const matched = (s.skills ?? []).some((sk) => serviceHint.includes(sk.toLowerCase()));
                  const skillsSuffix = s.skills?.length ? ` · ${s.skills.slice(0, 2).join(", ")}` : "";
                  return (
                    <SelectItem key={s.id} value={s.id}>
                      {matched ? "★ " : ""}{s.name} ({s.role.replace(/_/g, " ")}{skillsSuffix})
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {selected && active.length > 1 && (
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Additional team members / helpers (optional)
              </label>
              <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-xl border p-2.5">
                {active
                  .filter((s) => s.id !== selected)
                  .map((s) => {
                    const checked = validHelpers.includes(s.id);
                    return (
                      <label key={s.id} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-muted/50">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleHelper(s.id)}
                          className="h-4 w-4 rounded border-border accent-emerald-600"
                        />
                        <span className="font-medium">{s.name}</span>
                        <span className="text-xs text-muted-foreground">({s.role.replace(/_/g, " ")})</span>
                      </label>
                    );
                  })}
              </div>
            </div>
          )}

          {selected && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-900 dark:text-emerald-200">
              <p className="font-semibold">
                Staff Pool ({poolPct}% of ${order.total.toFixed(2)} = ${poolTotal.toFixed(2)})
              </p>
              <p className="mt-0.5">
                Split equally among <strong>{teamIds.length}</strong> staff: <strong>${perStaff.toFixed(2)} each</strong> upon completion.
              </p>
            </div>
          )}

          {!staff.isLoading && active.length === 0 && (
            <p className="text-xs text-amber-600">
              You need at least one active staff member to accept bookings. Please add staff under <span className="font-semibold">Team &amp; Staff</span> first.
            </p>
          )}
        </div>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)} className="h-10 rounded-xl">Back</Button>
          <Button disabled={busy || !selected} onClick={() => selected && onConfirm(selected, teamIds)} className="h-10 gap-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            Accept &amp; assign ({teamIds.length || 1})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------- status action buttons ------------------------- */
const REJECT_BTN = "gap-1.5 rounded-xl border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/30";

/**
 * Buttons allowed for the order's current status. Used by the list, the details page and the calendar.
 * `size` controls button height; one request at a time (all buttons are disabled while it runs).
 */
export function OrderActions({ order, size = "sm", onDone, className, compact = false, detailsHref }: {
  order: ApiOrder; size?: "sm" | "lg"; onDone?: () => void; className?: string; compact?: boolean; detailsHref?: string;
}) {
  const act = useOrderAction();
  const [dialog, setDialog] = useState<"accept" | "decline" | "cancel" | "code" | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [menuOpen]);
  const busy = act.isPending;
  const h = size === "lg" ? "h-11 px-5" : "h-9 px-3.5";
  const run = (a: Parameters<typeof act.mutate>[0]) => act.mutate(a, { onSuccess: () => { setDialog(null); onDone?.(); } });
  // A cash job asks for the customer's code first; everything else completes straight away.
  const complete = () => { if (order.completionCodeRequired) { act.reset(); setDialog("code"); } else run({ id: order.id, kind: "complete" }); };
  const handleAccept = () => {
    if (order.provider.businessType === "COMPANY") setDialog("accept");
    else run({ id: order.id, kind: "accept" });
  };
  const needsStaffBeforeStart = order.status === "CONFIRMED" && order.provider.businessType === "COMPANY" && !order.assignedStaff;
  const waitingOnlinePay = (order.status === "CONFIRMED" || order.status === "IN_PROGRESS") && order.paymentMethod !== "CASH" && order.paymentStatus !== "PAID";
  const payWhy = waitingOnlinePay ? "Waiting for customer to complete online payment before starting." : undefined;
  const started = hasStarted(order);
  const noShowWhy = !started ? "You can mark a no-show only after the booked time has passed." : undefined;
  const num = orderNo(order.number);

  const hasMenuItems = order.status === "PENDING" || order.status === "CONFIRMED";

  return (
    <>
      <div className={cn("flex flex-wrap items-center gap-2", className)}>
        {compact ? (
          <div className="flex w-full items-center gap-2">
            {order.status === "PENDING" && (
              <Button disabled={busy} onClick={handleAccept} className="h-9 flex-1 gap-1.5 rounded-md bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700">
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}Accept
              </Button>
            )}
            {order.status === "CONFIRMED" && (
              <span title={payWhy} className="flex-1">
                <Button disabled={busy || waitingOnlinePay || needsStaffBeforeStart} onClick={() => run({ id: order.id, kind: "start" })} className="h-9 w-full gap-1.5 rounded-md bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900">
                  <Play className="h-3.5 w-3.5" />Start job
                </Button>
              </span>
            )}
            {order.status === "IN_PROGRESS" && (
              <span title={payWhy} className="flex-1">
                <Button disabled={busy || waitingOnlinePay} onClick={complete} className="h-9 w-full gap-1.5 rounded-md bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900">
                  {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}Complete
                </Button>
              </span>
            )}
            {detailsHref && (
              <Button asChild variant="outline" size="sm" className={cn("h-9 gap-1.5 rounded-md px-3 text-xs font-semibold", !hasMenuItems && order.status !== "IN_PROGRESS" && "flex-1")}>
                <Link href={detailsHref}><Eye className="h-3.5 w-3.5" />Details</Link>
              </Button>
            )}
            {hasMenuItems && (
              <div ref={menuRef} className="relative shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="More order actions"
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  onClick={() => setMenuOpen((v) => !v)}
                  className="h-9 w-9 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>
                {menuOpen && (
                  <div role="menu" className="absolute right-0 top-10 z-30 w-56 rounded-md border border-border bg-card p-1 shadow-md">
                    {order.status === "PENDING" && (
                      <button type="button" role="menuitem" disabled={busy} onClick={() => { setMenuOpen(false); setDialog("decline"); }} className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-sm px-3 py-2 text-left text-xs font-medium text-destructive transition-colors hover:bg-destructive/10">
                        <X className="h-3.5 w-3.5 shrink-0" />Decline booking
                      </button>
                    )}
                    {order.status === "CONFIRMED" && (
                      <>
                        <button type="button" role="menuitem" disabled={busy || waitingOnlinePay || needsStaffBeforeStart} title={payWhy} onClick={() => { setMenuOpen(false); complete(); }} className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-sm px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />Mark completed
                        </button>
                        <button type="button" role="menuitem" disabled={busy || !started} title={noShowWhy} onClick={() => { setMenuOpen(false); run({ id: order.id, kind: "noShow" }); }} className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-sm px-3 py-2 text-left text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50">
                          <UserX className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />Mark no-show
                        </button>
                        <button type="button" role="menuitem" disabled={busy} onClick={() => { setMenuOpen(false); setDialog("cancel"); }} className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-sm px-3 py-2 text-left text-xs font-medium text-destructive transition-colors hover:bg-destructive/10">
                          <X className="h-3.5 w-3.5 shrink-0" />Cancel booking
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <>
        {order.status === "PENDING" && (
          <>
            <Button disabled={busy} onClick={handleAccept} className={cn(h, "gap-1.5 rounded-lg bg-emerald-600 text-sm text-white hover:bg-emerald-700")}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}Accept
            </Button>
            <Button variant="outline" disabled={busy} onClick={() => setDialog("decline")} className={cn(h, REJECT_BTN, "text-sm")}><X className="h-4 w-4" />Decline</Button>
          </>
        )}
        {order.status === "CONFIRMED" && (
          <>
            <span title={payWhy}>
              <Button disabled={busy || waitingOnlinePay || needsStaffBeforeStart} onClick={() => run({ id: order.id, kind: "start" })} className={cn(h, "gap-1.5 rounded-lg text-sm")}><Play className="h-4 w-4" />Start job</Button>
            </span>
            <span title={payWhy}>
              <Button disabled={busy || waitingOnlinePay || needsStaffBeforeStart} onClick={complete} variant="outline" className={cn(h, "gap-1.5 rounded-lg text-sm")}><CheckCircle2 className="h-4 w-4" />Complete</Button>
            </span>
            <span title={noShowWhy}>
              <Button variant="outline" disabled={busy || !started} onClick={() => run({ id: order.id, kind: "noShow" })} className={cn(h, "gap-1.5 rounded-lg text-sm")}><UserX className="h-4 w-4" />No-show</Button>
            </span>
            <Button variant="outline" disabled={busy} onClick={() => setDialog("cancel")} className={cn(h, REJECT_BTN, "text-sm")}><X className="h-4 w-4" />Cancel</Button>
          </>
        )}
        {order.status === "IN_PROGRESS" && (
          <span title={payWhy}>
            <Button disabled={busy || waitingOnlinePay} onClick={complete} className={cn(h, "gap-1.5 rounded-lg text-sm")}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}Complete
            </Button>
          </span>
        )}
          </>
        )}
        {waitingOnlinePay && (
          <span className="rounded-md bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-700">
            Waiting for customer payment
          </span>
        )}
      </div>
      {needsStaffBeforeStart && (
        <p className="mt-2 text-xs font-medium text-amber-600">Assign a staff member before starting this job.</p>
      )}
      {order.status === "CONFIRMED" && !started && <p className="mt-2 text-xs text-muted-foreground">No-show unlocks after the booked time ({order.slot ?? "scheduled time"}).</p>}
      <AcceptAssignDialog open={dialog === "accept"} onOpenChange={(o) => !o && setDialog(null)} busy={busy} order={order}
        onConfirm={(staffId, staffIds) => run({ id: order.id, kind: "accept", staffId, staffIds })} />
      <CashCodeDialog open={dialog === "code"} onOpenChange={(o) => !o && setDialog(null)} busy={busy} order={order} error={act.error?.message}
        onConfirm={(code) => run({ id: order.id, kind: "complete", code })} />
      <ReasonDialog open={dialog === "decline"} onOpenChange={(o) => !o && setDialog(null)} busy={busy} title="Decline this booking"
        description={`Booking ${num} will be cancelled and the customer will be told why.`} confirmLabel="Decline booking" onConfirm={(reason) => run({ id: order.id, kind: "decline", reason })} />
      <ReasonDialog open={dialog === "cancel"} onOpenChange={(o) => !o && setDialog(null)} busy={busy} title="Cancel this booking"
        description={`Booking ${num} is already confirmed. Cancelling it will notify the customer immediately.`} confirmLabel="Cancel booking" onConfirm={(reason) => run({ id: order.id, kind: "cancel", reason })} />
    </>
  );
}

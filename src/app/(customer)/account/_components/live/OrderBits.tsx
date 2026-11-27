"use client";

import React from "react";
import Image from "next/image";
import { RefreshCw, CalendarClock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { STATUS_LABEL, STATUS_VARIANT } from "@/features/orders/adapter";
import type { ApiOrderStatus, ApiReschedule } from "@/features/orders/api";
import { formatDate } from "@/data/customerData";

export function LiveStatusBadge({ status }: { status: ApiOrderStatus }) {
  return <Badge variant={STATUS_VARIANT[status]}><span className="h-1.5 w-1.5 rounded-full bg-current" />{STATUS_LABEL[status]}</Badge>;
}

export const PLACEHOLDER_IMG = "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=800&auto=format&fit=crop";

export function Thumb({ src, size }: { src: string | null; size: number }) {
  return (
    <div className="relative shrink-0 overflow-hidden rounded-lg bg-muted" style={{ width: size, height: size }}>
      <Image src={src || PLACEHOLDER_IMG} alt="" fill sizes={`${size}px`} className="object-cover" />
    </div>
  );
}

/** Banner shown while a reschedule request waits for the provider. */
export function PendingRescheduleNote({ r }: { r: ApiReschedule }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300">
      <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        <p className="font-semibold">Reschedule requested — waiting for provider approval</p>
        <p className="mt-0.5 text-xs opacity-90">Requested time: {r.newSlot ?? "—"} (until approved, your original time stays)</p>
        {r.note && <p className="mt-1 text-xs opacity-90">Your note: {r.note}</p>}
      </div>
    </div>
  );
}

export const shortDate = (d: string | null) => (d ? formatDate(d, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "—");

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return <div className="space-y-3">{Array.from({ length: rows }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-2xl" />)}</div>;
}

export function ErrorBox({ message, onRetry, retrying }: { message: string; onRetry: () => void; retrying?: boolean }) {
  return (
    <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-6 text-center">
      <p className="text-sm font-semibold text-rose-700 dark:text-rose-400">{message || "Something went wrong"}</p>
      <Button variant="outline" size="sm" className="mt-3 gap-1.5" onClick={onRetry} disabled={retrying}><RefreshCw className="h-3.5 w-3.5" />Try again</Button>
    </div>
  );
}

export function Pager({ page, totalPages, onPage, disabled }: { page: number; totalPages: number; onPage: (p: number) => void; disabled?: boolean }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-3 pt-2">
      <Button variant="outline" size="sm" disabled={disabled || page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
      <span className="text-xs text-muted-foreground">Page {page} of {totalPages}</span>
      <Button variant="outline" size="sm" disabled={disabled || page >= totalPages} onClick={() => onPage(page + 1)}>Next</Button>
    </div>
  );
}

/** Debounced value for search boxes. */
export function useDebounced<T>(value: T, ms = 350): T {
  const [v, setV] = React.useState(value);
  React.useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

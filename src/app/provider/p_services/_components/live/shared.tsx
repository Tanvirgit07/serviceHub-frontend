"use client";

import React from "react";
import Link from "next/link";
import { AlertCircle, AlertTriangle, CheckCircle2, Clock, FileEdit, PauseCircle, ShieldAlert, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import RichText from "@/components/shared/RichText";
import { cn } from "@/lib/utils";
import { USE_BACKEND_BUSINESS } from "@/lib/flags";
import { useBusiness } from "@/features/business/hooks";
import type { FlagType, OwnerService, ServiceStatus } from "@/features/services/api/provider.api";
import { useDeleteProviderService } from "@/features/services/hook/useProviderServices";
import { formatMoney } from "@/lib/currency";

export const money = (n: number) => formatMoney(n, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const fmtDate = (d?: string | null) => (d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "");
export const fmtDuration = (m?: number | null) => {
  if (!m) return "";
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h ? (r ? `${h} hr ${r} min` : `${h} hr`) : `${m} min`;
};

export const STATUS_META: Record<ServiceStatus, { label: string; icon: React.ElementType; cls: string }> = {
  DRAFT: { label: "Draft", icon: FileEdit, cls: "bg-muted text-muted-foreground" },
  PENDING_APPROVAL: { label: "Under review", icon: Clock, cls: "bg-sky-500/10 text-sky-700 dark:text-sky-400" },
  PUBLISHED: { label: "Published", icon: CheckCircle2, cls: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" },
  SUSPENDED: { label: "Suspended", icon: PauseCircle, cls: "bg-amber-500/15 text-amber-700 dark:text-amber-400" },
};

export function StatusBadge({ status, className }: { status: ServiceStatus; className?: string }) {
  const m = STATUS_META[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider", m.cls, className)}>
      <m.icon className="h-3 w-3" />{m.label}
    </span>
  );
}

const FLAG_TITLE: Record<FlagType, string> = {
  REJECTED: "Your service was not approved",
  CHANGES_REQUESTED: "Our team asked for some changes",
  UNPUBLISHED: "Your service was taken offline",
  SUSPENDED: "This service is suspended",
};

/** True for a draft that came back from review (rejected / changes requested / unpublished). */
export const isReturnedDraft = (s: Pick<OwnerService, "status" | "flagType">) =>
  s.status === "DRAFT" && (s.flagType === "REJECTED" || s.flagType === "CHANGES_REQUESTED" || s.flagType === "UNPUBLISHED");

/** Prominent explanation of the review state: returned drafts (with reason), suspended, under review. */
export function ServiceNotice({ service, action }: { service: OwnerService; action?: React.ReactNode }) {
  if (service.status === "SUSPENDED") {
    return (
      <div className="flex gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 sm:p-5">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div className="min-w-0 space-y-1.5">
          <p className="text-sm font-bold text-foreground">This service is suspended</p>
          <p className="text-sm text-muted-foreground">Customers cannot see it and it cannot be edited. You can still pause bookings or delete it. Contact support if you think this is a mistake.</p>
          {service.flagReason && (
            <div className="rounded-xl bg-background/70 p-3">
              <p className="mb-1 text-xs font-bold uppercase tracking-wider text-amber-700">Reason</p>
              <RichText html={service.flagReason} className="text-sm" />
            </div>
          )}
        </div>
      </div>
    );
  }
  if (isReturnedDraft(service)) {
    return (
      <div className="flex gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 sm:p-5">
        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-sm font-bold text-foreground">{FLAG_TITLE[service.flagType!]}</p>
          {service.flagReason ? (
            <div className="rounded-xl bg-background/70 p-3"><RichText html={service.flagReason} className="text-sm" /></div>
          ) : (
            <p className="text-sm text-muted-foreground">No further details were given.</p>
          )}
          <p className="text-sm text-muted-foreground">Update your service, then send it for review again.</p>
          {action}
        </div>
      </div>
    );
  }
  if (service.status === "PENDING_APPROVAL") {
    return (
      <div className="flex gap-3 rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4">
        <Clock className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" />
        <p className="text-sm text-foreground"><span className="font-bold">Under review.</span> Our team is checking your service. Customers will see it as soon as it is approved.</p>
      </div>
    );
  }
  return null;
}

/** "unknown" while loading / when the business area is not connected: the API decides then. */
export function useVerification(): { state: "verified" | "unverified" | "unknown"; status?: string } {
  const q = useBusiness();
  if (!USE_BACKEND_BUSINESS || q.isLoading || q.isError) return { state: "unknown" };
  if (q.data?.status === "VERIFIED") return { state: "verified", status: q.data.status };
  return { state: "unverified", status: q.data?.status };
}

export function VerifyBanner({ status }: { status?: string }) {
  const text = !status ? "Set up your business profile and get it verified to publish services."
    : status === "PENDING" ? "Your business is waiting for verification."
    : status === "REJECTED" ? "Your business verification was not approved."
    : status === "SUSPENDED" ? "Your business is suspended." : "Your business is not verified yet.";
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 sm:flex-row sm:items-center">
      <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
      <p className="flex-1 text-sm text-foreground"><span className="font-bold">{text}</span> Until then you can save services as drafts. Nothing is lost, and you can send them for review once you are verified.</p>
      <Button asChild size="sm" variant="outline" className="rounded-xl"><Link href="/provider/p_profile">Open Business Profile</Link></Button>
    </div>
  );
}

export function LoadError({ message, onRetry }: { message?: string; onRetry: () => void }) {
  return (
    <div className="space-y-3 rounded-3xl border border-destructive/20 bg-destructive/5 p-10 text-center">
      <AlertCircle className="mx-auto h-9 w-9 text-destructive" />
      <h3 className="text-lg font-bold text-foreground">We could not load this</h3>
      <p className="mx-auto max-w-md text-sm text-muted-foreground">{message || "Something went wrong. Please check your connection and try again."}</p>
      <Button variant="outline" onClick={onRetry} className="rounded-xl">Try again</Button>
    </div>
  );
}

/** Delete confirm. The server message (409: open orders exist) is shown inside the dialog. */
export function DeleteServiceDialog({ service, onClose, onDeleted }: { service: Pick<OwnerService, "id" | "title"> | null; onClose: () => void; onDeleted?: () => void }) {
  const del = useDeleteProviderService();
  const close = () => { del.reset(); onClose(); };
  return (
    <Dialog open={Boolean(service)} onOpenChange={(o) => !o && !del.isPending && close()}>
      <DialogContent className="rounded-2xl sm:max-w-md">
        <DialogHeader>
          <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive"><AlertCircle className="h-5 w-5" /></div>
          <DialogTitle className="text-lg font-bold">Delete this service?</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            &quot;{service?.title}&quot; will be deleted from your catalog and from the website. This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        {del.error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{(del.error as Error).message}</p>}
        <DialogFooter className="gap-2 border-t border-border/60 pt-4 sm:gap-0">
          <Button variant="outline" onClick={close} className="rounded-xl" disabled={del.isPending}>Cancel</Button>
          <Button variant="destructive" className="rounded-xl" disabled={del.isPending}
            onClick={() => service && del.mutate(service.id, { onSuccess: () => { close(); onDeleted?.(); } })}>
            {del.isPending ? "Deleting..." : "Delete service"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

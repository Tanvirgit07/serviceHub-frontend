"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Loader2,
  MapPin,
  Phone,
  Play,
  RefreshCw,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/customer/EmptyState";
import { StatCard } from "@/components/customer/StatCard";
import { staffPortalApi } from "@/features/staff/api";
import type { ApiOrder } from "@/features/provider-orders/api";

const TABS = [
  { key: "ALL", label: "All Jobs" },
  { key: "CONFIRMED", label: "Assigned" },
  { key: "IN_PROGRESS", label: "In Progress" },
  { key: "COMPLETED", label: "Completed" },
] as const;

const STATUS_BADGE: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "danger" }> = {
  CONFIRMED: { label: "Assigned", variant: "secondary" },
  IN_PROGRESS: { label: "In Progress", variant: "default" },
  COMPLETED: { label: "Completed", variant: "outline" },
  CANCELLED: { label: "Cancelled", variant: "danger" },
};

const formatDateTime = (iso?: string | null) => {
  if (!iso) return "Schedule flexible";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
};

export default function StaffJobsPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<string>("ALL");
  const [cashTarget, setCashTarget] = useState<ApiOrder | null>(null);
  const [code, setCode] = useState("");

  const ordersQ = useQuery({
    queryKey: ["staff", "orders"],
    queryFn: () => staffPortalApi.orders(),
    retry: 1,
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["staff", "orders"] });
    qc.invalidateQueries({ queryKey: ["staff", "earnings"] });
  };

  const startMut = useMutation({
    mutationFn: (id: string) => staffPortalApi.startOrder(id),
    onSuccess: () => {
      toast.success("Job started! The customer has been notified.");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message || "Could not start job"),
  });

  const completeMut = useMutation({
    mutationFn: ({ id, code }: { id: string; code?: string }) => staffPortalApi.completeOrder(id, code),
    onSuccess: () => {
      toast.success("Job marked as completed!");
      setCashTarget(null);
      setCode("");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message || "Could not complete job"),
  });

  const allOrders = useMemo(() => ordersQ.data ?? [], [ordersQ.data]);
  const filtered = useMemo(
    () => (tab === "ALL" ? allOrders : allOrders.filter((o) => o.status === tab)),
    [allOrders, tab],
  );

  const assignedCount = allOrders.filter((o) => o.status === "CONFIRMED").length;
  const inProgressCount = allOrders.filter((o) => o.status === "IN_PROGRESS").length;
  const completedCount = allOrders.filter((o) => o.status === "COMPLETED").length;

  const handleCompleteClick = (o: ApiOrder) => {
    if (o.completionCodeRequired || o.paymentMethod === "CASH") {
      setCashTarget(o);
      setCode("");
    } else {
      completeMut.mutate({ id: o.id });
    }
  };

  if (ordersQ.isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-2">
            <div className="h-7 w-48 animate-pulse rounded bg-muted" />
            <div className="h-4 w-72 animate-pulse rounded bg-muted/60" />
          </div>
          <div className="h-9 w-24 animate-pulse rounded-md bg-muted" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-md border bg-card p-4" />
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-48 animate-pulse rounded-md border bg-card p-5" />
          ))}
        </div>
      </div>
    );
  }

  if (ordersQ.isError) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="Could not load your jobs"
        description={ordersQ.error?.message || "Please check your connection and try again."}
        action={
          <Button onClick={() => ordersQ.refetch()} className="gap-2 rounded-md">
            <RefreshCw className="h-4 w-4" />
            Try again
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Assigned Jobs</h1>
          <p className="text-sm text-muted-foreground">
            Jobs assigned to you by your agency. Start when you arrive on-site and complete when finished.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => ordersQ.refetch()} className="gap-1.5 rounded-md">
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Assigned" value={allOrders.length} icon={ClipboardList} />
        <StatCard label="Waiting to Start" value={assignedCount} icon={CalendarClock} tone="amber" />
        <StatCard label="In Progress" value={inProgressCount} icon={Play} />
        <StatCard label="Completed" value={completedCount} icon={CheckCircle2} tone="emerald" />
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Button
            key={t.key}
            variant={tab === t.key ? "default" : "outline"}
            size="sm"
            onClick={() => setTab(t.key)}
            className="rounded-md"
          >
            {t.label}
          </Button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No jobs in this view"
          description="When your agency assigns a booking to you, it will appear here right away."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((o) => {
            const badge = STATUS_BADGE[o.status] ?? { label: o.status, variant: "outline" as const };
            const busy = startMut.isPending || completeMut.isPending;
            const waitingOnlinePay = (o.status === "CONFIRMED" || o.status === "IN_PROGRESS") && o.paymentMethod !== "CASH" && o.paymentStatus !== "PAID";
            return (
              <div key={o.id} className="flex flex-col justify-between rounded-md border border-border/80 bg-card p-5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-mono text-muted-foreground">{o.number}</p>
                      <h3 className="text-base font-semibold">{o.service?.title ?? "Service Booking"}</h3>
                    </div>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                  </div>

                  <div className="space-y-1.5 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <CalendarClock className="h-4 w-4 shrink-0 text-foreground/70" />
                      <span>{formatDateTime(o.scheduledAt)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 shrink-0 text-foreground/70" />
                      <span>{o.customer?.name ?? "Customer"}</span>
                    </div>
                    {o.customer?.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 shrink-0 text-foreground/70" />
                        <a href={`tel:${o.customer.phone}`} className="text-primary hover:underline">
                          {o.customer.phone}
                        </a>
                      </div>
                    )}
                    {o.address && (
                      <div className="flex items-start gap-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-foreground/70" />
                        <span>{[o.address.line1, o.address.area, o.address.city].filter(Boolean).join(", ")}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3.5">
                  <div className="text-xs text-muted-foreground">
                    Payment:{" "}
                    <span className="font-medium text-foreground">
                      {o.paymentMethod === "CASH"
                        ? "Cash on delivery (4-digit OTP at finish)"
                        : o.paymentStatus === "PAID"
                          ? "Paid online"
                          : "Waiting for online payment"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {o.status === "CONFIRMED" && (
                      <Button
                        size="sm"
                        disabled={busy || waitingOnlinePay}
                        onClick={() => startMut.mutate(o.id)}
                        className="gap-1.5 rounded-md"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Start Job
                      </Button>
                    )}
                    {(o.status === "CONFIRMED" || o.status === "IN_PROGRESS") && (
                      <Button
                        size="sm"
                        variant={o.status === "IN_PROGRESS" ? "default" : "outline"}
                        disabled={busy || waitingOnlinePay}
                        onClick={() => handleCompleteClick(o)}
                        className="gap-1.5 rounded-md"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Complete Job
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={!!cashTarget} onOpenChange={(o) => !o && setCashTarget(null)}>
        <DialogContent className="rounded-md sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Enter Customer Completion Code</DialogTitle>
            <DialogDescription>
              Ask the customer for their 4-digit completion code ({cashTarget?.number}) to confirm the work is finished.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
            placeholder="4-digit code (e.g. 4829)"
            inputMode="numeric"
            className="text-center text-lg tracking-widest rounded-md"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setCashTarget(null)} className="rounded-md">
              Cancel
            </Button>
            <Button
              disabled={code.length !== 4 || completeMut.isPending}
              onClick={() => cashTarget && completeMut.mutate({ id: cashTarget.id, code })}
              className="gap-1.5 rounded-md"
            >
              {completeMut.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm & Complete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

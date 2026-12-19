"use client";

import React, { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Banknote,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ExternalLink,
  History,
  Loader2,
  Pencil,
  Plus,
  Repeat,
  Smartphone,
  Star,
  Trash2,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/customer/EmptyState";
import { FilterPills, FinPanel, StatTile, StatusChip } from "@/components/provider-fin/ui";
import {
  useMethodMutations,
  usePayoutMethods,
  useProviderEarnings,
  useProviderPayouts,
} from "@/features/provider-payments/hooks";
import { providerPaymentsApi, type Payout, PayoutMethod, PayoutStatus } from "@/features/provider-payments/api";
import {
  DeleteMethodDialog,
  METHOD_NAME,
  MethodFormDialog,
  RequestPayoutDialog,
} from "@/features/provider-payments/PayoutDialogs";
import { Notice, PAYOUT_STATUS, PageError, Skel, fmtDate, fmtDateTime, money } from "@/features/provider-payments/shared";
import { cn } from "@/lib/utils";

const LIMIT = 10;
const METHOD_ICON = { BANK: Building2, BKASH: Smartphone, NAGAD: Smartphone };
const TABS: { value: "" | PayoutStatus; label: string }[] = [
  { value: "", label: "All" },
  { value: "REQUESTED", label: "Waiting" },
  { value: "APPROVED", label: "Approved" },
  { value: "PAID", label: "Paid" },
  { value: "REJECTED", label: "Rejected" },
];

export default function PayoutsLive() {
  const [status, setStatus] = useState<"" | PayoutStatus>("");
  const [page, setPage] = useState(1);
  const list = useProviderPayouts({ page, limit: LIMIT, status, sort: "newest" });
  const earnings = useProviderEarnings();
  const methodsQ = usePayoutMethods();
  const { update } = useMethodMutations();
  const stripeQ = useQuery({
    queryKey: ["provider", "stripe-connect"],
    queryFn: providerPaymentsApi.stripeStatus,
    retry: 1,
  });
  const connectMut = useMutation({
    mutationFn: providerPaymentsApi.stripeConnect,
    onSuccess: (r) => {
      window.location.href = r.url;
    },
    onError: (e: Error) => toast.error(e.message || "Could not start Stripe onboarding"),
  });
  const dashMut = useMutation({
    mutationFn: providerPaymentsApi.stripeDashboard,
    onSuccess: (r) => {
      window.open(r.url, "_blank", "noopener,noreferrer");
    },
    onError: (e: Error) => toast.error(e.message || "Could not open Stripe dashboard"),
  });

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("stripe") === "return") {
      stripeQ.refetch();
      toast.success("Stripe Connect status refreshed!");
    }
  }, []);

  const [requestOpen, setRequestOpen] = useState(false);
  const [detail, setDetail] = useState<Payout | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PayoutMethod | null>(null);
  const [deleting, setDeleting] = useState<PayoutMethod | null>(null);

  const methods = methodsQ.data ?? [];
  const items = list.data?.items ?? [];
  const meta = list.data?.meta;
  const counts = meta?.counts ?? {};
  const totalCount = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);
  const available = earnings.data?.balance.available ?? 0;

  if (list.isError && !list.data) {
    return (
      <div className="p-6">
        <PageError message={list.error?.message} onRetry={() => list.refetch()} />
      </div>
    );
  }

  const openForm = (m: PayoutMethod | null) => {
    setEditing(m);
    setFormOpen(true);
  };
  const tabs = TABS.map((t) => ({ ...t, count: t.value === "" ? totalCount : counts[t.value] ?? 0 }));

  return (
    <div className="p-6">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Payouts</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Withdraw your earnings and choose where the money is sent.
            </p>
          </div>
          <Button
            className="h-9 gap-1.5 rounded-md px-4 text-xs font-semibold"
            onClick={() => setRequestOpen(true)}
            disabled={earnings.isLoading || methodsQ.isLoading}
          >
            <Banknote className="h-4 w-4" />
            Request payout
          </Button>
        </div>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)]">
          <div className="rounded-md bg-slate-900 p-6 text-white">
            <p className="flex items-center gap-2 text-xs font-medium text-slate-300">
              <Wallet className="h-4 w-4" />
              Available to withdraw
            </p>
            {earnings.isLoading ? (
              <div className="mt-3 h-10 w-44 animate-pulse rounded bg-white/20" />
            ) : (
              <p className="mt-2.5 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl">{money(available)}</p>
            )}
            <p className="mt-1.5 text-xs text-slate-300 sm:text-sm">
              Money from completed jobs, ready to be sent to you.
            </p>
            <Button
              onClick={() => setRequestOpen(true)}
              disabled={earnings.isLoading || methodsQ.isLoading}
              className="mt-5 h-9 gap-1.5 rounded-md bg-white px-4 text-xs font-semibold text-slate-900 hover:bg-white/90"
            >
              <Banknote className="h-4 w-4" />
              Withdraw now
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatTile
              label="Waiting to be paid"
              value={money(meta?.totals.open ?? 0)}
              hint="Requested or approved, not sent yet"
              icon={Repeat}
              tone="amber"
            />
            <StatTile
              label="Total paid out"
              value={money(meta?.totals.paid ?? 0)}
              hint="Money already sent to you"
              icon={CheckCircle2}
              tone="emerald"
            />
            <StatTile
              label="Reserved"
              value={money(earnings.data?.balance.reserved ?? 0)}
              hint="Set aside for open requests"
              icon={CalendarClock}
              tone="blue"
            />
          </div>
        </div>

        <Notice title="How payouts work">
          You can have one payout request per payout period (set by the platform). Your request is reviewed first, then
          the money is sent to the method you choose and you will see a payment reference here. If a request is
          rejected, the money returns to your available balance.
        </Notice>

        {stripeQ.data?.configured && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-indigo-500/25 bg-indigo-500/5 p-4 sm:p-5">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-indigo-600" />
                <h2 className="text-sm font-bold text-foreground sm:text-base">Stripe Connect (Auto Card Payouts)</h2>
                {stripeQ.data.onboarded ? (
                  <Badge variant="outline" className="rounded border-emerald-500/40 bg-emerald-500/10 text-emerald-700">
                    Connected ✓
                  </Badge>
                ) : stripeQ.data.connected ? (
                  <Badge variant="outline" className="rounded border-amber-500/40 bg-amber-500/10 text-amber-700">
                    Onboarding Incomplete
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="rounded">
                    Not Connected
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {stripeQ.data.onboarded
                  ? "Your Stripe Express account is active. Approved payouts can be transferred directly to your Stripe balance."
                  : "Connect your Stripe Express account to receive automated international payouts directly in your own Stripe dashboard."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {stripeQ.data.onboarded ? (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={dashMut.isPending}
                  onClick={() => dashMut.mutate()}
                  className="h-9 gap-1.5 rounded-md text-xs font-semibold"
                >
                  {dashMut.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ExternalLink className="h-3.5 w-3.5" />
                  )}
                  Open Stripe Dashboard
                </Button>
              ) : (
                <Button
                  size="sm"
                  disabled={connectMut.isPending}
                  onClick={() => connectMut.mutate()}
                  className="h-9 gap-1.5 rounded-md bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  {connectMut.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CreditCard className="h-3.5 w-3.5" />
                  )}
                  {stripeQ.data.connected ? "Continue Stripe Setup" : "Connect with Stripe"}
                </Button>
              )}
            </div>
          </div>
        )}

        <div className="grid gap-6 xl:grid-cols-3">
          <FinPanel
            className="xl:col-span-2"
            icon={History}
            title="Payout history"
            description="Select a row to see its details"
            bodyClassName="p-0"
            action={
              <FilterPills
                value={status}
                onChange={(v) => {
                  setStatus(v);
                  setPage(1);
                }}
                items={tabs}
              />
            }
          >
            {list.isLoading ? (
              <div className="space-y-3 p-5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skel key={i} className="h-12 rounded-md" />
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={Banknote}
                  title={status ? "No payouts with this status" : "No payouts yet"}
                  description={status ? "Try another tab." : "Request your first payout once you have money available."}
                />
              </div>
            ) : (
              <>
                <div className={cn("overflow-x-auto transition-opacity", list.isFetching && "opacity-60")}>
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-border/60 bg-muted/30 text-xs uppercase tracking-wide text-muted-foreground">
                        <th className="px-5 py-3.5 font-semibold">Requested</th>
                        <th className="px-4 py-3.5 font-semibold">Payout</th>
                        <th className="px-4 py-3.5 font-semibold">Sent to</th>
                        <th className="px-4 py-3.5 text-right font-semibold">Amount</th>
                        <th className="px-5 py-3.5 text-right font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((p) => (
                        <tr
                          key={p.id}
                          tabIndex={0}
                          onClick={() => setDetail(p)}
                          onKeyDown={(e) => e.key === "Enter" && setDetail(p)}
                          className="cursor-pointer border-b border-border/50 transition-colors last:border-0 hover:bg-muted/30"
                        >
                          <td className="whitespace-nowrap px-5 py-3.5 text-muted-foreground">
                            {fmtDate(p.requestedAt)}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs text-foreground/80">{p.number}</td>
                          <td className="px-4 py-3.5 text-foreground">
                            {p.method ? `${p.method.label} (${p.method.masked})` : "-"}
                          </td>
                          <td className="px-4 py-3.5 text-right font-bold text-foreground tabular-nums">
                            {money(p.amount)}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="flex justify-end">
                              <StatusChip tone={PAYOUT_STATUS[p.status].tone}>
                                {PAYOUT_STATUS[p.status].label}
                              </StatusChip>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {meta && meta.totalPages > 1 && (
                  <div className="flex items-center justify-between border-t border-border/60 bg-muted/20 px-5 py-3.5 text-xs text-muted-foreground">
                    <span>{meta.total} payouts</span>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 rounded-md"
                        disabled={meta.page <= 1 || list.isFetching}
                        onClick={() => setPage(meta.page - 1)}
                        aria-label="Previous page"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <span className="px-2 font-semibold text-foreground">
                        {meta.page} / {meta.totalPages}
                      </span>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 rounded-md"
                        disabled={meta.page >= meta.totalPages || list.isFetching}
                        onClick={() => setPage(meta.page + 1)}
                        aria-label="Next page"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </FinPanel>

          <FinPanel
            icon={CreditCard}
            title="Payout methods"
            description="Where your money is sent"
            action={
              <Button size="sm" variant="outline" className="h-8 gap-1.5 rounded-md px-3 text-xs font-semibold" onClick={() => openForm(null)}>
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            }
          >
            {methodsQ.isLoading ? (
              <div className="space-y-3">
                <Skel className="h-24 rounded-md" />
                <Skel className="h-24 rounded-md" />
              </div>
            ) : methodsQ.isError ? (
              <div className="py-4 text-center text-sm">
                <p className="text-muted-foreground">Could not load your payout methods.</p>
                <Button variant="outline" size="sm" className="mt-3 rounded-md" onClick={() => methodsQ.refetch()}>
                  Try again
                </Button>
              </div>
            ) : methods.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No payout methods yet. Add a bank account, bKash or Nagad to get paid.
              </p>
            ) : (
              <ul className="space-y-3">
                {methods.map((m) => {
                  const Icon = METHOD_ICON[m.type];
                  return (
                    <li
                      key={m.id}
                      className={cn(
                        "flex items-start gap-3 rounded-md border p-3.5",
                        m.isDefault ? "border-primary/40 bg-primary/5" : "border-border/80",
                      )}
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-foreground">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                          {m.label}
                          {m.isDefault && (
                            <StatusChip tone="info" dot={false}>
                              Default
                            </StatusChip>
                          )}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {METHOD_NAME[m.type]} · {m.masked}
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-semibold">
                          {!m.isDefault && (
                            <button
                              className="inline-flex items-center gap-1 text-primary hover:underline disabled:opacity-50"
                              disabled={update.isPending}
                              onClick={() => update.mutate({ id: m.id, data: { isDefault: true } })}
                            >
                              <Star className="h-3.5 w-3.5" />
                              Make default
                            </button>
                          )}
                          <button
                            className="inline-flex items-center gap-1 text-foreground/80 hover:underline"
                            onClick={() => openForm(m)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          <button
                            className="inline-flex items-center gap-1 text-destructive hover:underline"
                            onClick={() => setDeleting(m)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </FinPanel>
        </div>

        <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
          <DialogContent className="rounded-md sm:max-w-md">
            {detail && (
              <>
                <DialogHeader>
                  <DialogTitle className="text-lg font-bold">Payout {detail.number}</DialogTitle>
                  <DialogDescription>Requested on {fmtDateTime(detail.requestedAt)}</DialogDescription>
                </DialogHeader>
                <dl className="grid grid-cols-2 gap-4 rounded-md bg-muted/40 p-4 text-sm">
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">Amount</dt>
                    <dd className="mt-1 text-xl font-bold tabular-nums">{money(detail.amount)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">Status</dt>
                    <dd className="mt-1.5">
                      <StatusChip tone={PAYOUT_STATUS[detail.status].tone}>
                        {PAYOUT_STATUS[detail.status].label}
                      </StatusChip>
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs uppercase tracking-wide text-muted-foreground">Sent to</dt>
                    <dd className="mt-1 font-medium">
                      {detail.method ? `${detail.method.label} (${detail.method.masked})` : "-"}
                    </dd>
                  </div>
                  {detail.reference && (
                    <div className="col-span-2">
                      <dt className="text-xs uppercase tracking-wide text-muted-foreground">Payment reference</dt>
                      <dd className="mt-1 font-mono text-sm">{detail.reference}</dd>
                    </div>
                  )}
                  {detail.processedAt && (
                    <div className="col-span-2">
                      <dt className="text-xs uppercase tracking-wide text-muted-foreground">Paid on</dt>
                      <dd className="mt-1">{fmtDateTime(detail.processedAt)}</dd>
                    </div>
                  )}
                  <p className="col-span-2 text-xs text-muted-foreground">{PAYOUT_STATUS[detail.status].help}</p>
                  {detail.status === "REJECTED" && detail.decisionNote && (
                    <div className="col-span-2 rounded-md bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-300">
                      <b>Reason: </b>
                      {detail.decisionNote}
                    </div>
                  )}
                  {detail.status !== "REJECTED" && detail.decisionNote && (
                    <div className="col-span-2 rounded-md bg-muted p-3 text-sm text-muted-foreground">
                      <b>Note: </b>
                      {detail.decisionNote}
                    </div>
                  )}
                </dl>
                <DialogFooter>
                  <Button className="h-9 rounded-md" onClick={() => setDetail(null)}>
                    Close
                  </Button>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>

        <RequestPayoutDialog
          open={requestOpen}
          onOpenChange={setRequestOpen}
          available={available}
          methods={methods}
        />
        <MethodFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          method={editing}
          isFirst={methods.length === 0}
        />
        <DeleteMethodDialog method={deleting} onClose={() => setDeleting(null)} />
      </div>
    </div>
  );
}

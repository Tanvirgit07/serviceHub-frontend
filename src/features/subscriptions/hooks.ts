"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { USE_BACKEND_SUBSCRIPTIONS } from "@/lib/flags";
import { subscriptionsApi, type Interval } from "./api";

export const subKeys = { all: ["subscription-live"] as const, mine: ["subscription-live", "mine"] as const, plans: ["subscription-live", "plans"] as const, invoices: (p: number) => ["subscription-live", "invoices", p] as const };
const onError = (e: Error) => toast.error(e.message || "Something went wrong");

export const usePlans = () => useQuery({ queryKey: subKeys.plans, queryFn: subscriptionsApi.plans, enabled: USE_BACKEND_SUBSCRIPTIONS, staleTime: 60_000, retry: 1 });
export const useMySubscription = () => useQuery({ queryKey: subKeys.mine, queryFn: subscriptionsApi.mine, enabled: USE_BACKEND_SUBSCRIPTIONS, staleTime: 15_000, retry: 1 });
export const useInvoices = (page: number) => useQuery({ queryKey: subKeys.invoices(page), queryFn: () => subscriptionsApi.invoices(page), enabled: USE_BACKEND_SUBSCRIPTIONS, placeholderData: keepPreviousData, retry: 1 });

export function useSubscriptionActions() {
  const qc = useQueryClient();
  // plan changes affect limits and commission shown elsewhere (services, staff, earnings)
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: subKeys.all }), qc.invalidateQueries({ queryKey: ["notif-live"] })]);
  return {
    subscribe: useMutation({ mutationFn: (v: { planId: string; interval: Interval }) => subscriptionsApi.subscribe(v), onSuccess: (m) => toast.success(m.pendingInvoice ? "Invoice created — your plan starts once the payment is confirmed" : "Plan updated"), onError, onSettled: refresh }),
    cancel: useMutation({ mutationFn: (reason?: string) => subscriptionsApi.cancel(reason), onSuccess: () => toast.success("Cancellation scheduled"), onError, onSettled: refresh }),
    resume: useMutation({ mutationFn: subscriptionsApi.resume, onSuccess: () => toast.success("Subscription resumed"), onError, onSettled: refresh }),
    voidInvoice: useMutation({ mutationFn: (id: string) => subscriptionsApi.voidInvoice(id), onSuccess: () => toast.success("Invoice cancelled"), onError, onSettled: refresh }),
  };
}

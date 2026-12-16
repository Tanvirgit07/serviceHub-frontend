"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { USE_BACKEND_PAYMENTS } from "@/lib/flags";
import { providerPaymentsApi, type MethodInput, type PayoutQuery, type TxnQuery } from "./api";

export const providerPaymentKeys = {
  all: ["provider-payments"] as const,
  earnings: ["provider-payments", "earnings"] as const,
  txns: (q: TxnQuery) => ["provider-payments", "txns", q] as const,
  payouts: (q: PayoutQuery) => ["provider-payments", "payouts", q] as const,
  methods: ["provider-payments", "methods"] as const,
};
const onError = (e: Error) => toast.error(e.message || "Something went wrong");

export const useProviderEarnings = (enabled = true) =>
  useQuery({ queryKey: providerPaymentKeys.earnings, queryFn: providerPaymentsApi.earnings, enabled: USE_BACKEND_PAYMENTS && enabled, retry: 1 });

export const useProviderTransactions = (q: TxnQuery) =>
  useQuery({ queryKey: providerPaymentKeys.txns(q), queryFn: () => providerPaymentsApi.transactions(q), enabled: USE_BACKEND_PAYMENTS, placeholderData: keepPreviousData, retry: 1 });

export const useProviderPayouts = (q: PayoutQuery) =>
  useQuery({ queryKey: providerPaymentKeys.payouts(q), queryFn: () => providerPaymentsApi.payouts(q), enabled: USE_BACKEND_PAYMENTS, placeholderData: keepPreviousData, retry: 1 });

export const usePayoutMethods = () =>
  useQuery({ queryKey: providerPaymentKeys.methods, queryFn: providerPaymentsApi.methods, enabled: USE_BACKEND_PAYMENTS, retry: 1 });

/** Payout requests change balances, payouts and transactions, so everything money-related is refetched. */
export function useRequestPayout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { amount: number; methodId: string }) => providerPaymentsApi.requestPayout(v),
    onSuccess: () => toast.success("Payout requested. We will review it shortly"),
    onSettled: () => qc.invalidateQueries({ queryKey: providerPaymentKeys.all }),
  });
}

export function useMethodMutations() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: providerPaymentKeys.methods });
  return {
    create: useMutation({ mutationFn: (d: MethodInput) => providerPaymentsApi.createMethod(d), onSuccess: () => { refresh(); toast.success("Payout method added"); }, onError }),
    update: useMutation({ mutationFn: (v: { id: string; data: MethodInput }) => providerPaymentsApi.updateMethod(v.id, v.data), onSuccess: (_d, v) => { refresh(); toast.success(v.data.isDefault && Object.keys(v.data).length === 1 ? "Default method updated" : "Payout method updated"); }, onError }),
    remove: useMutation({ mutationFn: (id: string) => providerPaymentsApi.deleteMethod(id), onSuccess: () => { refresh(); toast.success("Payout method removed"); }, onError }),
  };
}

export function usePayDue() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data?: { amount?: number; gateway?: "stripe" | "sandbox" }) => providerPaymentsApi.payDue(data),
    onSuccess: (res) => {
      if (res.mode === "redirect" && res.url) {
        window.location.href = res.url;
        return;
      }
      toast.success("Cash commission due settled successfully");
      qc.invalidateQueries({ queryKey: providerPaymentKeys.all });
    },
    onError,
  });
}

export function useConfirmPayDue() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: string) => providerPaymentsApi.confirmPayDue(sessionId),
    onSuccess: (res) => {
      if (!res.alreadySettled) toast.success("Cash commission due settled successfully");
      qc.invalidateQueries({ queryKey: providerPaymentKeys.all });
    },
    onError,
  });
}

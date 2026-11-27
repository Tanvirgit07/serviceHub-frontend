"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { USE_BACKEND_PAYMENTS } from "@/lib/flags";
import { orderKeys } from "@/features/orders/hooks";
import { paymentsApi, statusOf, type PaymentQuery } from "./api";

export const paymentKeys = {
  all: ["payments-live"] as const,
  list: (q: PaymentQuery) => ["payments-live", "list", q] as const,
  detail: (id: string) => ["payments-live", "detail", id] as const,
  refunds: (page: number) => ["payments-live", "refunds", page] as const,
};

export const useMyPayments = (q: PaymentQuery, enabled = true) =>
  useQuery({
    queryKey: paymentKeys.list(q), queryFn: () => paymentsApi.list(q), enabled: USE_BACKEND_PAYMENTS && enabled,
    staleTime: 15_000, placeholderData: (prev) => prev, retry: 1,
  });

export const useMyPayment = (id: string | null | undefined) =>
  useQuery({
    queryKey: paymentKeys.detail(id ?? ""), queryFn: () => paymentsApi.get(id as string), enabled: USE_BACKEND_PAYMENTS && !!id,
    staleTime: 0, refetchOnMount: "always", retry: (n, e) => statusOf(e) !== 404 && n < 1,
  });

export const useMyRefunds = (page: number, enabled = true) =>
  useQuery({
    queryKey: paymentKeys.refunds(page), queryFn: () => paymentsApi.refunds(page), enabled: USE_BACKEND_PAYMENTS && enabled,
    staleTime: 15_000, placeholderData: (prev) => prev, retry: 1,
  });

/** Money moved ⇒ everything that shows an order or a payment is stale. */
const useInvalidateAll = () => {
  const qc = useQueryClient();
  return () => { qc.invalidateQueries({ queryKey: paymentKeys.all }); qc.invalidateQueries({ queryKey: orderKeys.all }); };
};

export const useCheckout = () => {
  const done = useInvalidateAll();
  return useMutation({ mutationFn: paymentsApi.checkout, onSuccess: done });
};

export const useSandboxComplete = () => {
  const qc = useQueryClient();
  const done = useInvalidateAll();
  return useMutation({
    mutationFn: paymentsApi.sandboxComplete,
    onSuccess: (r) => { qc.setQueryData(paymentKeys.detail(r.payment.id), r.payment); done(); },
  });
};

export const useRequestRefund = () => {
  const done = useInvalidateAll();
  return useMutation({
    mutationFn: ({ orderId, reason, amount }: { orderId: string; reason: string; amount?: number }) => paymentsApi.requestRefund(orderId, { reason, amount }),
    onSuccess: done,
  });
};

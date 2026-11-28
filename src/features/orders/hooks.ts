"use client";

import { useCallback, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { USE_BACKEND_ORDERS } from "@/lib/flags";
import { accountApi, type AddressInput } from "@/features/account/api";
import { accountKeys } from "@/features/account/hooks";
import { usePlatform } from "@/features/platform/hooks";
import { allowedPaymentMethods } from "./adapter";
import { ordersApi, statusOf, type CreateOrderInput, type OrderQuery } from "./api";

export const orderKeys = {
  all: ["orders-live"] as const,
  list: (q: OrderQuery) => ["orders-live", "list", q] as const,
  detail: (id: string) => ["orders-live", "detail", id] as const,
  slots: (serviceId: string, date: string) => ["orders-live", "slots", serviceId, date] as const,
};

/** Available/unavailable slots for a day (always refetched on mount so a just-taken slot disappears). */
export const useSlots = (serviceId: string, date: string) =>
  useQuery({
    queryKey: orderKeys.slots(serviceId, date), queryFn: ({ signal }) => ordersApi.slots(serviceId, date, signal),
    enabled: USE_BACKEND_ORDERS && !!serviceId && !!date, staleTime: 0, refetchOnMount: "always", retry: (n, e) => !statusOf(e) && n < 1,
  });

/** Payment methods the platform allows (an order can only use these). */
export function usePaymentMethods() {
  const platform = usePlatform();
  return { methods: allowedPaymentMethods(platform.data?.paymentMethods), isLoading: platform.isLoading, maintenance: platform.data?.maintenance, requireProviderAccept: platform.data?.requireProviderAccept ?? true, gateway: platform.data?.paymentGateway, gateways: platform.data?.paymentGateways ?? (platform.data?.paymentGateway ? [platform.data.paymentGateway] : []) };
}

/** The customer's saved addresses + inline create. Independent of the account flag. */
export function useBookingAddresses(enabled: boolean) {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: accountKeys.addresses, queryFn: accountApi.listAddresses, enabled: USE_BACKEND_ORDERS && enabled, staleTime: 60_000 });
  const create = useMutation({
    mutationFn: (d: AddressInput) => accountApi.createAddress(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: accountKeys.addresses }); toast.success("Address added"); },
    onError: (e: Error) => toast.error(e.message || "Could not save the address"),
  });
  return { list, create };
}

export const useMyOrders = (q: OrderQuery, enabled = true) =>
  useQuery({
    queryKey: orderKeys.list(q), queryFn: () => ordersApi.list(q), enabled: USE_BACKEND_ORDERS && enabled,
    staleTime: 15_000, placeholderData: (prev) => prev, retry: 1,
  });

export const useMyOrder = (id: string) =>
  useQuery({
    queryKey: orderKeys.detail(id), queryFn: () => ordersApi.get(id), enabled: USE_BACKEND_ORDERS && !!id, staleTime: 15_000,
    retry: (n, e) => statusOf(e) !== 404 && n < 1,
  });

export const useCreateOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (d: CreateOrderInput) => ordersApi.create(d),
    onSuccess: (order) => { qc.setQueryData(orderKeys.detail(order.id), order); qc.invalidateQueries({ queryKey: ["orders-live", "list"] }); },
  });
};

export const useCancelOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) => ordersApi.cancel(id, reason),
    onSuccess: (order) => { qc.setQueryData(orderKeys.detail(order.id), order); qc.invalidateQueries({ queryKey: orderKeys.all }); },
  });
};

export const useRescheduleOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, scheduledAt, note }: { id: string; scheduledAt: string; note?: string }) => ordersApi.reschedule(id, { scheduledAt, note }),
    onSuccess: (order) => { qc.setQueryData(orderKeys.detail(order.id), order); qc.invalidateQueries({ queryKey: orderKeys.all }); },
  });
};

/** The platform may switch rescheduling off (403). Remember that for this tab so the button stays hidden. */
const RS_KEY = "sh_reschedule_disabled";
export function useRescheduleAllowed() {
  const [allowed, setAllowed] = useState(() => {
    try { return typeof window === "undefined" || sessionStorage.getItem(RS_KEY) !== "1"; } catch { return true; }
  });
  const disable = useCallback(() => {
    try { sessionStorage.setItem(RS_KEY, "1"); } catch { /* ignore */ }
    setAllowed(false);
  }, []);
  return { allowed, disable };
}

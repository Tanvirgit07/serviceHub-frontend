"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { USE_BACKEND_ORDERS } from "@/lib/flags";
import { providerOrdersApi, type Availability, type OrdersQuery } from "./api";

export const providerOrderKeys = {
  all: ["provider-orders"] as const,
  lists: () => [...providerOrderKeys.all, "list"] as const,
  list: (q: OrdersQuery) => [...providerOrderKeys.lists(), q] as const,
  detail: (id: string) => [...providerOrderKeys.all, "detail", id] as const,
  calendars: () => [...providerOrderKeys.all, "calendar"] as const,
  calendar: (from: string, to: string) => [...providerOrderKeys.calendars(), from, to] as const,
  availability: ["provider-orders", "availability"] as const,
};
const onError = (e: Error) => toast.error(e.message || "Something went wrong");
const isCodeError = (e: Error) => /^COMPLETION_CODE_/.test((e as Error & { code?: string }).code ?? "");

export const useProviderOrders = (q: OrdersQuery, enabled = true) =>
  useQuery({ queryKey: providerOrderKeys.list(q), queryFn: () => providerOrdersApi.list(q), enabled: USE_BACKEND_ORDERS && enabled, placeholderData: keepPreviousData, retry: 1 });

export const useProviderOrder = (id: string) =>
  useQuery({ queryKey: providerOrderKeys.detail(id), queryFn: () => providerOrdersApi.get(id), enabled: USE_BACKEND_ORDERS && Boolean(id), retry: 1 });

export const useProviderCalendar = (from: string, to: string) =>
  useQuery({ queryKey: providerOrderKeys.calendar(from, to), queryFn: () => providerOrdersApi.calendar(from, to), enabled: USE_BACKEND_ORDERS && Boolean(from && to), placeholderData: keepPreviousData, retry: 1 });

export const useAvailability = () =>
  useQuery({ queryKey: providerOrderKeys.availability, queryFn: providerOrdersApi.availability, enabled: USE_BACKEND_ORDERS, retry: 1 });

export type OrderAction =
  | { id: string; kind: "accept"; staffId?: string | null; staffIds?: string[] }
  | { id: string; kind: "start" | "noShow" }
  | { id: string; kind: "complete"; code?: string }
  | { id: string; kind: "decline" | "cancel"; reason: string };

/** Runs one status action, then refetches everything order-related (no optimistic UI). Server messages (409) show as toasts. */
export function useOrderAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (a: OrderAction) => {
      switch (a.kind) {
        case "accept": return providerOrdersApi.accept(a.id, a.staffId, a.staffIds);
        case "decline": return providerOrdersApi.decline(a.id, a.reason);
        case "cancel": return providerOrdersApi.cancel(a.id, a.reason);
        case "complete": return providerOrdersApi.complete(a.id, a.code);
        default: return providerOrdersApi[a.kind](a.id);
      }
    },
    onSuccess: (_d, a) => {
      const msg = { accept: "Booking accepted", start: "Job started", complete: "Job marked as completed", noShow: "Marked as no-show", decline: "Booking declined", cancel: "Booking cancelled" }[a.kind];
      toast.success(msg);
    },
    onError: (e) => { if (!isCodeError(e)) onError(e); }, // code problems are explained inside the code dialog
    onSettled: () => qc.invalidateQueries({ queryKey: providerOrderKeys.all }),
  });
}

export function useAssignStaff() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; staffId: string | null }) => providerOrdersApi.assignStaff(v.id, v.staffId),
    onSuccess: (_d, v) => toast.success(v.staffId ? "Staff member assigned" : "Staff member removed from this job"),
    onError,
    onSettled: () => qc.invalidateQueries({ queryKey: providerOrderKeys.all }),
  });
}

export function useDecideReschedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: string; decision: "approve" | "reject"; note?: string }) => providerOrdersApi.decideReschedule(v.id, v.decision, v.note),
    onSuccess: (_d, v) => toast.success(v.decision === "approve" ? "New time approved. The customer was notified" : "Change request declined"),
    onError,
    onSettled: () => qc.invalidateQueries({ queryKey: providerOrderKeys.all }),
  });
}

/** Availability + blocked-date writes all return/refresh the same availability payload. */
export function useAvailabilityMutations() {
  const qc = useQueryClient();
  const refresh = () => { qc.invalidateQueries({ queryKey: providerOrderKeys.availability }); qc.invalidateQueries({ queryKey: providerOrderKeys.calendars() }); };
  return {
    save: useMutation({
      mutationFn: (override: Availability["override"]) => providerOrdersApi.saveAvailability({ override }),
      onSuccess: (data) => { qc.setQueryData(providerOrderKeys.availability, data); refresh(); },
      onError,
    }),
    addBlock: useMutation({
      mutationFn: (v: { date: string; reason?: string }) => providerOrdersApi.addBlockedDate(v.date, v.reason),
      onSuccess: () => { refresh(); toast.success("Date blocked. Customers cannot book it"); },
      onError,
    }),
    removeBlock: useMutation({
      mutationFn: (id: string) => providerOrdersApi.removeBlockedDate(id),
      onSuccess: () => { refresh(); toast.success("Date is open for bookings again"); },
      onError,
    }),
  };
}
